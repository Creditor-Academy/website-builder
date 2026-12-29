import { getFreePosition, isFreePositioned } from './tree';
import { resolveStyles } from './styles';
import { DEVICE_WIDTHS, type CanvasContainer, type CanvasElement, type CanvasSection, type CanvasStyles, type DeviceId, type FreePosition } from './types';

const DEFAULT_ORIGIN = { x: 64, y: 64 };
export const SURFACE_GROW_PADDING = 64;
export const MIN_CANVAS_HEIGHT = 800;
export const MIN_SECTION_HEIGHT = 240;
export const MAX_CANVAS_HEIGHT = 20000;
export const CANVAS_HEIGHT_HANDLE = 36;

export function clampCanvasHeight(height: number): number {
  return Math.max(MIN_CANVAS_HEIGHT, Math.min(MAX_CANVAS_HEIGHT, Math.round(height)));
}

function px(value?: string | number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return 0;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed === 'auto') return 0;
  if (trimmed.endsWith('%') || trimmed.endsWith('vw') || trimmed.endsWith('vh') || trimmed.endsWith('rem') || trimmed.endsWith('em')) {
    return 0;
  }
  const parsed = parseFloat(trimmed);
  return Number.isFinite(parsed) ? parsed : 0;
}

function verticalPaddingPx(styles: CanvasStyles): number {
  if (typeof styles.padding === 'string' && styles.padding.trim()) {
    const parts = styles.padding.trim().split(/\s+/).map((p) => px(p));
    if (parts.length === 1) return parts[0] * 2;
    if (parts.length >= 3) return parts[0] + parts[2];
    if (parts.length === 2) return parts[0] * 2;
  }
  return 0;
}

function horizontalPaddingPx(styles: CanvasStyles): number {
  if (typeof styles.padding === 'string' && styles.padding.trim()) {
    const parts = styles.padding.trim().split(/\s+/).map((p) => px(p));
    if (parts.length === 1) return parts[0] * 2;
    if (parts.length === 2 || parts.length === 3) return parts[1] * 2;
    if (parts.length >= 4) return parts[1] + parts[3];
  }
  return 0;
}

export function estimatedElementHeight(node: {
  type?: string;
  styles?: { height?: string; minHeight?: string; width?: string; fontSize?: string; lineHeight?: string };
  content?: Record<string, unknown>;
  properties?: Record<string, unknown>;
}): number {
  const pos = getFreePosition(node);
  const explicit = Math.max(pos.height || 0, px(node.styles?.height), px(node.styles?.minHeight));
  if (explicit > 0) return explicit;
  switch (node.type) {
    case 'form':
      return 440;
    case 'image':
      return 300;
    case 'video':
      return 260;
    case 'gallery':
      return 220;
    case 'pdf':
      return 120;
    case 'button':
      return 44;
    case 'icon':
      return 40;
    case 'divider':
      return 24;
    case 'social':
      return 48;
    case 'text': {
      const rawText = String(node.content?.text || '').replace(/<[^>]+>/g, '');
      const width = pos.width || px(node.styles?.width) || 520;
      const fontSize = px(node.styles?.fontSize) || 18;
      const lineHeight = px(node.styles?.lineHeight) || 1.5;
      const charsPerLine = Math.max(8, Math.floor(width / (fontSize * 0.56)));
      const lines = Math.max(1, Math.ceil((rawText.length || 1) / charsPerLine));
      return Math.max(40, Math.ceil(lines * fontSize * lineHeight + 16));
    }
    default:
      return 80;
  }
}

export function freeBottom(node: {
  type?: string;
  styles?: { height?: string; minHeight?: string; width?: string; fontSize?: string; lineHeight?: string; position?: string };
  content?: Record<string, unknown>;
  properties?: Record<string, unknown>;
}): number {
  if (!isFreePositioned(node)) return 0;
  const pos = getFreePosition(node);
  return pos.y + estimatedElementHeight(node);
}

