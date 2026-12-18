import { describe, expect, it } from 'vitest';
import {
  cleanPageChromeLabels,
  extractWebsiteFromResponse,
  isRevisionConflict,
  mapWebsiteFromApi,
  mapWebsiteStatus,
  RevisionConflictError,
  toWebsiteSavePayload,
} from './websiteDocument';

describe('website document contract', () => {
  it('normalizes status casing from the API', () => {
    expect(mapWebsiteStatus('DRAFT')).toBe('Draft');
    expect(mapWebsiteStatus('Published')).toBe('Published');
    expect(mapWebsiteStatus('deleted')).toBe('DELETED');
    expect(mapWebsiteStatus('ARCHIVED')).toBe('DELETED');
  });

  it('sends revision and schemaVersion on save', () => {
    const payload = toWebsiteSavePayload({
      id: 'site-1',
      name: 'Campus',
      status: 'Draft',
      lastEdited: '2026-09-19',
      revision: 4,
      activePageId: 'home',
      templateId: 'blank',
      pages: [{ id: 'home', name: 'Home', sections: [] }],
    });
    expect(payload.revision).toBe(4);
    expect(payload.status).toBe('Draft');
    expect((payload.content as { schemaVersion: number }).schemaVersion).toBe(2);
  });

  it('maps revision from GET website payloads', () => {
    const website = mapWebsiteFromApi({
      id: 'site-1',
      name: 'Campus',
      status: 'PUBLISHED',
      revision: 7,
      content: { pages: [{ id: 'home', sections: [] }], activePageId: 'home' },
    });
    expect(website.revision).toBe(7);
    expect(website.status).toBe('Published');
  });

  it('detects 409 revision conflicts', () => {
    expect(isRevisionConflict({ response: { status: 409 } })).toBe(true);
    expect(isRevisionConflict(new RevisionConflictError())).toBe(true);
    expect(isRevisionConflict({ response: { status: 400 } })).toBe(false);
  });

  it('extracts website object from both wrapped and unwrapped API payloads', () => {
    expect(extractWebsiteFromResponse({ data: { website: { id: 'w1', revision: 8 } } })).toEqual({
      id: 'w1',
      revision: 8,
    });
    expect(extractWebsiteFromResponse({ website: { id: 'w2', revision: 3 } })).toEqual({
      id: 'w2',
      revision: 3,
    });
  });

  it('WS-QA-17: never keeps or saves [object Object] nav and footer labels', () => {
    const page = cleanPageChromeLabels({
      id: 'home',
      navbar: {
        logo: { text: '[object Object]' },
        links: [
          { label: '[object Object]', href: '/about-us' },
          { label: { text: 'Blog' }, href: '/blog' },
          { label: 'Contact', href: '/contact' },
        ],
      },
      footer: { columns: [{ links: [{ label: { label: 'Privacy' }, href: '/privacy' }] }] },
    }) as any;
    expect(page.navbar.logo.text).toBe('');
    expect(page.navbar.links.map((l: any) => l.label)).toEqual(['About Us', 'Blog', 'Contact']);
    expect(page.footer.columns[0].links[0].label).toBe('Privacy');

    const payload = toWebsiteSavePayload({
      id: 'site-1', name: 'Campus', status: 'Draft', lastEdited: '2026-12-18', activePageId: 'home',
      pages: [{ id: 'home', name: 'Home', sections: [], navbar: { links: [{ label: '[object Object]', href: '/news' }] } }],
    });
    const saved = (payload.content as any).pages[0].navbar.links[0].label;
    expect(saved).toBe('News');
  });

  it('WS-QA-17: leaves clean pages untouched', () => {
    const page = { id: 'home', navbar: { links: [{ label: 'About', href: '/about' }] } };
    expect(cleanPageChromeLabels(page)).toBe(page);
  });
});
