export type ConsentCategory = 'necessary' | 'functional' | 'analytics' | 'marketing';

export interface CookieConsentPreferences {
  version: number;
  necessary: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
}

export interface CookieAuditItem {
  name: string;
  provider: string;
  category: ConsentCategory;
  storage: 'Cookie' | 'LocalStorage' | 'Script / Tag';
  purpose: string;
  duration: string;
}

export interface ConsentCategoryMeta {
  id: ConsentCategory;
  title: string;
  description: string;
  required?: boolean;
}

export const CONSENT_STORAGE_KEY = 'athena_cookie_consent';
export const CONSENT_VERSION = 1;
export const CONSENT_CHANGE_EVENT = 'athena-consent-change';

export const CONSENT_CATEGORIES: ConsentCategoryMeta[] = [
  {
    id: 'necessary',
    title: 'Strictly Necessary',
    description:
      'Essential for authentication, CSRF security, session continuity, and storing your cookie consent choices. Cannot be disabled.',
    required: true,
  },
  {
    id: 'functional',
    title: 'Functional',
    description:
      'Remembers UI preferences such as dark/light theme, sidebar layout, and whether you dismissed the onboarding tour.',
  },
  {
    id: 'analytics',
    title: 'Analytics',
    description:
      'Helps us understand how visitors use Web Studio (Microsoft Clarity and Google Analytics via Google Tag Manager). Blocked until you consent.',
  },
  {
    id: 'marketing',
    title: 'Marketing',
    description:
      'Controls advertising measurement and personalization signals (Google Consent Mode ad_storage, ad_user_data, ad_personalization). Blocked until you consent.',
  },
];

export const COOKIE_AUDIT_ITEMS: CookieAuditItem[] = [
  {
    name: 'Auth Session Cookies (httpOnly JWT)',
    provider: 'Athena Web Studio API',
    category: 'necessary',
    storage: 'Cookie',
    purpose: 'Keeps signed-in users authenticated across requests securely via httpOnly cookies.',
    duration: 'Session / Refresh lifecycle',
  },
  {
    name: 'CSRF Protection Cookie',
    provider: 'Athena Web Studio API',
    category: 'necessary',
    storage: 'Cookie',
    purpose: 'Protects form submissions and account mutations from cross-site request forgery.',
    duration: 'Session',
  },
  {
    name: 'athena_cookie_consent',
    provider: 'Athena Web Studio',
    category: 'necessary',
    storage: 'LocalStorage',
    purpose: 'Stores your cookie consent selections and timestamp so your choices are respected.',
    duration: '12 months',
  },
  {
    name: 'webstudio-theme / buildora-theme',
    provider: 'Athena Web Studio',
    category: 'functional',
    storage: 'LocalStorage',
    purpose: 'Saves your preferred light or dark theme across visits.',
    duration: 'Persistent until cleared',
  },
  {
    name: 'athena_guided_tour_done',
    provider: 'Athena Web Studio',
    category: 'functional',
    storage: 'LocalStorage',
    purpose: 'Remembers that you completed or dismissed the editor guided tour.',
    duration: 'Persistent until cleared',
  },
  {
    name: 'sidebar:state',
    provider: 'Athena Web Studio',
    category: 'functional',
    storage: 'Cookie',
    purpose: 'Remembers whether the dashboard sidebar is expanded or collapsed.',
    duration: '7 days',
  },
  {
    name: 'athena_internal_traffic',
    provider: 'Athena Web Studio',
    category: 'functional',
    storage: 'Cookie',
    purpose: 'Marks internal QA/team sessions so internal traffic is excluded from analytics.',
    duration: '2 years',
  },
  {
    name: 'Microsoft Clarity (_clck, _clsk, CLID)',
    provider: 'Microsoft Clarity',
    category: 'analytics',
    storage: 'Script / Tag',
    purpose: 'Aggregated session heatmaps and usability diagnostics on public pages (gated until Analytics consent).',
    duration: 'Up to 12 months',
  },
  {
    name: 'Google Tag Manager / GA4 (_ga, _ga_*)',
    provider: 'Google',
    category: 'analytics',
    storage: 'Script / Tag',
    purpose: 'Pageview and aggregate traffic measurement governed by Google Consent Mode v2 (analytics_storage).',
    duration: 'Up to 24 months',
  },
  {
    name: 'Google Ads / Consent Signals (ad_storage, ad_user_data, ad_personalization)',
    provider: 'Google',
    category: 'marketing',
    storage: 'Script / Tag',
    purpose: 'Ad measurement and personalization signals; remains denied unless Marketing consent is granted.',
    duration: 'Up to 12 months',
  },
];

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