export function childrenBottom(nodes: Array<{ styles?: { height?: string; minHeight?: string; position?: string }; properties?: Record<string, unknown> }> = []): number {
  return nodes.reduce((max, node) => Math.max(max, freeBottom(node)), 0);
}

function withGrownHeight<T extends { styles?: CanvasStyles | Record<string, any>; properties?: Record<string, any> }>(
  node: T,
  needed: number,
  options: { pad?: number; min?: number } = {}
): T {
  const pad = options.pad ?? SURFACE_GROW_PADDING;
  const min = options.min ?? 0;
  const current = Math.max(px(node.styles?.minHeight as string | number | undefined), px(node.styles?.height as string | number | undefined), min);
  const next = Math.max(current, min, Math.round(needed + pad));
  if (next <= current) return node;
  const freePos = node.properties?.freePosition as Record<string, unknown> | undefined;
  return {
    ...node,
    styles: {
      ...node.styles,
      minHeight: `${next}px`,
      ...(node.styles?.height ? { height: `${next}px` } : {}),
    },
    ...(freePos
      ? {
          properties: {
            ...node.properties,
            freePosition: { ...freePos, height: next },
          },
        }
      : {}),
  };
}

export function growSurfacesToFit(sections: CanvasSection[]): CanvasSection[] {
  return sections.map((section) => {
    const rawChildren = section.children || [];
    const hasInitialContent = rawChildren.some((container) => (container.children || []).length > 0 || isFreePositioned(container));
    const wasPlaceholder = Boolean(section.properties?.placeholder);
    const shouldShrinkPlaceholder = wasPlaceholder && hasInitialContent;

    let children = rawChildren.map((container) => {
      const needed = childrenBottom(container.children || []);
      if (shouldShrinkPlaceholder && (container.children || []).length > 0) {
        const compactMin = Math.max(MIN_SECTION_HEIGHT, needed > 0 ? Math.round(needed + 40) : MIN_SECTION_HEIGHT);
        return {
          ...container,
          styles: {
            ...container.styles,
            minHeight: `${compactMin}px`,
          },
        };
      }
      return needed > 0 ? withGrownHeight(container, needed, { pad: 40 }) : container;
    });

    // Keep stacked two-column containers non-overlapping on mobile
    const isTwoColStack = children.length === 2 && children.every((c) => Boolean(c.properties?.columnRole));
    let mobileNeeded = 0;
    if (isTwoColStack) {
      let mobileTop = 24;
      children = children.map((col) => {
        const colH = Math.max(px(col.styles.height), px(col.styles.minHeight), 280);
        const top = mobileTop;
        mobileTop += colH + 24;
        return {
          ...col,
          responsiveStyles: {
            ...col.responsiveStyles,
            mobile: { ...(col.responsiveStyles?.mobile || {}), top: `${top}px` },
          },
        };
      });
      mobileNeeded = mobileTop + 24;
    }

    const needed = Math.max(
      0,
      ...children.map((container) => {
        if (isFreePositioned(container)) return freeBottom(container);
        return Math.max(px(container.styles.minHeight), px(container.styles.height));
      })
    );
    const hasContent = children.some((container) => (container.children || []).length > 0 || isFreePositioned(container));
    const sectionMin = hasContent ? MIN_SECTION_HEIGHT : MIN_CANVAS_HEIGHT;
    const baseSection = shouldShrinkPlaceholder
      ? {
          ...section,
          styles: {
            ...section.styles,
            minHeight: `${Math.max(MIN_SECTION_HEIGHT, Math.round(needed + 40))}px`,
          },
          properties: {
            ...section.properties,
            placeholder: undefined,
          },
          children,
        }
      : { ...section, children };
    const grownSection = withGrownHeight(baseSection, needed, { pad: 40, min: sectionMin });
    if (mobileNeeded > 0) {
      const currentMobileMin = px(grownSection.responsiveStyles?.mobile?.minHeight);
      const nextMobileMin = Math.max(currentMobileMin, MIN_SECTION_HEIGHT, Math.round(mobileNeeded));
      return {
        ...grownSection,
        responsiveStyles: {
          ...grownSection.responsiveStyles,
          mobile: {
            ...(grownSection.responsiveStyles?.mobile || {}),
            minHeight: `${nextMobileMin}px`,
          },
        },
      };
    }
    return grownSection;
  });
}

