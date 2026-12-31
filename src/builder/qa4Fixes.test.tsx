import { describe, expect, it, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { getDashboardPublishStatus } from '@/components/dashboard/DashboardCard';
import { SiteThumbnail } from '@/components/dashboard/SiteThumbnail';
import useBuilderStore from '@/store/useBuilderStore';

describe('QA 4 fixes (unpublish status, Home nav, thumbnail inert)', () => {
  beforeEach(() => {
    useBuilderStore.setState({ websites: [], activeWebsiteId: null, activePageId: null });
  });

  it('returns Draft when status is Draft even if publishedUrl or publishedVersionId is still set', () => {
    expect(
      getDashboardPublishStatus({
        status: 'DRAFT',
        publishedUrl: 'https://example.webstudio.lmsathena.com',
        publishedVersionId: 'ver-1',
      }),
    ).toBe('Draft');
  });

  it('adds a Home (/) link automatically when creating a secondary page if missing from navbar', () => {
    const store = useBuilderStore.getState();
    useBuilderStore.setState({
      activeWebsiteId: 'site-1',
      activePageId: 'page-home',
      websites: [
        {
          id: 'site-1',
          name: 'Test Site',
          status: 'Draft',
          pages: [
            {
              id: 'page-home',
              name: 'Home',
              slug: '/',
              sections: [],
              navbar: { id: 'nav-1', brand: 'Test', links: [{ id: 'l1', label: 'Features', href: '#features' }] },
              footer: null,
              globalStyles: {},
            },
          ],
          builderMeta: {},
        } as any,
      ],
    });

    store.addPage({ name: 'Services', slug: '/services' });

    const updated = useBuilderStore.getState().websites[0];
    const secondary = updated.pages.find((p) => p.slug === '/services');
    const hrefs = (secondary?.navbar?.links || []).map((l: any) => l.href);
    expect(hrefs).toContain('/');
    expect(hrefs).toContain('/services');
  });

  it('marks SiteThumbnail preview wrapper as inert and aria-hidden so miniature links are not tab-focusable', () => {
    const { container } = render(
      <SiteThumbnail
        site={{
          name: 'Demo',
          pages: [
            {
              id: 'p1',
              name: 'Home',
              slug: '/',
              navbar: { brand: 'Demo', links: [{ label: 'About', href: '/about' }] },
              sections: [{ id: 's1', type: 'hero', content: { headline: 'Hello' }, styles: {} }],
              globalStyles: {},
            },
          ],
        }}
      />,
    );

    const hiddenWrapper = container.querySelector('[aria-hidden="true"]');
    expect(hiddenWrapper).toBeInTheDocument();
    const inertWrapper = hiddenWrapper?.firstElementChild as HTMLElement | null;
    expect(inertWrapper?.inert).toBe(true);
  });
});
