/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DndContext } from '@dnd-kit/core';
import {
  createDefaultNavbar,
  createDefaultFooter,
  createPageForSlug,
  ensureNavLinkedPages,
  getBlankPage,
} from '@/lib/defaultPageData';
import { resolveStyles } from './styles';
import { explodePrebuiltSection } from './prebuiltToCanvas';
import { estimatedElementHeight, resolveNonOverlappingOrigin, resolveResponsiveContainerLayout } from './freeMove';
import { addElementToPage } from './documentOps';
import { createButtonElement, createHeadingElement, createParagraphElement } from './defaults';
import { computeAlignmentGuides } from './canvas/guides';
import { patchWebsiteDocument } from './websiteDocument';
import { CanvasRenderer } from './canvas/CanvasRenderer';
import { CanvasEngineContext, type CanvasEngineValue } from './canvas/CanvasEngineContext';
import { CanvasProperties } from './components/CanvasProperties';
import useBuilderStore from '@/store/useBuilderStore';
import { BuilderProvider } from '@/contexts/BuilderContext';

vi.mock('@/api/website', () => ({
  default: {
    getWebsiteById: vi.fn(),
    updateWebsite: vi.fn(),
  },
}));

describe('Web Studio reported bug fixes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBuilderStore.getState().resetWorkspace();
  });

  it('starts Blank Canvas genuinely blank with no forced header, footer, or sections', () => {
    const blank = getBlankPage();
    expect(blank.navbar).toBeNull();
    expect(blank.footer).toBeNull();
    expect(blank.sections).toEqual([]);
  });

  it('materializes missing internal nav-linked pages (/about, /services, /pricing, /contact, /start)', () => {
    const navbar = createDefaultNavbar();
    const home = {
      ...getBlankPage(),
      id: 'home-1',
      name: 'Home',
      slug: '/',
      navbar,
      footer: createDefaultFooter(),
    };
    const pages = ensureNavLinkedPages([home]);
    const slugs = pages.map((p) => p.slug);
    expect(slugs).toContain('/about');
    expect(slugs).toContain('/services');
    expect(slugs).toContain('/pricing');
    expect(slugs).toContain('/contact');
    expect(slugs).toContain('/start');

    const contactPage = createPageForSlug('/contact', 'Contact', {
      navbar,
      footer: home.footer,
    });
    expect(contactPage.sections.length).toBeGreaterThan(0);
    expect(contactPage.navbar).toBeTruthy();
  });

  it('renders a buildable body with quick-add controls when a new page has header/footer and no sections', () => {
    const pageId = 'empty-page-1';
    const websiteId = 'site-empty-test';
    const navbar = createDefaultNavbar();
    const footer = createDefaultFooter();
    const emptyPage = {
      id: pageId,
      name: 'About',
      slug: '/about',
      navbar,
      footer,
      sections: [],
      meta: { title: 'About', description: '' },
    };

    useBuilderStore.setState({
      websites: [
        {
          id: websiteId,
          name: 'Test Site',
          status: 'Draft',
          lastEdited: new Date().toISOString(),
          pages: [emptyPage as any],
          activePageId: pageId,
          templateId: 'blank',
        },
      ],
      activeWebsiteId: websiteId,
      activePageId: pageId,
      history: [[emptyPage as any]],
      historyIndex: 0,
    });

    const engineValue: CanvasEngineValue = {
      previewMode: false,
      hoveredNodeId: null,
      setHoveredNodeId: vi.fn(),
      editingNodeId: null,
      setEditingNodeId: vi.fn(),
      viewportRef: { current: null },
      frameRef: { current: null },
      overlayRef: { current: null },
      scalerRef: { current: null },
      zoom: 100,
      device: 'desktop',
      resizePreview: null,
      setResizePreview: vi.fn(),
      guides: [],
      setGuides: vi.fn(),
      interacting: false,
      setInteracting: vi.fn(),
      liveGeometryRef: { current: {} },
      clickSuppressRef: { current: false },
    };

    render(
      <MemoryRouter>
        <BuilderProvider>
          <DndContext>
            <CanvasEngineContext.Provider value={engineValue}>
              <CanvasRenderer
                pageId={pageId}
                sections={[]}
                navbar={navbar}
                footer={footer}
                globalStyles={{}}
              />
            </CanvasEngineContext.Provider>
          </DndContext>
        </BuilderProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Drag sections or elements here/i)).toBeInTheDocument();
    expect(document.querySelector('[data-canvas-empty-page="true"]')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add section/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /heading/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /form/i })).toBeInTheDocument();
  });

  it('offers Back to Editor and quick-add actions in Preview Mode when an empty page has no sections yet', () => {
    const pageId = 'empty-preview-1';
    const websiteId = 'site-empty-preview';
    const emptyPage = {
      id: pageId,
      name: 'Home',
      slug: '/',
      navbar: createDefaultNavbar(),
      footer: createDefaultFooter(),
      sections: [],
      meta: { title: 'Home', description: '' },
    };

    useBuilderStore.setState({
      websites: [
        {
          id: websiteId,
          name: 'Empty Preview Site',
          status: 'Draft',
          lastEdited: new Date().toISOString(),
          pages: [emptyPage as any],
          activePageId: pageId,
          templateId: 'blank',
        },
      ],
      activeWebsiteId: websiteId,
      activePageId: pageId,
      history: [[emptyPage as any]],
      historyIndex: 0,
      editor: {
        ...useBuilderStore.getState().editor,
        previewMode: true,
      },
    });

    const engineValue: CanvasEngineValue = {
      previewMode: true,
      hoveredNodeId: null,
      setHoveredNodeId: vi.fn(),
      editingNodeId: null,
      setEditingNodeId: vi.fn(),
      viewportRef: { current: null },
      frameRef: { current: null },
      overlayRef: { current: null },
      scalerRef: { current: null },
      zoom: 100,
      device: 'desktop',
      resizePreview: null,
      setResizePreview: vi.fn(),
      guides: [],
      setGuides: vi.fn(),
      interacting: false,
      setInteracting: vi.fn(),
      liveGeometryRef: { current: {} },
      clickSuppressRef: { current: false },
    };

    render(
      <MemoryRouter>
        <BuilderProvider>
          <DndContext>
            <CanvasEngineContext.Provider value={engineValue}>
              <CanvasRenderer
                pageId={pageId}
                sections={[]}
                navbar={emptyPage.navbar}
                footer={emptyPage.footer}
                globalStyles={{}}
              />
            </CanvasEngineContext.Provider>
          </DndContext>
        </BuilderProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/No sections on this page yet/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /\+ add section/i }));
    expect(useBuilderStore.getState().editor.previewMode).toBe(false);
    expect(useBuilderStore.getState().getActivePage()?.sections.length).toBeGreaterThan(0);
  });

  it('prevents squashed buttons and upward top compression on mobile, and keeps text height auto', () => {
    const resolvedBtn = resolveStyles(
      { position: 'absolute', left: '40px', top: '140px', width: '160px', height: '48px' },
      {},
      'mobile'
    );
    expect(parseFloat(String(resolvedBtn.width))).toBe(160);
    expect(parseFloat(String(resolvedBtn.top))).toBe(140);

    const resolvedText = resolveStyles(
      { position: 'absolute', left: '20px', top: '200px', width: '320px', height: '44px', fontSize: '18px' },
      {},
      'mobile'
    );
    expect(resolvedText.height).toBe('auto');
    expect(resolvedText.minHeight).toBe('44px');
  });

  it('generates mobile/tablet reflow layouts and avoids 500px hero gaps in exploded sections', () => {
    const explodedHero = explodePrebuiltSection(
      {
        id: 'hero-1',
        type: 'hero',
        name: 'Hero',
        content: {
          headline: 'Launch Faster With Athena',
          subheadline: 'A crisp value proposition that stays readable on mobile without overlapping text.',
          ctaText: 'Get Started',
        },
        styles: {},
      },
      'page-hero',
      0
    );

    expect(explodedHero).not.toBeNull();
    const minH = parseFloat(String(explodedHero.styles.minHeight || '0'));
    expect(minH).toBeGreaterThanOrEqual(240);
    expect(minH).toBeLessThan(650);

    const elements = explodedHero.children[0]?.children || [];
    expect(elements.length).toBeGreaterThanOrEqual(3);
    for (const el of elements) {
      expect(el.responsiveStyles?.mobile?.left).toBeDefined();
      expect(el.responsiveStyles?.mobile?.top).toBeDefined();
      expect(el.responsiveStyles?.mobile?.width).toBeDefined();
      expect(el.responsiveStyles?.tablet?.left).toBeDefined();
    }
  });

  it('prevents newly placed forms/elements from overlapping existing hero content and provides snap guides', () => {
    const heroHeading = {
      ...createHeadingElement('cnt-1', 0),
      styles: { position: 'absolute' as const, left: '48px', top: '48px', width: '520px', height: '80px' },
      content: { text: 'Hero Headline', tag: 'h1' },
    };
    const origin = resolveNonOverlappingOrigin(
      { x: 48, y: 60, width: 420, height: 260 },
      [heroHeading]
    );
    expect(origin.y).toBeGreaterThanOrEqual(140);

    const alignment = computeAlignmentGuides(
      { id: 'moving-1', x: 52, y: 200, width: 300, height: 100 },
      [{ id: 'hero-1', x: 48, y: 48, width: 520, height: 80 }]
    );
    expect(alignment.x).toBe(48);
    expect(alignment.guides.some((g) => g.axis === 'x' && g.position === 48)).toBe(true);
  });

  it('applies active page theme fonts and palette colors to newly added elements', () => {
    const page = {
      id: 'p-theme',
      sections: [],
      globalStyles: {
        headingFont: 'Playfair Display',
        bodyFont: 'Inter',
        primaryColor: '#7c3aed',
        textColor: '#1e293b',
      },
    };
    const res1 = addElementToPage(page, null, 'text', 'heading');
    const heading = res1.sections[0].children[0].children[0];
    expect(heading.styles.fontFamily).toBe('Playfair Display');
    expect(heading.styles.color).toBe('#1e293b');

    const res2 = addElementToPage({ ...page, sections: res1.sections }, heading.id, 'button');
    const btn = res2.sections[0].children[0].children[1];
    expect(btn.styles.fontFamily).toBe('Inter');
    expect(btn.styles.backgroundColor).toBe('#7c3aed');
  });

  it('coalesces typed text edits via historyGroup so a single undo reverts typed text and redo restores it', () => {
    const heading = {
      ...createHeadingElement('cnt-1', 0),
      id: 'txt-1',
      name: 'Heading',
      content: { text: 'Original', tag: 'h1' },
    };
    const page = {
      id: 'p-1',
      name: 'Home',
      slug: '/',
      sections: [
        {
          id: 'sec-1',
          kind: 'canvas',
          type: 'custom',
          name: 'Section 1',
          visible: true,
          styles: { minHeight: '300px' },
          children: [
            {
              id: 'cnt-1',
              kind: 'container',
              name: 'Container',
              visible: true,
              styles: { position: 'relative' },
              children: [heading],
            },
          ],
        },
      ],
    };

    useBuilderStore.setState({
      websites: [
        {
          id: 'w-undo',
          name: 'Undo Site',
          status: 'Draft',
          lastEdited: new Date().toISOString(),
          pages: [page as any],
          activePageId: 'p-1',
          templateId: 'blank',
        },
      ],
      activeWebsiteId: 'w-undo',
      activePageId: 'p-1',
      history: [[page as any]],
      historyIndex: 0,
    });

    const group = 'inline-text:txt-1:session-1';
    useBuilderStore.getState().updateCanvasNode('txt-1', { content: { text: 'Updated A', tag: 'h1' } }, { historyGroup: group });
    useBuilderStore.getState().updateCanvasNode('txt-1', { content: { text: 'Updated AB', tag: 'h1' } }, { historyGroup: group });
    useBuilderStore.getState().updateCanvasNode('txt-1', { content: { text: 'Updated ABC', tag: 'h1' } }, { historyGroup: group });

    expect(useBuilderStore.getState().history.length).toBe(2);
    useBuilderStore.getState().undo();
    const afterUndoText = (useBuilderStore.getState().getActivePage()?.sections?.[0] as any)?.children?.[0]?.children?.[0]?.content?.text;
    expect(afterUndoText).toBe('Original');

    useBuilderStore.getState().redo();
    const afterRedoText = (useBuilderStore.getState().getActivePage()?.sections?.[0] as any)?.children?.[0]?.children?.[0]?.content?.text;
    expect(afterRedoText).toBe('Updated ABC');
  });

  it('prunes dead internal nav links from remaining pages when a page is deleted', () => {
    const navbar = createDefaultNavbar();
    const home = { ...getBlankPage(), id: 'p-home', name: 'Home', slug: '/', navbar, footer: createDefaultFooter() };
    const about = createPageForSlug('/about', 'About', { navbar, footer: home.footer });

    useBuilderStore.setState({
      websites: [
        {
          id: 'w-del',
          name: 'Delete Link Test',
          status: 'Draft',
          lastEdited: new Date().toISOString(),
          pages: [home as any, about as any],
          activePageId: 'p-home',
          templateId: 'blank',
        },
      ],
      activeWebsiteId: 'w-del',
      activePageId: 'p-home',
      history: [[home as any, about as any]],
      historyIndex: 0,
    });

    useBuilderStore.getState().deletePage(about.id);
    const updatedHome = useBuilderStore.getState().websites[0].pages[0] as any;
    const navHrefs = (updatedHome.navbar?.links || []).map((l: any) => l.href);
    expect(navHrefs).not.toContain('/about');
  });

  it('auto-retries 409 only for this tab’s own newer revision and throws changed-elsewhere conflict otherwise', async () => {
    const websiteApi = (await import('@/api/website')).default as unknown as {
      updateWebsite: ReturnType<typeof vi.fn>;
      getWebsiteById: ReturnType<typeof vi.fn>;
    };

    websiteApi.updateWebsite
      .mockRejectedValueOnce({ response: { status: 409 } })
      .mockResolvedValueOnce({ data: { website: { id: 'w-1', revision: 6 } } });

    const res = await patchWebsiteDocument(
      'w-1',
      { name: 'Site', revision: 3 },
      { expectedOwnRevision: () => 5 }
    );
    expect(websiteApi.getWebsiteById).not.toHaveBeenCalled();
    expect(websiteApi.updateWebsite).toHaveBeenCalledTimes(2);
    expect(websiteApi.updateWebsite).toHaveBeenLastCalledWith('w-1', { name: 'Site', revision: 5 });
    expect(res.data.website.revision).toBe(6);

    websiteApi.updateWebsite.mockReset();
    websiteApi.updateWebsite.mockRejectedValueOnce({ response: { status: 409 } });
    await expect(
      patchWebsiteDocument('w-2', { name: 'Site 2', revision: 4 }, { expectedOwnRevision: () => 4 })
    ).rejects.toThrow(/changed elsewhere/i);
    expect(websiteApi.updateWebsite).toHaveBeenCalledTimes(1);
    expect(websiteApi.getWebsiteById).not.toHaveBeenCalled();
  });

  it('exposes extended SEO controls (OG image, canonical URL, robots, sitemap) on Page panel', () => {
    const page = {
      ...getBlankPage(),
      id: 'p-seo',
      name: 'Pricing',
      slug: '/pricing',
      meta: { title: 'Pricing', description: 'Plans' },
    };
    useBuilderStore.setState({
      websites: [
        {
          id: 'w-seo',
          name: 'SEO Site',
          status: 'Draft',
          lastEdited: new Date().toISOString(),
          pages: [page as any],
          activePageId: 'p-seo',
          templateId: 'blank',
        },
      ],
      activeWebsiteId: 'w-seo',
      activePageId: 'p-seo',
      history: [[page as any]],
      historyIndex: 0,
    });

    render(<CanvasProperties />);

    const ogInput = screen.getByPlaceholderText('https://example.com/og-image.jpg');
    fireEvent.change(ogInput, { target: { value: 'http://insecure.example.com/og.png' } });
    expect(screen.getByText(/must start with https:\/\//i)).toBeInTheDocument();
    expect(useBuilderStore.getState().getActivePage()?.meta?.ogImage).toBeUndefined();

    fireEvent.change(ogInput, { target: { value: 'https://cdn.example.com/og.png' } });

    const canonicalInput = screen.getByPlaceholderText('https://yourdomain.com/pricing');
    fireEvent.change(canonicalInput, { target: { value: 'not-a-url' } });
    expect(screen.getByText(/enter a valid https:\/\/ url/i)).toBeInTheDocument();
    fireEvent.change(canonicalInput, { target: { value: 'https://example.com/pricing' } });

    const updatedMeta = useBuilderStore.getState().getActivePage()?.meta;
    expect(updatedMeta?.ogImage).toBe('https://cdn.example.com/og.png');
    expect(updatedMeta?.canonicalUrl).toBe('https://example.com/pricing');
  });

  it('keeps button element defaults clean and readable', () => {
    const btn = createButtonElement('cnt-1', 0);
    expect(btn.type).toBe('button');
    expect(btn.content?.label).toBeTruthy();
  });

  it('reflows un-overridden Blank Canvas desktop elements cleanly on mobile without overlapping text or squashed buttons', () => {
    const heading = {
      ...createHeadingElement('cnt-mob', 0),
      id: 'h-mob',
      content: { text: 'Build And Launch Your Entire Website Faster', tag: 'h1' },
      styles: { position: 'absolute' as const, left: '48px', top: '48px', width: '640px', fontSize: '48px', lineHeight: '1.2' },
    };
    const para = {
      ...createParagraphElement('cnt-mob', 1),
      id: 'p-mob',
      content: { text: 'Write rich product copy, add interactive forms, and publish cleanly on any screen.', tag: 'p' },
      styles: { position: 'absolute' as const, left: '48px', top: '110px', width: '520px', fontSize: '18px', lineHeight: '1.6' },
    };
    const defaultBtn = createButtonElement('cnt-mob', 2);
    const squashedBtn = {
      ...defaultBtn,
      id: 'b-mob',
      content: { label: 'Start Your Free Trial', href: '/start' },
      // Simulate previously squashed button width on desktop/saved doc while preserving pill visual styles
      styles: {
        ...defaultBtn.styles,
        position: 'absolute' as const,
        left: '620px',
        top: '48px',
        width: '58px',
        height: '44px',
        fontSize: '15px',
      },
    };

    const layout = resolveResponsiveContainerLayout([heading, para, squashedBtn], 'mobile');
    const hLayout = layout.byId['h-mob'];
    const pLayout = layout.byId['p-mob'];
    const bLayout = layout.byId['b-mob'];

    expect(hLayout.width).toBeLessThanOrEqual(350);
    expect(hLayout.styles.height).toBe('auto');
    expect(pLayout.top).toBeGreaterThanOrEqual(hLayout.top + hLayout.height + 12);
    expect(bLayout.width).toBeGreaterThanOrEqual(180);
    expect(bLayout.styles.whiteSpace).toBe('nowrap');
    expect(bLayout.top).toBeGreaterThanOrEqual(pLayout.top + pLayout.height + 12);

    const section = {
      id: 'sec-mob',
      kind: 'canvas' as const,
      type: 'custom',
      name: 'Hero',
      visible: true,
      styles: { minHeight: '300px' },
      children: [
        {
          id: 'cnt-mob',
          kind: 'container' as const,
          parentId: 'sec-mob',
          name: 'Surface',
          order: 0,
          content: {},
          styles: { position: 'relative' as const, width: '100%' },
          properties: { placement: 'flow', role: 'surface' },
          visibility: { desktop: true, tablet: true, mobile: true },
          children: [heading, para, squashedBtn],
        },
      ],
    };

    const engineValue: CanvasEngineValue = {
      previewMode: true,
      hoveredNodeId: null,
      setHoveredNodeId: vi.fn(),
      editingNodeId: null,
      setEditingNodeId: vi.fn(),
      viewportRef: { current: null },
      frameRef: { current: null },
      overlayRef: { current: null },
      scalerRef: { current: null },
      zoom: 100,
      device: 'mobile',
      resizePreview: null,
      setResizePreview: vi.fn(),
      guides: [],
      setGuides: vi.fn(),
      interacting: false,
      setInteracting: vi.fn(),
      liveGeometryRef: { current: {} },
      clickSuppressRef: { current: false },
    };

    render(
      <MemoryRouter>
        <BuilderProvider>
          <DndContext>
            <CanvasEngineContext.Provider value={engineValue}>
              <CanvasRenderer pageId="page-mob-dom" sections={[section as any]} navbar={null} footer={null} globalStyles={{}} />
            </CanvasEngineContext.Provider>
          </DndContext>
        </BuilderProvider>
      </MemoryRouter>
    );

    const btnNode = document.querySelector('[data-canvas-node="b-mob"]') as HTMLElement;
    const btnAnchor = btnNode.querySelector('a') as HTMLElement;
    const paraNode = document.querySelector('[data-canvas-node="p-mob"]') as HTMLElement;
    const headNode = document.querySelector('[data-canvas-node="h-mob"]') as HTMLElement;
    expect(parseFloat(btnNode.style.width)).toBeGreaterThanOrEqual(180);
    expect(btnNode.style.backgroundColor).toBe('');
    expect(btnNode.style.padding).toBe('');
    expect(btnAnchor.style.whiteSpace).toBe('nowrap');
    expect(btnAnchor.style.backgroundColor).toBeTruthy();
    expect(parseFloat(paraNode.style.top)).toBeGreaterThan(parseFloat(headNode.style.top) + 60);
  });

  it('automatically pushes down mobile elements in exploded sections when edited headings wrap taller', () => {
    const hero = explodePrebuiltSection(
      {
        id: 'hero-long',
        type: 'hero',
        name: 'Hero',
        content: {
          headline: 'Transform Your Entire Enterprise Digital Presence Starting Today',
          subheadline: 'Detailed subheadline underneath that must never overlap with a multi-line heading on mobile.',
          ctaText: 'Start Your Transformation',
          ctaSecondaryText: 'Watch Our Story',
        },
        styles: {},
      },
      'page-mob',
      0
    );

    const items = hero.children[0].children;
    // Simulate user lengthening the heading after section was created
    items[0].content = { ...items[0].content, text: 'Transform Your Entire Enterprise Digital Presence And Every Customer Touchpoint Starting Today' };
    const layout = resolveResponsiveContainerLayout(items, 'mobile');
    const hBox = layout.byId[items[0].id];
    const pBox = layout.byId[items[1].id];
    const b1Box = layout.byId[items[2].id];

    expect(pBox.top).toBeGreaterThanOrEqual(hBox.top + hBox.height + 12);
    expect(b1Box.top).toBeGreaterThanOrEqual(pBox.top + pBox.height + 12);
    expect(b1Box.width).toBeGreaterThanOrEqual(200);
    expect(b1Box.styles.whiteSpace).toBe('nowrap');
  });

  it('exits inline contenteditable mode when previewMode turns true', () => {
    const heading = {
      ...createHeadingElement('cnt-prev', 0),
      id: 'h-prev',
      content: { text: 'Editable Heading', tag: 'h1' },
    };
    const section = {
      id: 'sec-prev',
      kind: 'canvas' as const,
      type: 'custom',
      name: 'Hero',
      visible: true,
      styles: { minHeight: '240px' },
      children: [
        {
          id: 'cnt-prev',
          kind: 'container' as const,
          parentId: 'sec-prev',
          name: 'Surface',
          order: 0,
          content: {},
          styles: { position: 'relative' as const, width: '100%' },
          properties: { placement: 'flow', role: 'surface' },
          visibility: { desktop: true, tablet: true, mobile: true },
          children: [heading],
        },
      ],
    };

    const setEditingNodeId = vi.fn();
    const makeEngine = (previewMode: boolean): CanvasEngineValue => ({
      previewMode,
      hoveredNodeId: null,
      setHoveredNodeId: vi.fn(),
      editingNodeId: 'h-prev',
      setEditingNodeId,
      viewportRef: { current: null },
      frameRef: { current: null },
      overlayRef: { current: null },
      scalerRef: { current: null },
      zoom: 100,
      device: 'desktop',
      resizePreview: null,
      setResizePreview: vi.fn(),
      guides: [],
      setGuides: vi.fn(),
      interacting: false,
      setInteracting: vi.fn(),
      liveGeometryRef: { current: {} },
      clickSuppressRef: { current: false },
    });

    const { rerender } = render(
      <MemoryRouter>
        <BuilderProvider>
          <DndContext>
            <CanvasEngineContext.Provider value={makeEngine(false)}>
              <CanvasRenderer pageId="p-prev" sections={[section as any]} navbar={null} footer={null} globalStyles={{}} />
            </CanvasEngineContext.Provider>
          </DndContext>
        </BuilderProvider>
      </MemoryRouter>
    );
    expect(document.querySelector('[contenteditable="true"]')).toBeTruthy();

    rerender(
      <MemoryRouter>
        <BuilderProvider>
          <DndContext>
            <CanvasEngineContext.Provider value={makeEngine(true)}>
              <CanvasRenderer pageId="p-prev" sections={[section as any]} navbar={null} footer={null} globalStyles={{}} />
            </CanvasEngineContext.Provider>
          </DndContext>
        </BuilderProvider>
      </MemoryRouter>
    );
    expect(document.querySelector('[contenteditable="true"]')).toBeNull();
  });

  it('never overlaps siblings when duplicating or dropping elements onto a Blank Canvas surface', () => {
    const blank = getBlankPage();
    useBuilderStore.setState({
      websites: [
        {
          id: 'w-blank-ops',
          name: 'Blank Ops',
          status: 'Draft',
          lastEdited: new Date().toISOString(),
          pages: [blank as any],
          activePageId: blank.id,
          templateId: 'blank',
        },
      ],
      activeWebsiteId: 'w-blank-ops',
      activePageId: blank.id,
      history: [[blank as any]],
      historyIndex: 0,
    });

    const h1 = useBuilderStore.getState().addCanvasElement('text', 'heading');
    expect(h1).toBeTruthy();
    const dupId = useBuilderStore.getState().duplicateCanvasNode(h1!);
    expect(dupId).toBeTruthy();

    const pageAfter = useBuilderStore.getState().getActivePage()!;
    const surfaceChildren = pageAfter.sections[0]?.children?.[0]?.children || [];
    expect(surfaceChildren.length).toBe(2);
    const [first, second] = surfaceChildren;
    const firstTop = parseFloat(String(first.styles.top || 0));
    const firstHeight = estimatedElementHeight(first);
    const secondTop = parseFloat(String(second.styles.top || 0));
    expect(secondTop).toBeGreaterThanOrEqual(firstTop + firstHeight + 16);

    // Dropping near the right edge clamps inside 1280px desktop surface width
    const droppedId = useBuilderStore.getState().addPaletteItem(
      { source: 'palette', itemKind: 'element', elementType: 'form', catalogId: 'form', name: 'Form' },
      { parentId: pageAfter.sections[0].children[0].id, parentKind: 'container', index: 2, edge: 'inside', accepts: ['element'] },
      undefined,
      { x: 1180, y: 120 }
    );
    expect(droppedId).toBeTruthy();
    const afterDrop = useBuilderStore.getState().getActivePage()!.sections[0].children[0].children;
    const dropped = afterDrop.find((c) => c.id === droppedId)!;
    const left = parseFloat(String(dropped.styles.left || 0));
    const width = parseFloat(String(dropped.styles.width || 0));
    expect(left + width).toBeLessThanOrEqual(1280);

    // Copy + paste near the bottom grows the Blank Canvas section and avoids sibling overlap
    useBuilderStore.getState().copyCanvasNode(droppedId);
    const pastedId = useBuilderStore.getState().pasteCanvasNode();
    expect(pastedId).toBeTruthy();
    const afterPastePage = useBuilderStore.getState().getActivePage()!;
    const surfaceAfterPaste = afterPastePage.sections[0].children[0];
    const pasted = surfaceAfterPaste.children.find((c) => c.id === pastedId)!;
    const pastedLeft = parseFloat(String(pasted.styles.left || 0));
    const pastedTop = parseFloat(String(pasted.styles.top || 0));
    const pastedWidth = parseFloat(String(pasted.styles.width || 0));
    expect(pastedLeft + pastedWidth).toBeLessThanOrEqual(1280);
    expect(pastedTop).toBeGreaterThanOrEqual(parseFloat(String(dropped.styles.top || 0)) + 20);
    expect(parseFloat(String(afterPastePage.sections[0].styles.minHeight || 0))).toBeGreaterThanOrEqual(pastedTop);
  });
});
