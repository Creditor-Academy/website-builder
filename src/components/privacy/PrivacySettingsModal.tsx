import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { CONSENT_CATEGORIES } from '@/lib/cookieConsent';
import { useCookieConsent } from './CookieConsentContext';
import { internalPath } from '@/seo/metadata';

const MODAL_ACTION_CLASS =
  'inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-sm transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 cursor-pointer';

export default function PrivacySettingsModal() {
  const { consent, isSettingsOpen, closeSettings, acceptAll, rejectAll, savePreferences } =
    useCookieConsent();

  const [functional, setFunctional] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    if (!isSettingsOpen) return;
    setFunctional(Boolean(consent?.functional));
    setAnalytics(Boolean(consent?.analytics));
    setMarketing(Boolean(consent?.marketing));
  }, [isSettingsOpen, consent]);

  const getChecked = (id: string) => {
    if (id === 'necessary') return true;
    if (id === 'functional') return functional;
    if (id === 'analytics') return analytics;
    return marketing;
  };

  const handleToggle = (id: string, checked: boolean) => {
    if (id === 'functional') setFunctional(checked);
    else if (id === 'analytics') setAnalytics(checked);
    else if (id === 'marketing') setMarketing(checked);
  };

  return (
    <Dialog open={isSettingsOpen} onOpenChange={(open) => !open && closeSettings()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg bg-white text-slate-900 border-slate-200">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-blue-700" aria-hidden="true" />
            <span>Privacy &amp; Cookie Settings</span>
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-700">
            Manage which non-essential cookies and tracking scripts are allowed. Under GDPR and
            India&apos;s DPDP Act, you can withdraw or change your consent at any time.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {CONSENT_CATEGORIES.map((category) => {
            const switchId = `consent-toggle-${category.id}`;
            const checked = getChecked(category.id);

            return (
              <div
                key={category.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor={switchId}
                      className="text-sm font-semibold text-slate-900 cursor-pointer"
                    >
                      {category.title}
                    </Label>
                    {category.required && (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-800">
                        Always Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700">{category.description}</p>
                </div>

                <Switch
                  id={switchId}
                  checked={checked}
                  disabled={category.required}
                  aria-label={category.title}
                  onCheckedChange={(val) => handleToggle(category.id, val)}
                  className="mt-0.5 shrink-0"
                />
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <Link
            to={internalPath('/cookie-policy')}
            onClick={closeSettings}
            className="font-semibold text-blue-700 underline hover:text-blue-800"
          >
            View full Cookie Audit &amp; Policy
          </Link>
          {consent?.updatedAt && (
            <span>Last saved: {new Date(consent.updatedAt).toLocaleString()}</span>
          )}
        </div>

        <DialogFooter className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:space-x-0 pt-2">
          <button type="button" onClick={rejectAll} className={MODAL_ACTION_CLASS}>
            Reject All
          </button>
          <button
            type="button"
            onClick={() => savePreferences({ functional, analytics, marketing })}
            className={MODAL_ACTION_CLASS}
          >
            Save Preferences
          </button>
          <button type="button" onClick={acceptAll} className={MODAL_ACTION_CLASS}>
            Accept All
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