export function growOffsetParents(node: HTMLElement | null, padding = SURFACE_GROW_PADDING) {
  let current = node;
  while (current) {
    const parent = current.offsetParent as HTMLElement | null;
    if (!parent) break;
    const needed = Math.round(current.offsetTop + current.offsetHeight + padding);
    if (needed > parent.clientHeight) {
      parent.style.minHeight = `${needed}px`;
      if (parent.style.height) parent.style.height = `${needed}px`;
    }
    if (parent.id === 'canvas-root' || parent.dataset.canvasKind === 'page') break;
    current = parent;
  }
}

export function defaultFreeSize(element: CanvasElement): { width?: string; height?: string } {
  const tag = String(element.content?.tag || '');
  if (element.name === 'Heading' || tag === 'h1' || tag === 'h2' || tag === 'h3') {
    return { width: '640px' };
  }
  switch (element.type) {
    case 'image':
      return { width: '480px' };
    case 'video':
      return { width: '560px' };
    case 'button':
      return { width: '180px', height: '44px' };
    case 'icon':
      return { width: '40px', height: '40px' };
    case 'divider':
      return { width: '480px', height: '2px' };
    case 'form':
    case 'pdf':
      return { width: '480px' };
    case 'gallery':
      return { width: '640px' };
    case 'social':
      return { width: '280px' };
    case 'html':
    case 'text':
    default:
      return { width: '520px' };
  }
}

export function nextFreeOrigin(
  siblings: Array<{
    type?: string;
    styles?: { height?: string; minHeight?: string; width?: string; fontSize?: string; lineHeight?: string };
    content?: Record<string, unknown>;
    properties?: Record<string, unknown>;
  }>,
  baseOrigin: { x: number; y: number } = DEFAULT_ORIGIN
): { x: number; y: number } {
  if (!siblings.length) return { ...baseOrigin };
  let bottom = baseOrigin.y;
  for (const sibling of siblings) {
    const pos = getFreePosition(sibling);
    const height = estimatedElementHeight(sibling);
    bottom = Math.max(bottom, pos.y + height + 24);
  }
  return { x: baseOrigin.x, y: Math.round(bottom) };
}

export function resolveNonOverlappingOrigin(
  candidate: { x: number; y: number; width: number; height: number },
  siblings: Array<{
    type?: string;
    styles?: { left?: string; top?: string; width?: string; height?: string; minHeight?: string; fontSize?: string; lineHeight?: string; position?: string };
    content?: Record<string, unknown>;
    properties?: Record<string, unknown>;
  }>,
  gap = 20
): { x: number; y: number } {
  let y = Math.round(candidate.y);
  const x = Math.round(candidate.x);
  const width = Math.max(32, candidate.width);
  const height = Math.max(32, candidate.height);

  const boxes = siblings
    .filter((s) => isFreePositioned(s))
    .map((s) => {
      const pos = getFreePosition(s);
      const w = pos.width || px(s.styles?.width) || 320;
      const h = estimatedElementHeight(s);
      return { x: pos.x, y: pos.y, right: pos.x + w, bottom: pos.y + h };
    });

  let shifted = true;
  let guard = 0;
  while (shifted && guard < 30) {
    shifted = false;
    guard++;
    for (const box of boxes) {
      const horizOverlap = x < box.right - 2 && box.x < x + width - 2;
      const vertOverlap = y < box.bottom - 2 && box.y < y + height - 2;
      if (horizOverlap && vertOverlap) {
        y = Math.round(box.bottom + gap);
        shifted = true;
        break;
      }
    }
  }
  return { x, y };
}

export function computeCanvasSectionMinHeight(baseMinH: number, requiredMinH: number): number {
  return Math.max(baseMinH || 0, requiredMinH || 0, MIN_SECTION_HEIGHT);
}

