/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  createBlankCanvasSection,
  createButtonElement,
  createCanvasSectionWithCatalog,
  createHeadingElement,
  createImageElement,
} from './defaults';
import { growSurfacesToFit } from './freeMove';
import { explodePrebuiltSection } from './prebuiltToCanvas';
import { CanvasProperties } from './components/CanvasProperties';
import { SiteThumbnail } from '@/components/dashboard/SiteThumbnail';
import { AssetLibraryPanel } from '@/components/editor/AssetLibraryPanel';
import { DesignSystemPanel } from '@/components/editor/DesignSystemPanel';
import { EditorToolbar } from '@/components/editor/EditorToolbar';
import { GuidedTour } from '@/components/editor/GuidedTour';
import { PageManager } from '@/components/editor/PageManager';
import { SiteSettings } from '@/components/editor/SiteSettings';
import { PublishDialog } from '@/components/editor/PublishDialog';
import { SkeletonImage } from '@/components/ui/SkeletonImage';
import {
  countPlaceholderLinks,
  createDefaultHeroSection,
  createDefaultLogoCloudSection,
  fixPlaceholderLinksInPages,
} from '@/lib/defaultPageData';
import useBuilderStore from '@/store/useBuilderStore';
import { BuilderProvider } from '@/contexts/BuilderContext';

const { mockLoginUser, mockToast, mockPublishWebsite, mockUpdateUserProfile } = vi.hoisted(() => ({
  mockLoginUser: vi.fn(),
  mockToast: vi.fn(),
  mockPublishWebsite: vi.fn(),
  mockUpdateUserProfile: vi.fn(),
}));

vi.mock('@/api/auth', () => ({
  loginUser: mockLoginUser,
  registerUser: vi.fn(),
  forgotPassword: vi.fn(),
  googleAuth: vi.fn(),
  validateSession: vi.fn().mockResolvedValue({ valid: false, user: null }),
  setStoredUser: vi.fn().mockResolvedValue(undefined),
  getStoredUser: vi.fn().mockReturnValue(null),
  getDashboardPath: vi.fn().mockReturnValue('/dashboard'),
}));