export function buildConsentPreferences(
  partial: Partial<Pick<CookieConsentPreferences, 'functional' | 'analytics' | 'marketing'>>,
): CookieConsentPreferences {
  return {
    version: CONSENT_VERSION,
    necessary: true,
    functional: Boolean(partial.functional),
    analytics: Boolean(partial.analytics),
    marketing: Boolean(partial.marketing),
    updatedAt: new Date().toISOString(),
  };
}

export function readStoredConsent(): CookieConsentPreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof parsed.analytics !== 'boolean' ||
      typeof parsed.functional !== 'boolean' ||
      typeof parsed.marketing !== 'boolean' ||
      typeof parsed.updatedAt !== 'string'
    ) {
      return null;
    }
    return {
      version: typeof parsed.version === 'number' ? parsed.version : CONSENT_VERSION,
      necessary: true,
      functional: parsed.functional,
      analytics: parsed.analytics,
      marketing: parsed.marketing,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

export function toGoogleConsentState(prefs: Pick<CookieConsentPreferences, 'functional' | 'analytics' | 'marketing'> | null) {
  return {
    ad_storage: prefs?.marketing ? 'granted' : 'denied',
    ad_user_data: prefs?.marketing ? 'granted' : 'denied',
    ad_personalization: prefs?.marketing ? 'granted' : 'denied',
    analytics_storage: prefs?.analytics ? 'granted' : 'denied',
    functionality_storage: prefs?.functional ? 'granted' : 'denied',
    personalization_storage: prefs?.functional ? 'granted' : 'denied',
    security_storage: 'granted',
  } as const;
}

function ensureGtag(): (...args: unknown[]) => void {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }
  return window.gtag;
}

/** Initialize Google Consent Mode v2 default state and sync Clarity consent. */
export function initConsentModeV2(): CookieConsentPreferences | null {
  if (typeof window === 'undefined') return null;
  const stored = readStoredConsent();
  const gtag = ensureGtag();
  gtag('consent', 'default', {
    ...toGoogleConsentState(stored),
    wait_for_update: 500,
  });
  if (typeof window.clarity === 'function') {
    window.clarity('consent', Boolean(stored?.analytics));
  }
  return stored;
}

/** Apply consent state to Google Consent Mode v2, Microsoft Clarity, and dataLayer. */
export function applyConsentToTags(prefs: CookieConsentPreferences): void {
  if (typeof window === 'undefined') return;
  const gtag = ensureGtag();
  gtag('consent', 'update', toGoogleConsentState(prefs));
  window.dataLayer?.push({
    event: 'cookie_consent_updated',
    consent_functional: prefs.functional,
    consent_analytics: prefs.analytics,
    consent_marketing: prefs.marketing,
    consent_updated_at: prefs.updatedAt,
  });
  if (typeof window.clarity === 'function') {
    window.clarity('consent', prefs.analytics);
  }
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGE_EVENT, { detail: prefs }));
}

export function saveConsent(
  partial: Partial<Pick<CookieConsentPreferences, 'functional' | 'analytics' | 'marketing'>>,
): CookieConsentPreferences {
  const prefs = buildConsentPreferences(partial);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota / private-mode write errors
    }
    try {
      const summary = encodeURIComponent(
        `v=${prefs.version}&f=${prefs.functional ? 1 : 0}&a=${prefs.analytics ? 1 : 0}&m=${prefs.marketing ? 1 : 0}&t=${prefs.updatedAt}`,
      );
      document.cookie = `${CONSENT_STORAGE_KEY}=${summary}; max-age=31536000; path=/; SameSite=Lax`;
    } catch {
      // Ignore cookie write errors in restricted contexts
    }
    applyConsentToTags(prefs);
  }
  return prefs;
}
