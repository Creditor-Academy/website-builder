/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import {
  createDefaultFooter,
  createDefaultNavbar,
  createPageForSlug,
  ensureNavLinkedPages,
  getBlankPage,
  getMissingNavLinkedSlugs,
} from './defaultPageData';
import useBuilderStore from '@/store/useBuilderStore';
import { PublishDialog } from '@/components/editor/PublishDialog';
import { publishService } from '@/services/publishService';

vi.mock('@/services/publishService', () => ({
  publishService: {
    publishWebsite: vi.fn().mockResolvedValue({ success: true, url: 'https://demo.webstudio.lmsathena.com' }),
  },
}));

vi.mock('@/api/website', () => {
  const api = {
    updateWebsite: vi.fn().mockResolvedValue({ data: { data: { website: {} } } }),
  };
  return { default: api, websiteApi: api };
});

describe('page creation and nav link lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBuilderStore.getState().resetWorkspace();
  });

  it('detects missing internal nav-linked slugs and materializes them via ensureNavLinkedPages', () => {
    const navbar = createDefaultNavbar();
    const home = {
      ...getBlankPage(),
      id: 'home-1',
      name: 'Home',
      slug: '/',
      navbar,
      footer: createDefaultFooter(),
    };

    const missing = getMissingNavLinkedSlugs([home]);
    expect(missing).toEqual(['/about', '/services', '/pricing', '/contact', '/start']);

    const pages = ensureNavLinkedPages([home]);
    expect(getMissingNavLinkedSlugs(pages)).toEqual([]);
    expect(pages.map((p) => p.slug)).toEqual(['/', '/about', '/services', '/pricing', '/contact', '/start']);
  });

  it('prunes deleted page links from both navbar and footer columns', () => {
    const navbar = createDefaultNavbar();
    const baseFooter = createDefaultFooter();
    const footer = {
      ...baseFooter,
      columns: [
        ...baseFooter.columns,
        { id: 'col-about', title: 'About', links: [{ id: 'f-about', label: 'About', href: '/about' }] },
      ],
    };
    const home = { ...getBlankPage(), id: 'p-home', name: 'Home', slug: '/', navbar, footer };
    const about = createPageForSlug('/about', 'About', { navbar, footer });

    useBuilderStore.setState({
      websites: [
        {
          id: 'w-prune',
          name: 'Prune Test',
          status: 'Draft',
          lastEdited: new Date().toISOString(),
          pages: [home as any, about as any],
          activePageId: 'p-home',
          templateId: 'blank',
        },
      ],
      activeWebsiteId: 'w-prune',
      activePageId: 'p-home',
      history: [[home as any, about as any]],
      historyIndex: 0,
    });

    useBuilderStore.getState().deletePage(about.id);
    const updatedHome = useBuilderStore.getState().websites[0].pages[0] as any;
    const navHrefs = (updatedHome.navbar?.links || []).map((l: any) => l.href);
    const footerHrefs = (updatedHome.footer?.columns || []).flatMap((c: any) => (c.links || []).map((l: any) => l.href));

    expect(navHrefs).not.toContain('/about');
    expect(footerHrefs).not.toContain('/about');
  });

  it('requires confirmation before publishing when navbar links point to uncreated pages', async () => {
    const navbar = createDefaultNavbar();
    const home = { ...getBlankPage(), id: 'p-home', name: 'Home', slug: '/', navbar, footer: createDefaultFooter() };

    useBuilderStore.setState({
      websites: [
        {
          id: 'w-pub',
          name: 'Pub Guard Site',
          status: 'Draft',
          subdomain: 'pub-guard',
          lastEdited: new Date().toISOString(),
          pages: [home as any],
          activePageId: 'p-home',
          templateId: 'blank',
        },
      ],
      activeWebsiteId: 'w-pub',
      activePageId: 'p-home',
      history: [[home as any]],
      historyIndex: 0,
    });

    render(<PublishDialog open={true} onOpenChange={() => {}} websiteId="w-pub" />);

    fireEvent.click(screen.getByRole('button', { name: /Publish Website/i }));
    expect(publishService.publishWebsite).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Publish Anyway/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Publish Anyway/i }));
    await waitFor(() => {
      expect(publishService.publishWebsite).toHaveBeenCalledTimes(1);
    });
  });

  it('does not offer Publish Anyway while a page section still has a "#" link (WS-NEW-12)', () => {
    const home = {
      ...getBlankPage(),
      id: 'p-home',
      name: 'Home',
      slug: '/',
      sections: [{ id: 's1', type: 'hero', content: { primaryRouteUrl: '#' }, children: [] }],
    };
    useBuilderStore.setState({
      websites: [
        {
          id: 'w-block',
          name: 'Blocked Site',
          status: 'Draft',
          subdomain: 'blocked-site',
          lastEdited: new Date().toISOString(),
          pages: [home as any],
          activePageId: 'p-home',
          templateId: 'blank',
        },
      ],
      activeWebsiteId: 'w-block',
      activePageId: 'p-home',
      history: [[home as any]],
      historyIndex: 0,
    });

    render(<PublishDialog open={true} onOpenChange={() => {}} websiteId="w-block" />);
    fireEvent.click(screen.getByRole('button', { name: /Publish Website/i }));
    expect(screen.getByText(/cannot be published until it is fixed/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Publish Anyway/i })).not.toBeInTheDocument();
  });
});