export function withFreePlacement(element: CanvasElement, at?: { x: number; y: number }): CanvasElement {
  const origin = at || DEFAULT_ORIGIN;
  const size = defaultFreeSize(element);
  const width = !element.styles.width || element.styles.width === '100%' ? size.width : element.styles.width;
  const height = element.styles.height || size.height;
  return {
    ...element,
    styles: {
      ...element.styles,
      ...(width ? { width } : {}),
      ...(height ? { height } : {}),
      position: 'absolute',
      left: `${Math.round(origin.x)}px`,
      top: `${Math.round(origin.y)}px`,
    },
    properties: {
      ...element.properties,
      placement: 'absolute',
      freePosition: {
        x: origin.x,
        y: origin.y,
        width: width ? parseFloat(width) : undefined,
        height: height ? parseFloat(height) : undefined,
        zIndex: 1,
      } satisfies FreePosition,
    },
  };
}

export function withFreeContainerPlacement(container: CanvasContainer, at?: { x: number; y: number }): CanvasContainer {
  const origin = at || DEFAULT_ORIGIN;
  const width = !container.styles.width || container.styles.width === '100%' ? '560px' : container.styles.width;
  const height = container.styles.height || container.styles.minHeight || '320px';
  return {
    ...container,
    styles: {
      ...container.styles,
      width,
      height,
      minHeight: height,
      position: 'absolute',
      left: `${Math.round(origin.x)}px`,
      top: `${Math.round(origin.y)}px`,
    },
    properties: {
      ...container.properties,
      placement: 'absolute',
      freePosition: {
        x: origin.x,
        y: origin.y,
        width: parseFloat(width) || 560,
        height: parseFloat(height) || 320,
        zIndex: 1,
      } satisfies FreePosition,
    },
  };
}

export function collectFlowElements(sections: CanvasSection[]): Array<{ id: string; containerId: string }> {
  const items: Array<{ id: string; containerId: string }> = [];
  for (const section of sections) {
    for (const container of section.children || []) {
      for (const element of container.children || []) {
        if (!isFreePositioned(element)) {
          items.push({ id: element.id, containerId: container.id });
        }
      }
    }
  }
  return items;
}

export function isLayoutSurface(node: { properties?: Record<string, unknown>; styles?: { position?: string } }): boolean {
  if (node.properties?.role === 'surface') return true;
  return node.properties?.placement === 'flow' && node.styles?.position !== 'absolute';
}

export function asLayoutSurface(container: CanvasContainer, children: CanvasElement[] = container.children || []): CanvasContainer {
  const { left: _left, top: _top, width: _width, height: _height, ...styles } = container.styles || {};
  return {
    ...container,
    name: container.name === 'Container' ? 'Canvas' : container.name,
    styles: {
      ...styles,
      position: 'relative',
      width: '100%',
      left: undefined,
      top: undefined,
      height: undefined,
      minHeight: styles.minHeight || `${MIN_CANVAS_HEIGHT}px`,
    },
    properties: {
      ...container.properties,
      placement: 'flow',
      role: 'surface',
      freePosition: undefined,
    },
    children,
  };
}

