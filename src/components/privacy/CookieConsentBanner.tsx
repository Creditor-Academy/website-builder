import { Link } from 'react-router-dom';
import { Cookie } from 'lucide-react';
import { useCookieConsent } from './CookieConsentContext';
import { internalPath } from '@/seo/metadata';

const EQUAL_ACTION_BUTTON_CLASS =
  'inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800 cursor-pointer';

export default function CookieConsentBanner() {
  const { isBannerOpen, acceptAll, rejectAll, openSettings } = useCookieConsent();

  if (!isBannerOpen) return null;

  return (
    <section
      role="region"
      aria-label="Cookie consent"
      data-testid="cookie-consent-banner"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 p-4 text-slate-900 shadow-2xl backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 dark:text-slate-100 sm:p-5"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            <Cookie className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-slate-900 dark:text-white">
              Your privacy &amp; cookie preferences
            </p>
            <p className="leading-relaxed text-slate-700 dark:text-slate-300">
              We use strictly necessary cookies for authentication and security. Optional functional,
              analytics, and marketing scripts stay blocked until you consent. Read our{' '}
              <Link
                to={internalPath('/cookie-policy')}
                className="font-semibold text-blue-700 underline hover:text-blue-800 dark:text-blue-400"
              >
                Cookie Policy
              </Link>{' '}
              and{' '}
              <Link
                to={internalPath('/privacy-policy')}
                className="font-semibold text-blue-700 underline hover:text-blue-800 dark:text-blue-400"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:shrink-0">
          <button
            type="button"
            onClick={rejectAll}
            className={EQUAL_ACTION_BUTTON_CLASS}
          >
            Reject All
          </button>
          <button
            type="button"
            onClick={openSettings}
            className={EQUAL_ACTION_BUTTON_CLASS}
          >
            Manage Preferences
          </button>
          <button
            type="button"
            onClick={acceptAll}
            className={EQUAL_ACTION_BUTTON_CLASS}
          >
            Accept All
          </button>
        </div>
      </div>
    </section>
  );
}
