import type { TilledClientConfig } from '@/api/payments';

const TILLED_JS_URL = 'https://js.tilled.com/v2';

export interface TilledField {
  inject(selectorOrElement: string | HTMLElement): void;
  on?(event: string, handler: (payload: { error?: { message?: string }; valid?: boolean }) => void): void;
}

export interface TilledForm {
  createField(
    type: 'cardNumber' | 'cardExpiry' | 'cardCvv',
    options?: Record<string, unknown>,
  ): TilledField;
  build(): Promise<void>;
}

export interface TilledConfirmResult {
  status?: string;
  last_payment_error?: { message?: string; code?: string } | null;
  error?: { message?: string };
}

export interface TilledInstance {
  form(options: { payment_method_type: 'card'; styles?: Record<string, unknown> }): Promise<TilledForm>;
  confirmPayment(
    clientSecret: string,
    options?: {
      payment_method?: {
        billing_details?: {
          name?: string;
          address?: { zip?: string; postal_code?: string };
        };
      };
    },
  ): Promise<TilledConfirmResult>;
}

declare global {
  interface Window {
    Tilled?: new (
      publishableKey: string,
      accountId: string,
      options?: { sandbox?: boolean },
    ) => TilledInstance;
  }
}

let tilledScriptPromise: Promise<NonNullable<Window['Tilled']>> | null = null;

/** Dynamically load the official Tilled.js v2 SDK once in the browser. */
export function loadTilledJs(): Promise<NonNullable<Window['Tilled']>> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Tilled.js can only be loaded in a browser environment.'));
  }
  if (window.Tilled) {
    return Promise.resolve(window.Tilled);
  }
  if (tilledScriptPromise) {
    return tilledScriptPromise;
  }

  tilledScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TILLED_JS_URL}"]`);
    const script = existing ?? document.createElement('script');

    const cleanup = () => {
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
    };

    const onLoad = () => {
      cleanup();
      if (window.Tilled) {
        resolve(window.Tilled);
      } else {
        tilledScriptPromise = null;
        reject(new Error('Tilled.js loaded, but window.Tilled was not initialized.'));
      }
    };

    const onError = () => {
      cleanup();
      tilledScriptPromise = null;
      reject(new Error('Unable to load Tilled.js payment library.'));
    };

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);

    if (!existing) {
      script.src = TILLED_JS_URL;
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return tilledScriptPromise;
}

/** Format an integer minor-unit amount (e.g. 1900 cents) into a display currency string. */
export function formatOrderAmount(amountCents: number, currency = 'usd'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amountCents / 100);
  } catch {
    return `$${(amountCents / 100).toFixed(2)}`;
  }
}

export function isTilledConfigured(config: TilledClientConfig | null | undefined): boolean {
  return Boolean(config?.publishableKey && config?.accountId && config?.clientSecret);
}
