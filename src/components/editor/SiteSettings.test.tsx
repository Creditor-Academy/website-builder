import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SiteSettings } from './SiteSettings';
import {
  validateCustomHeadCode,
  validateGaMeasurementId,
  validateGtmContainerId,
} from '@/lib/headAnalytics';

const mockUpdateWebsite = vi.fn().mockResolvedValue(undefined);
const mockGetDomains = vi.fn().mockResolvedValue({ data: { domains: [] } });
const mockGetWebsiteById = vi.fn().mockResolvedValue({ data: { data: { settings: { seo: {} } } } });
const mockUpdateWebsiteSettings = vi.fn().mockResolvedValue({ data: {} });
const mockToast = vi.fn();

const mockWebsite = {
  id: 'site-1',
  name: 'Campus Site',
  status: 'Draft',
  pages: [],
  builderMeta: {
    gaMeasurementId: 'G-TEST123456',
    gtmContainerId: 'GTM-ABCD123',
    customHeadCode: '<meta name="google-site-verification" content="abc" />',
  },
};

vi.mock('@/contexts/BuilderContext', () => ({
  useBuilder: () => ({ state: { activeWebsite: mockWebsite } }),
}));

vi.mock('@/store/useBuilderStore', () => ({
  default: () => ({ updateWebsite: mockUpdateWebsite }),
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

vi.mock('@/api/website', () => ({
  default: {
    getWebsiteById: vi.fn().mockResolvedValue({ data: { settings: { seo: {} } } }),
    getDomains: (...args: unknown[]) => mockGetDomains(...args),
    getWebsiteById: (...args: unknown[]) => mockGetWebsiteById(...args),
    updateWebsiteSettings: (...args: unknown[]) => mockUpdateWebsiteSettings(...args),
    addSubdomain: vi.fn(),
    addDomain: vi.fn(),
    verifyDomain: vi.fn(),
    removeDomain: vi.fn(),
  },
}));

describe('Custom Head Code + Analytics Tags', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates GA4, GTM, and custom head code inputs', () => {
    expect(validateGaMeasurementId('g-abc123456')).toBeNull();
    expect(validateGaMeasurementId('bad-id')).toMatch(/GA4/);
    expect(validateGtmContainerId('gtm-xyz123')).toBeNull();
    expect(validateGtmContainerId('UA-123')).toMatch(/GTM/);
    expect(validateCustomHeadCode('<meta name="verify" content="ok" />')).toBeNull();
    expect(validateCustomHeadCode('<body>oops</body>')).toMatch(/wrapper tags/);
    expect(validateCustomHeadCode('<script src="javascript:alert(1)"></script>')).toMatch(
      /javascript:/,
    );
  });

  it('blocks save on invalid tracking IDs and saves valid analytics + head code', async () => {
    render(<SiteSettings />);

    const gaInput = screen.getByLabelText('Google Analytics 4 ID');
    const gtmInput = screen.getByLabelText('Google Tag Manager ID');
    const headInput = screen.getByLabelText(/Custom <head> Code/i);

    fireEvent.change(gaInput, { target: { value: 'invalid-ga' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    expect(mockUpdateWebsite).not.toHaveBeenCalled();

    fireEvent.change(gaInput, { target: { value: 'g-newid98765' } });
    fireEvent.change(gtmInput, { target: { value: 'gtm-new777' } });
    fireEvent.change(headInput, {
      target: { value: '<meta name="custom-tag" content="yes" />' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(mockUpdateWebsite).toHaveBeenCalledWith('site-1', {
        builderMeta: {
          gaMeasurementId: 'G-NEWID98765',
          gtmContainerId: 'GTM-NEW777',
          customHeadCode: '<meta name="custom-tag" content="yes" />',
        },
      });
    });
  });

  it('saves Coming Soon / Maintenance mode setting into seo.maintenanceMode', async () => {
    render(<SiteSettings />);

    fireEvent.click(screen.getByLabelText(/Enable Coming Soon \/ Maintenance mode/i));
    fireEvent.change(screen.getByLabelText(/Heading \(optional\)/i), {
      target: { value: 'Under Maintenance' },
    });
    fireEvent.change(screen.getByLabelText(/Message \(optional\)/i), {
      target: { value: 'Back online at 5 PM.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(mockUpdateWebsiteSettings).toHaveBeenCalledWith(
        'site-1',
        expect.objectContaining({
          seo: expect.objectContaining({
            maintenanceMode: {
              enabled: true,
              title: 'Under Maintenance',
              message: 'Back online at 5 PM.',
            },
          }),
        }),
      );
    });
  });

  it('hydrates Coming Soon / Maintenance mode from getWebsiteById on reload', async () => {
    mockGetWebsiteById.mockResolvedValue({
      data: {
        data: {
          settings: {
            seo: {
              maintenanceMode: {
                enabled: true,
                title: 'Under Maintenance',
                message: 'We will be back shortly.',
              },
            },
          },
        },
      },
    });

    render(<SiteSettings />);

    await waitFor(() => {
      const toggle = screen.getByLabelText(/Enable Coming Soon \/ Maintenance mode/i);
      expect(toggle.getAttribute('aria-checked')).toBe('true');
    });
    expect((screen.getByLabelText(/Heading \(optional\)/i) as HTMLInputElement).value).toBe('Under Maintenance');
    expect((screen.getByLabelText(/Message \(optional\)/i) as HTMLTextAreaElement).value).toBe('We will be back shortly.');
  });
});