vi.mock('@react-oauth/google', () => ({
  useGoogleLogin: () => vi.fn(),
  GoogleOAuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock('framer-motion', async () => {
  const React = await import('react');
  const motionProxy = new Proxy(
    {},
    {
      get: (_target, prop: string) =>
        React.forwardRef(({ children, animate: _a, initial: _i, exit: _e, transition: _t, whileHover: _wh, whileTap: _wt, ...rest }: any, ref: any) =>
          React.createElement(prop, { ...rest, ref }, children)
        ),
    }
  );
  return {
    motion: motionProxy,
    AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
  };
});

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

vi.mock('@/components/ui/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

vi.mock('@/api/user', () => ({
  getProfile: vi.fn().mockResolvedValue({ user: { name: 'Vasu Bhatia', email: 'vasu@example.com', role: 'USER' } }),
  updateUserProfile: mockUpdateUserProfile,
  changePassword: vi.fn(),
  deactivateOwnAccount: vi.fn(),
}));

vi.mock('@/services/publishService', () => ({
  publishService: {
    publishWebsite: mockPublishWebsite,
  },
}));

vi.mock('@/api/website', () => ({
  default: {
    getDomains: vi.fn().mockResolvedValue({ data: { domains: [] } }),
    getWebsiteById: vi.fn().mockResolvedValue({ data: { website: { settings: { seo: {} } } } }),
    updateWebsiteSettings: vi.fn().mockResolvedValue({ data: {} }),
    updateWebsite: vi.fn().mockResolvedValue({ data: {} }),
    restoreWebsite: vi.fn().mockResolvedValue({ data: { website: { id: 'w-del', status: 'Draft' } } }),
    createWebsite: vi.fn().mockResolvedValue({
      data: {
        website: {
          id: 'w-created',
          name: 'Template Demo',
          status: 'DRAFT',
          updated_at: new Date().toISOString(),
        },
      },
    }),
  },
}));

import Login from '@/pages/Login';

describe('QA Bug Sheet regressions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('WS-002 & WS-003: Login shows per-field validation errors and clear network outage copy', async () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    fireEvent.click(screen.getAllByRole('button', { name: 'Login' })[0]);
    expect(screen.getAllByText('Email is required.').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Password is required.').length).toBeGreaterThan(0);
    expect(mockLoginUser).not.toHaveBeenCalled();

    fireEvent.change(screen.getAllByPlaceholderText('Input your email')[0], {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getAllByPlaceholderText('Input your password')[0], {
      target: { value: 'Password123!' },
    });

    mockLoginUser.mockRejectedValueOnce(new Error('Network Error'));
    fireEvent.click(screen.getAllByRole('button', { name: 'Login' })[0]);

    await waitFor(() => {
      expect(
        screen.getAllByText('Unable to reach the server. Please check your connection and try again.').length
      ).toBeGreaterThan(0);
    });

    mockLoginUser.mockRejectedValueOnce({ response: { status: 401, data: {} } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Login' })[0]);

    await waitFor(() => {
      expect(screen.getAllByText('Incorrect email or password.').length).toBeGreaterThan(0);
    });
  });

  it('WS-005: Default hero CTAs and buttons use real section anchors instead of bare # and PublishDialog warns on # placeholders', () => {
    const hero = createDefaultHeroSection();
    expect(hero.content.primaryRouteUrl).toBe('#features-section');
    expect(hero.content.secondaryRouteUrl).toBe('#call-to-action');

    const btn = createButtonElement('cnt-1', 0);
    expect(btn.content.href).toBe('#contact');

    const placeholderCount = countPlaceholderLinks([
      {
        navbar: { links: [{ href: '#' }, { href: '/about' }] },
        footer: { links: [], columns: [{ links: [{ href: '#' }] }] },
        sections: [{ content: { primaryRouteUrl: '#' }, children: [] }],
      },
    ]);
    expect(placeholderCount).toBe(3);

    useBuilderStore.setState({
      websites: [
        {
          id: 'w-hash',
          name: 'Hash Warn Site',
          status: 'Draft',
          pages: [
            {
              id: 'p1',
              name: 'Home',
              slug: '/',
              navbar: { links: [{ href: '#' }] },
              sections: [],
            },
          ],
        },
      ] as any,
    });

    render(<PublishDialog open={true} onOpenChange={() => {}} websiteId="w-hash" />);
    expect(screen.getByText(/still points? to a "#" placeholder url/i)).toBeInTheDocument();
  });

  it('WS-006: Newly added heading section and first blank-canvas drop fit compactly instead of defaulting to 840px', () => {
    const headingSection = createCanvasSectionWithCatalog('p-1', 'heading', 0);
    expect(parseFloat(String(headingSection.styles.minHeight))).toBeLessThan(400);
    expect(parseFloat(String(headingSection.children[0].styles.minHeight))).toBeLessThan(400);

    const blank = createBlankCanvasSection('p-1', 0);
    const heading = createHeadingElement(blank.children[0].id, 0);
    blank.children[0].children = [heading];
    const [grown] = growSurfacesToFit([blank]);
    expect(parseFloat(String(grown.styles.minHeight))).toBeLessThan(400);
    expect(parseFloat(String(grown.children[0].styles.minHeight))).toBeLessThan(400);
  });

  it('WS-008 & WS-020: AssetLibraryPanel applies clicked image directly to selected image element and notes WebP auto-optimization', () => {
    const imgEl = createImageElement('cnt-img', 0);
    const page = {
      id: 'p-asset',
      name: 'Home',
      slug: '/',
      sections: [
        {
          id: 'sec-img',
          kind: 'canvas',
          type: 'section',
          visible: true,
          styles: {},
          children: [
            {
              id: 'cnt-img',
              type: 'container',
              styles: {},
              children: [imgEl],
            },
          ],
        },
      ],
    };

    const updateCanvasNode = vi.fn();
    useBuilderStore.setState({
      activeWebsiteId: 'w-asset',
      activePageId: 'p-asset',
      getScopedAssets: () => [
        {
          id: 'a-1',
          name: 'Hero Photo',
          type: 'image',
          url: 'https://cdn.example.com/hero.webp',
          scope: 'WEBSITE',
          websiteId: 'w-asset',
          date: new Date().toISOString(),
        },
      ] as any,
      websites: [{ id: 'w-asset', name: 'Asset Site', status: 'Draft', pages: [page] }] as any,
      editor: { ...useBuilderStore.getState().editor, selectedNodeId: imgEl.id, selectedKind: 'element' },
      fetchAssets: vi.fn().mockResolvedValue(undefined),
      updateCanvasNode,
    });

    render(<AssetLibraryPanel />);
    expect(screen.getByText(/auto-webp/i)).toBeInTheDocument();

    const card = screen.getByTitle('Apply Hero Photo to selected element');
    fireEvent.click(card);
    expect(updateCanvasNode).toHaveBeenCalledWith(imgEl.id, {
      content: expect.objectContaining({ src: 'https://cdn.example.com/hero.webp' }),
    });
  });

  it('automatically opens Assets in the left sidebar when an image element is selected', () => {
    const imgEl = createImageElement('cnt-img', 0);
    const page = {
      id: 'p-asset-open',
      name: 'Home',
      slug: '/',
      sections: [
        {
          id: 'sec-img-open',
          kind: 'canvas',
          type: 'section',
          visible: true,
          styles: {},
          children: [
            {
              id: 'cnt-img',
              type: 'container',
              styles: {},
              children: [imgEl],
            },
          ],
        },
      ],
    };

    useBuilderStore.setState({
      activeWebsiteId: 'w-asset-open',
      activePageId: 'p-asset-open',
      websites: [{ id: 'w-asset-open', name: 'Asset Site', status: 'Draft', pages: [page] }] as any,
      editor: {
        ...useBuilderStore.getState().editor,
        leftNavTab: 'add',
        showLeftPanel: false,
        selectedNodeId: null,
        selectedNodeIds: [],
      },
    });

    useBuilderStore.getState().selectNode(imgEl.id, 'element', 'replace');
    const nextEditor = useBuilderStore.getState().editor;
    expect(nextEditor.selectedNodeId).toBe(imgEl.id);
    expect(nextEditor.leftNavTab).toBe('assets');
    expect(nextEditor.showLeftPanel).toBe(true);
  });

  it('WS-009 & WS-026: Default image element uses local bundled placeholder SVG and empty alt string with accessibility prompt', () => {
    const img = createImageElement('cnt-1', 0);
    expect(img.content.alt).toBe('');
    expect(String(img.content.src)).not.toContain('unsplash.com');

    const page = {
      id: 'p-alt',
      name: 'Home',
      slug: '/',
      sections: [
        {
          id: 'sec-alt',
          kind: 'canvas',
          type: 'section',
          visible: true,
          styles: {},
          children: [{ id: 'cnt-1', type: 'container', styles: {}, children: [img] }],
        },
      ],
    };
    useBuilderStore.setState({
      activeWebsiteId: 'w-alt',
      activePageId: 'p-alt',
      websites: [{ id: 'w-alt', name: 'Alt Site', status: 'Draft', pages: [page] }] as any,
      editor: { ...useBuilderStore.getState().editor, selectedNodeId: img.id, selectedKind: 'element' },
    });

    render(<CanvasProperties />);
    expect(screen.getByPlaceholderText('Describe this image for accessibility & SEO')).toBeInTheDocument();
    expect(screen.getByText(/read by screen readers/i)).toBeInTheDocument();
  });

  it('WS-012: PageManager validates empty page titles and duplicate page URLs before creating a page', () => {
    const addPageSpy = vi.fn();
    useBuilderStore.setState({
      activeWebsiteId: 'w-pm',
      activePageId: 'p-home',
      websites: [
        {
          id: 'w-pm',
          name: 'Pages Site',
          status: 'Draft',
          pages: [{ id: 'p-home', name: 'Home', slug: '/', sections: [] }],
          activePageId: 'p-home',
        },
      ] as any,
      addPage: addPageSpy,
    });

    render(
      <MemoryRouter>
        <BuilderProvider>
          <PageManager />
        </BuilderProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add page' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create Page' }));
    expect(screen.getByText('Page title is required.')).toBeInTheDocument();
    expect(addPageSpy).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Page Title'), { target: { value: 'About Us' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Page' }));
    expect(addPageSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'About Us', slug: '/about-us' }));
  });

  it('WS-013: Page & SEO enforces 160-character meta description cap and warns near limit', () => {
    const page = { id: 'p-meta', name: 'Home', slug: '/', sections: [], meta: { title: 'Home', description: '' } };
    useBuilderStore.setState({
      activeWebsiteId: 'w-meta',
      activePageId: 'p-meta',
      websites: [{ id: 'w-meta', name: 'SEO Site', status: 'Draft', pages: [page] }] as any,
      editor: { ...useBuilderStore.getState().editor, selectedNodeId: null, selectedKind: null },
    });

    render(<CanvasProperties />);
    const textarea = screen.getByPlaceholderText('Concise summary for search engines and social shares');
    const longDesc = 'a'.repeat(175);
    fireEvent.change(textarea, { target: { value: longDesc } });

    expect(useBuilderStore.getState().getActivePage()?.meta?.description).toHaveLength(160);
    expect(screen.getByText(/approaching the 160-character search snippet limit/i)).toBeInTheDocument();
  });

  it('WS-013 (WS-NEW-07): a saved description over 160 shows its real count, can be shortened, and trims on request', () => {
    const longDesc = 'b'.repeat(172);
    const page = { id: 'p-meta2', name: 'Home', slug: '/', sections: [], meta: { title: 'Home', description: longDesc } };
    useBuilderStore.setState({
      activeWebsiteId: 'w-meta2',
      activePageId: 'p-meta2',
      websites: [{ id: 'w-meta2', name: 'SEO Site', status: 'Draft', pages: [page] }] as any,
      editor: { ...useBuilderStore.getState().editor, selectedNodeId: null, selectedKind: null },
    });

    render(<CanvasProperties />);
    expect(screen.getByText('Meta description (172/160)')).toBeInTheDocument();
    expect(screen.getByText(/12 characters over the 160 limit/i)).toBeInTheDocument();

    const textarea = screen.getByPlaceholderText('Concise summary for search engines and social shares');
    fireEvent.change(textarea, { target: { value: 'b'.repeat(171) } });
    expect(useBuilderStore.getState().getActivePage()?.meta?.description).toHaveLength(171);
    fireEvent.change(textarea, { target: { value: 'b'.repeat(175) } });
    expect(useBuilderStore.getState().getActivePage()?.meta?.description).toHaveLength(171);

    fireEvent.click(screen.getByRole('button', { name: 'Trim to 160' }));
    expect(useBuilderStore.getState().getActivePage()?.meta?.description).toHaveLength(160);
    expect(screen.getByText('Meta description (160/160)')).toBeInTheDocument();
  });

  it('WS-015: SiteSettings shows accurate SSL ready on publish state before publishing and active after publishing', async () => {
    useBuilderStore.setState({
      activeWebsiteId: 'w-ssl',
      activePageId: 'p-1',
      websites: [{ id: 'w-ssl', name: 'Draft Site', status: 'Draft', pages: [{ id: 'p-1', name: 'Home', slug: '/', sections: [] }] }] as any,
    });

    const { rerender } = render(
      <BuilderProvider>
        <SiteSettings />
      </BuilderProvider>
    );
    expect(screen.getByText('SSL will be issued on publish')).toBeInTheDocument();

    useBuilderStore.setState({
      activeWebsiteId: 'w-ssl-live',
      websites: [
        {
          id: 'w-ssl-live',
          name: 'Live Site',
          status: 'Published',
          publishedUrl: 'https://live.webstudio.lmsathena.com',
          pages: [{ id: 'p-1', name: 'Home', slug: '/', sections: [] }],
        },
      ] as any,
    });
    rerender(
      <BuilderProvider>
        <SiteSettings />
      </BuilderProvider>
    );
    expect(screen.getByText('SSL certificate active')).toBeInTheDocument();
  });

  it('WS-016: GuidedTour targets real sidebar IDs without missing #tour-nav-edit and persists dismissal', () => {
    useBuilderStore.setState({
      editor: {
        ...useBuilderStore.getState().editor,
        tour: { isActive: true, step: 3, isFinished: false },
      },
    });

    render(<GuidedTour />);
    expect(screen.getByText('Design & Customize')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close guided tour' }));

    expect(useBuilderStore.getState().editor.tour.isActive).toBe(false);
    expect(useBuilderStore.getState().editor.tour.isFinished).toBe(true);
    expect(window.localStorage.getItem('athena_guided_tour_done')).toBe('1');
  });

  it('WS-017: SiteThumbnail safely renders object navbar links without stringifying to [object Object]', () => {
    const page = {
      id: 'p-thumb',
      name: 'Home',
      slug: '/',
      navbar: {
        logo: { text: 'Brand' },
        links: [{ href: '/services' } as any],
        styles: { backgroundColor: '#ffffff', textColor: '#0f172a' },
      },
      sections: [],
    };
    render(<SiteThumbnail site={{ name: 'Brand', pages: [page as any] }} />);
    expect(screen.queryByText('[object Object]')).not.toBeInTheDocument();
  });

  it('WS-021: Position X/Y input resolves collisions against sibling elements using snapNonOverlappingBox', () => {
    const movingHeading = {
      ...createHeadingElement('cnt-pos', 0),
      id: 'el-moving',
      styles: { position: 'absolute' as const, left: '64px', top: '64px', width: '320px', height: '48px' },
      properties: { placement: 'absolute', freePosition: { x: 64, y: 64, width: 320, height: 48 } },
    };
    const siblingForm = {
      ...createHeadingElement('cnt-pos', 1),
      id: 'el-blocker',
      type: 'form' as const,
      styles: { position: 'absolute' as const, left: '64px', top: '380px', width: '400px', height: '240px' },
      properties: { placement: 'absolute', freePosition: { x: 64, y: 380, width: 400, height: 240 } },
    };
    const page = {
      id: 'p-pos',
      name: 'Home',
      slug: '/',
      sections: [
        {
          id: 'sec-pos',
          kind: 'canvas',
          type: 'section',
          visible: true,
          styles: { minHeight: '900px' },
          children: [
            {
              id: 'cnt-pos',
              type: 'container',
              styles: { width: '100%', minHeight: '900px' },
              properties: { placement: 'flow', role: 'surface' },
              children: [movingHeading, siblingForm],
            },
          ],
        },
      ],
    };

    const updateFreePosition = vi.fn();
    useBuilderStore.setState({
      activeWebsiteId: 'w-pos',
      activePageId: 'p-pos',
      websites: [{ id: 'w-pos', name: 'Pos Site', status: 'Draft', pages: [page] }] as any,
      editor: { ...useBuilderStore.getState().editor, selectedNodeId: 'el-moving', selectedKind: 'element' },
      updateFreePosition,
    });

    render(<CanvasProperties />);
    const yInput = screen.getByLabelText('Position Y');
    fireEvent.change(yInput, { target: { value: '400' } });
    fireEvent.blur(yInput);

    expect(updateFreePosition).toHaveBeenCalled();
    const calledY = updateFreePosition.mock.calls[0][1].y;
    // Blocker covers y=380..620 so moving element must push away from colliding y=400
    expect(calledY !== 400).toBe(true);
    expect(screen.getByText(/adjusted position to avoid overlapping/i)).toBeInTheDocument();
  });

  it('WS-022, WS-023 & WS-024: Toolbar distinguishes Export JSON feedback, Color Palettes, and Global FX; Apply Global Styles confirms action', () => {
    const applyGlobalDesignToAllPages = vi.fn();
    useBuilderStore.setState({
      activeWebsiteId: 'w-tb',
      activePageId: 'p-tb',
      websites: [
        {
          id: 'w-tb',
          name: 'Toolbar Site',
          status: 'Draft',
          pages: [{ id: 'p-tb', name: 'Home', slug: '/', sections: [], globalStyles: {} }],
        },
      ] as any,
      applyGlobalDesignToAllPages,
    });

    render(
      <BuilderProvider>
        <EditorToolbar websiteId="w-tb" />
        <DesignSystemPanel />
      </BuilderProvider>
    );

    expect(screen.getByRole('button', { name: 'Global FX' })).toHaveAttribute('title', 'Global FX & Surfaces');
    fireEvent.click(screen.getByRole('button', { name: /apply global styles/i }));
    expect(applyGlobalDesignToAllPages).toHaveBeenCalled();
    expect(screen.getByText('Global Styles Applied')).toBeInTheDocument();
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Global styles applied' }));
  });

  it('WS-025: LogoCloud exploded to canvas preserves objectFit contain so logos are not cropped', () => {
    const logoCloud = createDefaultLogoCloudSection();
    const canvasSec = explodePrebuiltSection(logoCloud, 'p-1', 0);
    const images = (canvasSec.children?.[0]?.children || []).filter((el) => el.type === 'image');
    expect(images.length).toBeGreaterThan(0);
    for (const img of images) {
      expect(img.styles.objectFit).toBe('contain');
      expect(img.styles.borderRadius).toBe('0px');
    }
  });

  it('WS-025 (20 Dec retest): every logo-cloud logo gets the same box, no wider than 160 px, on every device', () => {
    const logoCloud = createDefaultLogoCloudSection();
    const canvasSec = explodePrebuiltSection(logoCloud, 'p-1', 0);
    const images = (canvasSec.children?.[0]?.children || []).filter((el) => el.type === 'image');
    expect(images.length).toBe(5);
    const sizes = new Set(images.map((img) => `${img.styles.width}x${img.styles.height}`));
    expect(sizes.size).toBe(1);
    for (const img of images) {
      expect(parseFloat(String(img.styles.width))).toBeLessThanOrEqual(160);
      expect(img.styles.height).toBe('40px');
      expect((img.properties?.freePosition as { height?: number })?.height).toBe(40);
      expect(img.responsiveStyles?.tablet?.height).toBe('40px');
      expect(parseFloat(String(img.responsiveStyles?.mobile?.width))).toBeLessThanOrEqual(160);
    }
  });

  it('WS-029: SkeletonImage renders a loading shimmer until image load completes', () => {
    const { container } = render(<SkeletonImage src="https://cdn.example.com/tpl.webp" alt="Orbit" />);
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    const img = screen.getByAltText('Orbit');
    expect(img.className).toContain('opacity-0');

    fireEvent.load(img);
    expect(container.querySelector('.animate-pulse')).not.toBeInTheDocument();
    expect(img.className).toContain('opacity-100');
  });

  it('WS-016: createWebsite does not reactivate GuidedTour once athena_guided_tour_done is stored', async () => {
    window.localStorage.setItem('athena_guided_tour_done', '1');
    await useBuilderStore.getState().createWebsite('Template Demo', 'blank');
    expect(useBuilderStore.getState().editor.tour.isActive).toBe(false);
    expect(useBuilderStore.getState().editor.tour.isFinished).toBe(true);
  });

  it('WS-005: Exploded hero preserves CTA routes, fixPlaceholderLinksInPages clears # placeholders, and PublishDialog blocks/fixes # links', async () => {
    const hero = createDefaultHeroSection();
    const explodedHero = explodePrebuiltSection(hero, 'p-1', 0);
    const heroButtons = (explodedHero.children?.[0]?.children || []).filter((el) => el.type === 'button');
    expect(heroButtons.map((b) => b.content.href)).toEqual(['#features-section', '#call-to-action']);

    const fixedPages = fixPlaceholderLinksInPages([
      {
        navbar: { links: [{ label: 'Contact', href: '#' }, { label: 'Home', href: '#' }] },
        footer: { links: [{ label: 'Top', href: '#' }], columns: [{ links: [{ label: 'Legal', href: '#' }] }] },
        sections: [{ content: { primaryRouteUrl: '#', secondaryRouteUrl: '#' }, children: [] }],
      },
    ]);
    expect(countPlaceholderLinks(fixedPages)).toBe(0);
    expect(fixedPages[0].navbar?.links?.map((l) => l.href)).toEqual(['/contact', '/']);
    expect(fixedPages[0].sections?.[0].content?.primaryRouteUrl).toBe('#features-section');
    expect(fixedPages[0].sections?.[0].content?.secondaryRouteUrl).toBe('#call-to-action');

    useBuilderStore.setState({
      activeWebsiteId: 'w-fixhash',
      activePageId: 'p-fixhash',
      websites: [
        {
          id: 'w-fixhash',
          name: 'Hash Fix Site',
          status: 'Draft',
          subdomain: 'hash-fix',
          pages: [
            {
              id: 'p-fixhash',
              name: 'Home',
              slug: '/',
              navbar: { links: [{ label: 'About', href: '/' }] },
              footer: { links: [{ label: 'Privacy', href: '#' }] },
              sections: [],
            },
          ],
        },
      ] as any,
      history: [[]],
      historyIndex: 0,
    });

    render(<PublishDialog open={true} onOpenChange={() => {}} websiteId="w-fixhash" />);
    fireEvent.click(screen.getByRole('button', { name: /Publish Website/i }));
    expect(mockPublishWebsite).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Fix Placeholder Links' }));
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Fix Placeholder Links' })).not.toBeInTheDocument();
    });
  });

  it('WS-017: SiteThumbnail ignores literal [object Object] legacy strings and DashboardProfile rejects junk punctuation names', async () => {
    const legacyPage = {
      id: 'p-legacy',
      name: 'Home',
      slug: '/',
      navbar: {
        logo: { text: '[object Object]' },
        links: [{ label: '[object Object]' }, { label: 'About' }],
        styles: { backgroundColor: '#ffffff', textColor: '#0f172a' },
      },
      sections: [],
    };
    render(<SiteThumbnail site={{ name: 'Clean Site', pages: [legacyPage as any] }} />);
    expect(screen.queryByText('[object Object]')).not.toBeInTheDocument();
    expect(screen.getByText('About')).toBeInTheDocument();

    const { default: DashboardProfile } = await import('@/pages/DashboardProfile');
    render(
      <MemoryRouter>
        <DashboardProfile />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /edit/i }));
    const nameInput = screen.getByLabelText('Display Name');
    fireEvent.change(nameInput, { target: { value: 'nm,' } });
    fireEvent.click(screen.getByRole('button', { name: /save/i }));

    expect(screen.getByText('Enter a valid display name with at least 2 letters or numbers.')).toBeInTheDocument();
    expect(mockUpdateUserProfile).not.toHaveBeenCalled();
  });
});