export function estimateResponsiveElementHeight(
  element: Pick<CanvasElement, 'type' | 'content' | 'properties' | 'styles'>,
  resolvedStyles: CanvasStyles,
  widthPx: number
): number {
  const safeWidth = Math.max(120, widthPx);
  switch (element.type) {
    case 'text': {
      const rawHtml = String(element.content?.text || '');
      const paragraphs = rawHtml
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .split('\n');
      const tag = String(element.content?.tag || 'p').toLowerCase();
      const isHeading = tag.startsWith('h') || px(resolvedStyles.fontWeight) >= 600 || String(resolvedStyles.fontWeight) === 'bold';
      const fontSize = px(resolvedStyles.fontSize) || (tag === 'h1' ? 32 : tag === 'h2' ? 26 : 16);
      const rawLineHeight = px(resolvedStyles.lineHeight);
      const lineHeight = rawLineHeight > 0 && rawLineHeight < 4 ? rawLineHeight : rawLineHeight >= 8 ? rawLineHeight / fontSize : isHeading ? 1.25 : 1.55;
      // Headings render wider glyphs & bold tracking; conservative 0.66 factor prevents overlapping wrapped text
      const glyphFactor = isHeading ? 0.66 : 0.58;
      const charsPerLine = Math.max(6, Math.floor(safeWidth / (fontSize * glyphFactor)));
      let totalLines = 0;
      for (const line of paragraphs) {
        const trimmed = line.trim();
        totalLines += Math.max(1, Math.ceil((trimmed.length || 1) / charsPerLine));
      }
      totalLines = Math.max(1, totalLines);
      const explicitMin = px(resolvedStyles.minHeight);
      const vPad = verticalPaddingPx(resolvedStyles);
      return Math.max(explicitMin, Math.ceil(totalLines * fontSize * lineHeight + vPad + 16));
    }
    case 'button':
      return Math.max(44, px(resolvedStyles.height), px(resolvedStyles.minHeight));
    case 'icon':
      return Math.max(36, px(resolvedStyles.height), px(resolvedStyles.minHeight));
    case 'form':
      return Math.max(420, px(resolvedStyles.height), px(resolvedStyles.minHeight));
    case 'image':
      return Math.max(180, px(resolvedStyles.height), px(resolvedStyles.minHeight) || 220);
    case 'video':
      return Math.max(200, px(resolvedStyles.height), px(resolvedStyles.minHeight) || 220);
    case 'divider':
      return Math.max(8, px(resolvedStyles.height) || 2);
    case 'pdf':
      return Math.max(100, px(resolvedStyles.height), px(resolvedStyles.minHeight));
    case 'gallery':
      return Math.max(200, px(resolvedStyles.height), px(resolvedStyles.minHeight));
    case 'social':
      return Math.max(44, px(resolvedStyles.height), px(resolvedStyles.minHeight));
    default:
      return Math.max(48, px(resolvedStyles.height), px(resolvedStyles.minHeight));
  }
}

export interface ResponsiveChildLayout {
  styles: CanvasStyles;
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Resolves per-element responsive styles inside a container on mobile/tablet so:
 * 1) Buttons never squash to narrow widths or stack letters vertically.
 * 2) Un-overridden desktop elements (e.g. Blank Canvas or side-by-side cards) reflow top-to-bottom.
 * 3) Any colliding/wrapped headings push lower elements down so text never overlaps.
 */
