import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/hooks/useTheme';
import { pageFrameClass } from '@/components/landing/pageFrame';
import MarketingNav from '@/components/landing/MarketingNav';
import Footer from './Footer';
import { CONSENT_CATEGORIES, COOKIE_AUDIT_ITEMS } from '@/lib/cookieConsent';
import { useOptionalCookieConsent } from '@/components/privacy/CookieConsentContext';
import { internalPath } from '@/seo/metadata';

export default function CookiePolicy() {
  const { setTheme, isDark } = useTheme();
  const cookieConsent = useOptionalCookieConsent();

  useEffect(() => {
    document.body.style.backgroundColor = isDark ? '#020617' : '#f8fafc';
  }, [isDark]);

  return (
    <div
      className={cn(
        'min-h-screen w-full overflow-x-hidden font-sans antialiased transition-colors duration-700',
        isDark ? 'bg-slate-950 text-slate-100' : 'bg-[#f8fafc] text-[#0F172A]',
      )}
    >
      <MarketingNav isDark={isDark} setTheme={setTheme} />

      <main id="main-content" tabIndex={-1} className="w-full pt-28 pb-20 sm:pt-36">
        <section className={cn(pageFrameClass, 'max-w-5xl space-y-10')}>
          <header className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300">
              <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cookie &amp; Tracking Disclosure</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">Cookie Policy</h1>
            <p className="max-w-3xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              This Cookie Policy explains how Athena Web Studio uses cookies, browser storage, and
              analytics tags in accordance with the <strong>Digital Personal Data Protection (DPDP) Act, 2023</strong>{' '}
              (India) and the <strong>General Data Protection Regulation (GDPR)</strong>.
            </p>
            {cookieConsent && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={cookieConsent.openSettings}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 cursor-pointer"
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span>Manage Cookie Settings</span>
                </button>
                {cookieConsent.consent?.updatedAt && (
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    Preferences saved on{' '}
                    {new Date(cookieConsent.consent.updatedAt).toLocaleString()}
                  </span>
                )}
              </div>
            )}
          </header>

          {/* Categories overview */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {CONSENT_CATEGORIES.map((category) => (
              <div
                key={category.id}
                className={cn(
                  'rounded-2xl border p-5',
                  isDark
                    ? 'border-slate-800 bg-slate-900/70'
                    : 'border-slate-200 bg-white shadow-sm',
                )}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold">{category.title}</h2>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                      category.required
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
                    )}
                  >
                    {category.required ? 'Always Active' : 'Opt-in Consent'}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {category.description}
                </p>
              </div>
            ))}
          </section>

          {/* Full audited cookie inventory */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold tracking-tight">Audited Cookies &amp; Scripts</h2>
            <div
              className={cn(
                'overflow-x-auto rounded-2xl border',
                isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white shadow-sm',
              )}
            >
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr
                    className={cn(
                      'border-b text-xs font-bold uppercase tracking-wider',
                      isDark
                        ? 'border-slate-800 bg-slate-900 text-slate-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700',
                    )}
                  >
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Purpose</th>
                    <th className="px-4 py-3">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {COOKIE_AUDIT_ITEMS.map((item) => (
                    <tr key={item.name}>
                      <td className="px-4 py-3 font-semibold">{item.name}</td>
                      <td className="px-4 py-3 capitalize">{item.category}</td>
                      <td className="px-4 py-3">{item.storage}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {item.purpose}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{item.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* DPDP & GDPR Rights */}
          <section
            className={cn(
              'rounded-2xl border p-6 space-y-3',
              isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white shadow-sm',
            )}
          >
            <div className="flex items-center gap-2 font-bold text-lg">
              <ShieldCheck className="h-5 w-5 text-blue-600" aria-hidden="true" />
              <h2>Your Consent &amp; Withdrawal Rights (DPDP Act &amp; GDPR)</h2>
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Non-essential analytics (Microsoft Clarity, Google Tag Manager / GA4) and marketing
              signals remain blocked until you give explicit opt-in consent. Your consent choice and
              timestamp are saved locally, and you can withdraw or update consent at any time using
              the <strong>Cookie Settings</strong> link in our footer.
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              For full details on personal data processing, Data Principal rights under the DPDP Act
              2023, and GDPR rights, see our{' '}
              <Link
                to={internalPath('/privacy-policy')}
                className="font-semibold text-blue-700 underline hover:text-blue-800 dark:text-blue-400"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </section>
        </section>
      </main>

      <Footer isDark={isDark} />
    </div>
  );
}
