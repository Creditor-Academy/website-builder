import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  CONSENT_STORAGE_KEY,
  COOKIE_AUDIT_ITEMS,
  initConsentModeV2,
  readStoredConsent,
} from '@/lib/cookieConsent';
import { renderGtmHead } from '@/seo/gtm';
import { CookieConsentProvider } from './CookieConsentContext';
import CookieConsentBanner from './CookieConsentBanner';
import PrivacySettingsModal from './PrivacySettingsModal';
import Footer from '@/pages/Footer';

function renderConsentApp() {
  return render(
    <MemoryRouter>
      <CookieConsentProvider>
        <CookieConsentBanner />
        <PrivacySettingsModal />
        <Footer />
      </CookieConsentProvider>
    </MemoryRouter>,
  );
}

describe('Cookie Consent & Privacy Settings', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.cookie = `${CONSENT_STORAGE_KEY}=; max-age=0; path=/`;
    window.dataLayer = [];
    delete window.gtag;
    delete window.clarity;
  });

  it('defaults Google Consent Mode v2 to denied for non-essential categories and emits default before GTM', () => {
    initConsentModeV2();
    const consentDefaultCall = (window.dataLayer as unknown[][]).find(
      (entry) => entry[0] === 'consent' && entry[1] === 'default',
    );
    expect(consentDefaultCall).toBeTruthy();
    expect(consentDefaultCall?.[2]).toMatchObject({
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
      functionality_storage: 'denied',
      security_storage: 'granted',
    });

    const gtmHtml = renderGtmHead('GTM-TEST123');
    expect(gtmHtml.indexOf("gtag('consent','default'")).toBeGreaterThan(-1);
    expect(gtmHtml.indexOf("gtag('consent','default'")).toBeLessThan(
      gtmHtml.indexOf('https://www.googletagmanager.com/gtm.js'),
    );
  });

  it('shows equal Accept All, Reject All, and Manage Preferences buttons and stores timestamped choices', () => {
    const claritySpy = vi.fn();
    window.clarity = claritySpy;

    renderConsentApp();

    const banner = screen.getByTestId('cookie-consent-banner');
    expect(banner).toBeInTheDocument();

    const rejectBtn = screen.getByRole('button', { name: 'Reject All' });
    const manageBtn = screen.getByRole('button', { name: 'Manage Preferences' });
    const acceptBtn = screen.getByRole('button', { name: 'Accept All' });
    expect(rejectBtn).toBeInTheDocument();
    expect(manageBtn).toBeInTheDocument();
    expect(acceptBtn).toBeInTheDocument();

    fireEvent.click(acceptBtn);

    const stored = readStoredConsent();
    expect(stored).not.toBeNull();
    expect(stored?.necessary).toBe(true);
    expect(stored?.functional).toBe(true);
    expect(stored?.analytics).toBe(true);
    expect(stored?.marketing).toBe(true);
    expect(Number.isNaN(Date.parse(stored!.updatedAt))).toBe(false);
    expect(claritySpy).toHaveBeenCalledWith('consent', true);
    expect(screen.queryByTestId('cookie-consent-banner')).not.toBeInTheDocument();
  });

  it('opens Privacy Settings from Footer Cookie Settings link and saves granular toggles', () => {
    renderConsentApp();

    // First reject all via banner
    fireEvent.click(screen.getByRole('button', { name: 'Reject All' }));
    expect(readStoredConsent()?.analytics).toBe(false);

    // Re-open via persistent footer button
    fireEvent.click(screen.getByRole('button', { name: 'Cookie Settings' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Strictly Necessary toggle is always checked & disabled
    const necessarySwitch = screen.getByRole('switch', { name: 'Strictly Necessary' });
    expect(necessarySwitch).toBeDisabled();
    expect(necessarySwitch).toHaveAttribute('aria-checked', 'true');

    // Enable only Analytics
    const analyticsSwitch = screen.getByRole('switch', { name: 'Analytics' });
    fireEvent.click(analyticsSwitch);
    fireEvent.click(screen.getByRole('button', { name: 'Save Preferences' }));

    const updated = readStoredConsent();
    expect(updated?.analytics).toBe(true);
    expect(updated?.functional).toBe(false);
    expect(updated?.marketing).toBe(false);
  });

  it('categorizes all audited cookies into the four required categories', () => {
    const categories = new Set(COOKIE_AUDIT_ITEMS.map((item) => item.category));
    expect(categories).toEqual(new Set(['necessary', 'functional', 'analytics', 'marketing']));
  });
});
