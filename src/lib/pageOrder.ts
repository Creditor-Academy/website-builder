/**
 * WS2-FINISH: page order for the Pages panel.
 *
 * The site menu does not read the page list. Each page holds its own copy of
 * `navbar.links`, and both the editor preview and the published site render
 * those links in array order. So a page move has to reorder the links too.
 *
 * The first page is also the fallback for theme, menu and footer when a site is
 * published. That is why the first slot is only ever given to the home page.
 */
type NavLink = { href?: string; url?: string; isButton?: boolean };

type OrderedPage = {
  id: string;
  slug: string;
  navbar?: { links?: unknown } | null;
};

type SlugNormalizer = (href?: string) => string | null;

const isHome = (page: OrderedPage | undefined) => page?.slug === '/';

/** Move one page to a new index. Returns the same array when the move is not allowed. */
export function movePage<T extends OrderedPage>(pages: T[], pageId: string, toIndex: number): T[] {
  const fromIndex = pages.findIndex((page) => page.id === pageId);
  if (fromIndex < 0 || toIndex < 0 || toIndex >= pages.length || fromIndex === toIndex) return pages;

  const next = [...pages];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);

  if (next[0].id !== pages[0].id && !isHome(next[0])) return pages;
  return next;
}

export function canMovePage(pages: OrderedPage[], pageId: string, toIndex: number): boolean {
  return movePage(pages, pageId, toIndex) !== pages;
}

/**
 * Put the menu links that open a page in the same order as the pages. Buttons,
 * external links and section anchors keep their place in the menu.
 */
export function orderNavLinksByPages<T extends OrderedPage>(pages: T[], normalizeSlug: SlugNormalizer): T[] {
  const position = new Map<string, number>();
  pages.forEach((page, index) => {
    const slug = normalizeSlug(page.slug);
    if (slug && !position.has(slug)) position.set(slug, index);
  });

  const pageIndexOf = (link: NavLink | null | undefined): number | undefined => {
    const href = link?.href || link?.url;
    if (!link || link.isButton || !href || href.includes('#')) return undefined;
    const slug = normalizeSlug(href);
    return slug ? position.get(slug) : undefined;
  };

  return pages.map((page) => {
    const links = page.navbar?.links;
    if (!Array.isArray(links)) return page;

    const pageLinks = (links as NavLink[])
      .map((link) => ({ link, index: pageIndexOf(link) }))
      .filter((entry): entry is { link: NavLink; index: number } => entry.index !== undefined)
      .sort((a, b) => a.index - b.index);

    let used = 0;
    const nextLinks = (links as NavLink[]).map((link) =>
      pageIndexOf(link) === undefined ? link : pageLinks[used++].link
    );
    if (nextLinks.every((link, i) => link === links[i])) return page;
    return { ...page, navbar: { ...page.navbar, links: nextLinks } };
  });
}
