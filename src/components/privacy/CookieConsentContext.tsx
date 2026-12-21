import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  initConsentModeV2,
  readStoredConsent,
  saveConsent,
  type CookieConsentPreferences,
} from '@/lib/cookieConsent';

export interface CookieConsentContextValue {
  consent: CookieConsentPreferences | null;
  isBannerOpen: boolean;
  isSettingsOpen: boolean;
  acceptAll: () => void;
  rejectAll: () => void;
  savePreferences: (prefs: { functional: boolean; analytics: boolean; marketing: boolean }) => void;
  openSettings: () => void;
  closeSettings: () => void;
}

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null);

export function useCookieConsent(): CookieConsentContextValue {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) {
    throw new Error('useCookieConsent must be used within CookieConsentProvider');
  }
  return ctx;
}

export function useOptionalCookieConsent(): CookieConsentContextValue | null {
  return useContext(CookieConsentContext);
}

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  const [consent, setConsent] = useState<CookieConsentPreferences | null>(() => readStoredConsent());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    const initialized = initConsentModeV2();
    setConsent(initialized);
  }, []);

  const acceptAll = useCallback(() => {
    const next = saveConsent({ functional: true, analytics: true, marketing: true });
    setConsent(next);
    setIsSettingsOpen(false);
  }, []);

  const rejectAll = useCallback(() => {
    const next = saveConsent({ functional: false, analytics: false, marketing: false });
    setConsent(next);
    setIsSettingsOpen(false);
  }, []);

  const savePreferences = useCallback(
    (prefs: { functional: boolean; analytics: boolean; marketing: boolean }) => {
      const next = saveConsent(prefs);
      setConsent(next);
      setIsSettingsOpen(false);
    },
    [],
  );

  const openSettings = useCallback(() => {
    setIsSettingsOpen(true);
  }, []);

  const closeSettings = useCallback(() => {
    setIsSettingsOpen(false);
  }, []);

  return (
    <CookieConsentContext.Provider
      value={{
        consent,
        isBannerOpen: consent === null && !isSettingsOpen,
        isSettingsOpen,
        acceptAll,
        rejectAll,
        savePreferences,
        openSettings,
        closeSettings,
      }}
    >
      {children}
    </CookieConsentContext.Provider>
  );
}
