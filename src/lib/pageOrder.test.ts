import { describe, expect, it } from 'vitest';
import { canMovePage, movePage, orderNavLinksByPages } from './pageOrder';

const normalizeSlug = (href?: string) => {
  const raw = String(href || '');
  if (!raw || raw.startsWith('#') || /^https?:/.test(raw)) return null;
  return raw.split('#')[0] || '/';
};

const page = (id: string, slug: string, links?: unknown[]) => ({ id, slug, ...(links ? { navbar: { links } } : {}) });
const ids = (list: Array<{ id: string }>) => list.map((item) => item.id).join(',');

const pages = [page('home', '/'), page('about', '/about'), page('pricing', '/pricing'), page('contact', '/contact')];

describe('WS2-FINISH page order', () => {
  it('moves a page up and down', () => {
    expect(ids(movePage(pages, 'pricing', 1))).toBe('home,pricing,about,contact');
    expect(ids(movePage(pages, 'about', 3))).toBe('home,pricing,contact,about');
    expect(ids(pages)).toBe('home,about,pricing,contact');
  });

  it('keeps the home page first and ignores moves that do nothing', () => {
    expect(movePage(pages, 'about', 0)).toBe(pages);
    expect(movePage(pages, 'home', 1)).toBe(pages);
    expect(movePage(pages, 'contact', 4)).toBe(pages);
    expect(movePage(pages, 'missing', 1)).toBe(pages);
    expect(canMovePage(pages, 'about', 0)).toBe(false);
    expect(canMovePage(pages, 'about', 2)).toBe(true);
  });

  it('lets a home page that is not first move up to the first place', () => {
    const list = [page('landing', '/landing'), page('home', '/'), page('about', '/about')];
    expect(ids(movePage(list, 'home', 0))).toBe('home,landing,about');
    expect(movePage(list, 'about', 0)).toBe(list);
  });

  it('orders menu links like the pages on every page, and leaves other links in place', () => {
    const links = [
      { id: 'l-home', href: '/' },
      { id: 'l-features', href: '/#features' },
      { id: 'l-about', href: '/about' },
      { id: 'l-pricing', url: '/pricing' },
      { id: 'l-ext', href: 'https://example.com' },
      { id: 'l-cta', href: '/contact', isButton: true },
    ];
    const list = [
      page('home', '/', links),
      page('pricing', '/pricing', links),
      page('contact', '/contact', links),
      page('about', '/about'),
    ];
    const next = orderNavLinksByPages(list, normalizeSlug);
    for (const item of next.slice(0, 3)) {
      expect(ids(item.navbar?.links as Array<{ id: string }>)).toBe('l-home,l-features,l-pricing,l-about,l-ext,l-cta');
    }
    expect(next[3]).toBe(list[3]);
    expect(ids(links)).toBe('l-home,l-features,l-about,l-pricing,l-ext,l-cta');
  });
});