export function resolveResponsiveContainerLayout(
  children: CanvasElement[],
  device: DeviceId
): { byId: Record<string, ResponsiveChildLayout>; requiredHeight: number } {
  const byId: Record<string, ResponsiveChildLayout> = {};
  if (device === 'desktop' || !children.length) {
    return { byId, requiredHeight: 0 };
  }

  const targetWidth = DEVICE_WIDTHS[device] || DEVICE_WIDTHS.mobile;
  const gutter = device === 'mobile' ? 20 : 32;
  const maxFitW = Math.max(120, targetWidth - gutter * 2);
  const stackGap = device === 'mobile' ? 16 : 20;

  type DraftBox = {
    element: CanvasElement;
    styles: CanvasStyles;
    free: boolean;
    hasResponsiveTop: boolean;
    hasResponsiveLeft: boolean;
    desktopTop: number;
    desktopLeft: number;
    left: number;
    top: number;
    width: number;
    height: number;
  };

  const drafts: DraftBox[] = children.map((element) => {
    const resolved = resolveStyles(element.styles, element.responsiveStyles, device);
    const free = Boolean(element.properties?.placement === 'absolute' || element.styles?.position === 'absolute');
    const override = element.responsiveStyles?.[device];
    const hasResponsiveTop = override?.top !== undefined && override?.top !== null && override?.top !== '';
    const hasResponsiveLeft = override?.left !== undefined && override?.left !== null && override?.left !== '';
    const freePos = getFreePosition(element);
    const desktopTop = px(element.styles?.top) || freePos.y || 0;
    const desktopLeft = px(element.styles?.left) || freePos.x || gutter;

    const fallbackW = Math.round(DEVICE_WIDTHS.desktop * 0.375);
    let width = px(resolved.width) || (device === 'mobile' ? maxFitW : Math.min(maxFitW, freePos.width || fallbackW));
    width = Math.min(maxFitW, Math.max(element.type === 'icon' ? 32 : 80, width));

    let left = px(resolved.left);
    if (!Number.isFinite(left) || resolved.left === undefined) left = gutter;

    const styles: CanvasStyles = { ...resolved };

    if (element.type === 'button') {
      const label = String(element.content?.label || 'Button').trim();
      const fontSize = px(resolved.fontSize) || 15;
      const hPad = Math.max(48, horizontalPaddingPx(resolved));
      const minReadableW = Math.min(maxFitW, Math.max(128, Math.ceil(label.length * fontSize * 0.7 + hPad)));
      if (width < minReadableW) {
        width = minReadableW;
      }
      styles.width = `${Math.round(width)}px`;
      styles.whiteSpace = label.length * fontSize * 0.65 + hPad <= maxFitW ? 'nowrap' : 'normal';
      styles.wordBreak = 'normal';
      styles.overflowWrap = 'normal';
      styles.minHeight = styles.height || '44px';
    } else if (element.type === 'text') {
      const wrappedH = estimateResponsiveElementHeight(element, styles, width);
      styles.minHeight = `${wrappedH}px`;
      styles.height = 'auto';
      styles.width = `${Math.round(width)}px`;
      styles.wordBreak = 'normal';
    } else if (free) {
      styles.width = `${Math.round(width)}px`;
    }

    if (left + width > targetWidth - gutter) {
      left = Math.max(gutter, targetWidth - gutter - width);
    }
    if (left < gutter) left = gutter;
    if (free) {
      styles.left = `${Math.round(left)}px`;
    }

    const height = estimateResponsiveElementHeight(element, styles, width);

    return {
      element,
      styles,
      free,
      hasResponsiveTop,
      hasResponsiveLeft,
      desktopTop,
      desktopLeft,
      left: Math.round(left),
      top: Math.round(px(resolved.top) || desktopTop),
      width: Math.round(width),
      height: Math.round(height),
    };
  });

  // Sort free positioned elements in natural reading order.
  // When desktop has a 2-column split (stacked left column + right sidebar/media), keep left column items together before right column items.
  const freeDrafts = drafts.filter((d) => d.free && d.element.visibility?.[device] !== false);
  const unoverridden = freeDrafts.filter((d) => !d.hasResponsiveTop);
  const colSplitX = Math.round(DEVICE_WIDTHS.desktop * 0.4);
  const leftColItems = unoverridden.filter((d) => d.desktopLeft < colSplitX);
  const rightColItems = unoverridden.filter((d) => d.desktopLeft >= colSplitX);
  const isSplitColumns = leftColItems.length >= 2 && rightColItems.length >= 1;

  freeDrafts.sort((a, b) => {
    if (isSplitColumns && !a.hasResponsiveTop && !b.hasResponsiveTop) {
      const aRight = a.desktopLeft >= colSplitX ? 1 : 0;
      const bRight = b.desktopLeft >= colSplitX ? 1 : 0;
      if (aRight !== bRight) return aRight - bRight;
    }
    const topA = a.hasResponsiveTop ? a.top : a.desktopTop;
    const topB = b.hasResponsiveTop ? b.top : b.desktopTop;
    if (Math.abs(topA - topB) > 40) return topA - topB;
    const leftA = a.hasResponsiveLeft ? a.left : a.desktopLeft;
    const leftB = b.hasResponsiveLeft ? b.left : b.desktopLeft;
    return leftA - leftB;
  });

  const placed: Array<{ left: number; right: number; top: number; bottom: number }> = [];
  let flowCursorY = device === 'mobile' ? 28 : 32;

  for (const item of freeDrafts) {
    if (!item.hasResponsiveTop) {
      // Un-overridden element (e.g. Blank Canvas or desktop-only layout): reflow sequentially inside viewport
      const sameRowPrev = placed.find(
        (prev) =>
          Math.abs(item.desktopTop - (prev.top - 0)) < 24 &&
          prev.right + 12 + item.width <= targetWidth - gutter
      );
      if (sameRowPrev && !item.hasResponsiveLeft && item.element.type === 'button') {
        item.left = sameRowPrev.right + 12;
        item.top = sameRowPrev.top;
      } else {
        // Keep side-by-side mobile stat/grid cards if BOTH items explicitly sit on same desktop row AND fit in maxFitW without overlapping
        const lastSameRow = freeDrafts.find(
          (other) =>
            other !== item &&
            other.top === item.top &&
            placed.some((p) => p.top === other.top && p.left === other.left)
        );
        if (lastSameRow && item.hasResponsiveLeft && item.left >= lastSameRow.left + lastSameRow.width + 8 && item.left + item.width <= targetWidth - gutter) {
          item.top = lastSameRow.top;
        } else {
          if (!item.hasResponsiveLeft || item.left + item.width > targetWidth - gutter) {
            item.left = gutter;
          }
          // Check if any already-placed sibling overlaps this horizontal column at item.top
          const minAllowedTop = placed.reduce((acc, prev) => {
            const hOverlap = Math.min(prev.right, item.left + item.width) - Math.max(prev.left, item.left) > 4;
            return hOverlap ? Math.max(acc, prev.bottom + stackGap) : acc;
          }, flowCursorY);
          item.top = Math.max(minAllowedTop, item.top > flowCursorY && placed.length === 0 ? item.top : minAllowedTop);
        }
      }
      item.styles.left = `${Math.round(item.left)}px`;
      item.styles.top = `${Math.round(item.top)}px`;
    } else {
      // Explicit mobile/tablet coordinates exist: preserve layout unless a sibling above expanded & now collides vertically
      let adjustedTop = item.top;
      for (const prev of placed) {
        const horizOverlap = Math.min(prev.right, item.left + item.width) - Math.max(prev.left, item.left) > 4;
        if (horizOverlap && adjustedTop < prev.bottom + 12) {
          adjustedTop = prev.bottom + 12;
        }
      }
      item.top = adjustedTop;
      item.styles.top = `${Math.round(item.top)}px`;
    }

    const bottom = item.top + item.height;
    placed.push({ left: item.left, right: item.left + item.width, top: item.top, bottom });
    flowCursorY = Math.max(flowCursorY, bottom + stackGap);
  }

  let requiredHeight = 0;
  for (const item of drafts) {
    if (item.free && item.element.visibility?.[device] !== false) {
      requiredHeight = Math.max(requiredHeight, item.top + item.height + 32);
    }
    byId[item.element.id] = {
      styles: item.styles,
      top: item.top,
      left: item.left,
      width: item.width,
      height: item.height,
    };
  }

  return { byId, requiredHeight: Math.round(requiredHeight) };
}

export function flattenImplicitContainerBoxes(sections: CanvasSection[]): CanvasSection[] {
  let changed = false;
  const next = sections.map((section) => {
    const containers = section.children || [];
    if (containers.length !== 1) return section;
    const box = containers[0];
    if (isLayoutSurface(box) || !isFreePositioned(box) || box.properties?.columnRole) return section;
    const kids = box.children || [];
    if (!kids.length) return section;
    const origin = getFreePosition(box);
    changed = true;
    return {
      ...section,
      children: [
        asLayoutSurface(
          box,
          kids.map((element) => {
            if (!isFreePositioned(element)) return element;
            const pos = getFreePosition(element);
            const x = pos.x + origin.x;
            const y = pos.y + origin.y;
            return {
              ...element,
              styles: {
                ...element.styles,
                position: 'absolute' as const,
                left: `${Math.round(x)}px`,
                top: `${Math.round(y)}px`,
              },
              properties: {
                ...element.properties,
                placement: 'absolute',
                freePosition: { ...pos, x, y },
              },
            };
          })
        ),
      ],
    };
  });
  return changed ? next : sections;
}
