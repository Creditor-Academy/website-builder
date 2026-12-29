/**
 * @vitest-environment happy-dom
 */
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CanvasRenderer } from './CanvasRenderer';
import { CanvasEngineContext, type CanvasEngineValue } from './CanvasEngineContext';
import useBuilderStore from '@/store/useBuilderStore';
import type { CanvasSection } from '@/builder/types';

vi.mock('@/contexts/BuilderContext', () => ({
  useBuilder: () => ({
    state: { editor: { previewMode: false } },
    updateComponent: vi.fn(),
    deleteComponent: vi.fn(),
    selectComponent: vi.fn(),
    selectSection: vi.fn(),
    moveComponent: vi.fn(),
    updatePageName: vi.fn(),
    pages: [],
    setActivePage: vi.fn(),
    createPage: vi.fn(),
  }),
}));

function renderWithEngine(device: 'desktop' | 'tablet' | 'mobile', previewMode = false) {
  const engineValue: CanvasEngineValue = {
    previewMode,
    hoveredNodeId: null,
    setHoveredNodeId: vi.fn(),
    editingNodeId: null,
    setEditingNodeId: vi.fn(),
    viewportRef: { current: null },
    frameRef: { current: null },
    overlayRef: { current: null },
    scalerRef: { current: null },
    zoom: 100,
    device,
    resizePreview: null,
    setResizePreview: vi.fn(),
    guides: [],
    setGuides: vi.fn(),
    interacting: false,
    setInteracting: vi.fn(),
    liveGeometryRef: { current: {} },
    clickSuppressRef: { current: false },
  };

  return render(
    <MemoryRouter>
      <CanvasEngineContext.Provider value={engineValue}>
        <CanvasRenderer
          pageId="test-page"
          sections={[]}
          navbar={{ id: 'nav-1', links: [], styles: {} }}
          footer={{ id: 'ft-1', columns: [] }}
          globalStyles={{}}
        />
      </CanvasEngineContext.Provider>
    </MemoryRouter>
  );
}

describe('CanvasRenderer - Cross-Device Preview in Editing Mode', () => {
  it('renders mobile canvas with data-device="mobile" and mobile frame width', () => {
    const { container } = renderWithEngine('mobile');
    const root = container.querySelector('#canvas-root') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root.getAttribute('data-device')).toBe('mobile');
    expect(root.style.width).toBe('390px');
  });

  it('renders tablet canvas with data-device="tablet" and tablet frame width', () => {
    const { container } = renderWithEngine('tablet');
    const root = container.querySelector('#canvas-root') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root.getAttribute('data-device')).toBe('tablet');
    expect(root.style.width).toBe('768px');
  });

  it('renders desktop canvas with data-device="desktop" and desktop frame width', () => {
    const { container } = renderWithEngine('desktop');
    const root = container.querySelector('#canvas-root') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root.getAttribute('data-device')).toBe('desktop');
    expect(root.style.width).toBe('1280px');
  });

  it('injects cross-device CSS rules for grid, container, and typography', () => {
    const { container } = renderWithEngine('mobile');
    const styleTag = container.querySelector('style');
    expect(styleTag).toBeTruthy();
    const css = styleTag?.innerHTML || '';
    expect(css).toContain('#canvas-root[data-device="mobile"]');
    expect(css).toContain('grid-template-columns: repeat(1, minmax(0, 1fr))');
    expect(css).toContain('#canvas-root[data-device="tablet"]');
  });

  it('preserves redo steps when auto-growing a section on load', () => {
    const shortSection: CanvasSection = {
      id: 'sec-grow',
      type: 'section',
      kind: 'canvas',
      name: 'Hero',
      visible: true,
      styles: { minHeight: '200px' },
      children: [
        {
          id: 'el-tall',
          type: 'text',
          order: 0,
          styles: { position: 'absolute', left: '20px', top: '40px', width: '200px', height: '420px' },
          content: { text: 'Tall content' },
        },
      ],
    };
    const makePages = (minHeight: string) => [
      {
        id: 'page-grow',
        name: 'Home',
        slug: '/',
        sections: [{ ...shortSection, styles: { minHeight } }],
      },
    ];

    useBuilderStore.setState({
      activeWebsiteId: 'site-grow',
      activePageId: 'page-grow',
      websites: [{ id: 'site-grow', name: 'Site', status: 'Draft', pages: makePages('200px') }] as any,
      history: [makePages('200px') as any, makePages('260px') as any, makePages('300px') as any],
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
        <CanvasEngineContext.Provider value={engineValue}>
          <CanvasRenderer
            pageId="page-grow"
            sections={[shortSection]}
            navbar={{ id: 'nav-1', links: [], styles: {} }}
            footer={{ id: 'ft-1', columns: [] }}
            globalStyles={{}}
          />
        </CanvasEngineContext.Provider>
      </MemoryRouter>
    );

    const state = useBuilderStore.getState();
    expect(state.history).toHaveLength(3);
    expect(state.historyIndex).toBe(0);
    state.redo();
    expect(useBuilderStore.getState().historyIndex).toBe(1);
  });
});
