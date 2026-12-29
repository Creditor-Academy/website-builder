import { v4 as uuidv4 } from 'uuid';
import { normalizePageSections } from './adapter';
import { createCanvasSection, createCanvasSectionWithCatalog, createContainer, createElementByCatalog } from './defaults';
import { applyTypographyToSections, contrastTextColor, isLightHex } from './designSystem';
import {
  defaultFreeSize,
  estimatedElementHeight,
  growSurfacesToFit,
  isLayoutSurface,
  nextFreeOrigin,
  resolveNonOverlappingOrigin,
  withFreeContainerPlacement,
  withFreePlacement,
} from './freeMove';
import { explodePrebuiltSection, needsPrebuiltExplode } from './prebuiltToCanvas';
import type { PaletteDragData } from './dnd';
import {
  cloneContainer,
  cloneElement,
  cloneNode,
  cloneSection,
  findNode,
  getFreePosition,
  insertContainer,
  insertElement,
  insertSection,
  insertSectionReplacingEmpty,
  isEmptyCanvasSection,
  isFreePositioned,
  moveNode,
  removeNode,
  updateNodeById,
  validateMove,
} from './tree';
import { patchResponsiveStyles } from './styles';
import { DEVICE_WIDTHS, type CanvasContainer, type CanvasElement, type CanvasSection, type DeviceId, type DropTarget, type ElementType, type FreePosition, type NodeKind } from './types';

export interface CanvasClipboard {
  kind: 'section' | 'container' | 'element';
  node: CanvasSection | CanvasContainer | CanvasElement;
  items?: Array<{ kind: 'section' | 'container' | 'element'; node: CanvasSection | CanvasContainer | CanvasElement }>;
}

export type LayerShift = 'forward' | 'backward' | 'front' | 'back';

export function normalizeActiveSections(page: { id: string; sections?: unknown[] } | null): CanvasSection[] {
  if (!page) return [];
  return normalizePageSections(page.sections, page.id);
}

function dropIndex(target: DropTarget): number {
  if (target.edge === 'after') return target.index + 1;
  return target.index;
}

function applyPageThemeToElement(
  element: CanvasElement,
  globalStyles?: Record<string, unknown>
): CanvasElement {
  if (!globalStyles) return element;
  const headingFont = globalStyles.headingFont ? String(globalStyles.headingFont) : undefined;
  const bodyFont = globalStyles.bodyFont
    ? String(globalStyles.bodyFont)
    : globalStyles.fontFamily
      ? String(globalStyles.fontFamily)
      : undefined;
  const tag = String(element.content?.tag || '').toLowerCase();
  const isHeading = tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4' || element.name === 'Heading';

  const nextStyles = { ...element.styles };
  if (element.type === 'text') {
    const font = isHeading ? headingFont || bodyFont : bodyFont;
    if (font) nextStyles.fontFamily = font;
    if (globalStyles.textColor) nextStyles.color = String(globalStyles.textColor);
  } else if (element.type === 'button') {
    if (bodyFont) nextStyles.fontFamily = bodyFont;
    if (globalStyles.primaryColor) {
      const primary = String(globalStyles.primaryColor);
      nextStyles.backgroundColor = primary;
      nextStyles.color = contrastTextColor(primary);
    }
  } else if (element.type === 'form' || element.type === 'pdf') {
    if (bodyFont) nextStyles.fontFamily = bodyFont;
    if (globalStyles.surfaceColor) nextStyles.backgroundColor = String(globalStyles.surfaceColor);
    if (globalStyles.borderColor) nextStyles.borderColor = String(globalStyles.borderColor);
    if (globalStyles.textColor && !isLightHex(String(globalStyles.backgroundColor || '#ffffff'))) {
      nextStyles.color = String(globalStyles.textColor);
    }
  } else if (element.type === 'icon' && globalStyles.primaryColor) {
    nextStyles.color = String(globalStyles.primaryColor);
  }

  return { ...element, styles: nextStyles };
}

function fitPlacementInContainer(
  container: CanvasContainer,
  element: CanvasElement,
  at?: { x: number; y: number }
): CanvasElement {
  const isSurface = isLayoutSurface(container) || String(container.styles?.width || '') === '100%';
  const rawWidth = parseFloat(String(container.styles?.width || ''));
  const containerWidth = isSurface || !Number.isFinite(rawWidth) || rawWidth <= 0 ? DEVICE_WIDTHS.desktop : rawWidth;
  const siblings = container.children || [];
  const defaultSize = defaultFreeSize(element);
  const elHeight = estimatedElementHeight({ ...element, styles: { ...element.styles, ...(defaultSize.height ? { height: defaultSize.height } : {}) } });
  const pad = isSurface ? 24 : Math.min(32, Math.max(16, parseFloat(String(container.styles?.padding || '')) || 24));
  const baseOrigin = isSurface ? { x: 64, y: 64 } : { x: pad, y: pad };
  const defaultOrigin = nextFreeOrigin(siblings, baseOrigin);

  const placedWidth = parseFloat(String(element.styles.width && element.styles.width !== '100%' ? element.styles.width : defaultSize.width || ''));
  const maxAllowedW = Math.max(120, Math.round(containerWidth - pad * 2));
  const clampedWidth = Number.isFinite(placedWidth) ? Math.min(placedWidth, maxAllowedW) : maxAllowedW;
  const rawOrigin = at
    ? {
        x: Math.max(pad, Math.min(Math.round(at.x), Math.max(pad, containerWidth - pad - clampedWidth))),
        y: Math.max(pad, Math.round(at.y)),
      }
    : defaultOrigin;

  const origin = resolveNonOverlappingOrigin({ x: rawOrigin.x, y: rawOrigin.y, width: clampedWidth, height: elHeight }, siblings);
  const placed = withFreePlacement(element, origin);
  const freePos = (placed.properties?.freePosition || {}) as FreePosition;
  return {
    ...placed,
    styles: {
      ...placed.styles,
      width: `${clampedWidth}px`,
      maxWidth: '100%',
    },
    properties: {
      ...placed.properties,
      freePosition: {
        ...freePos,
        x: origin.x,
        y: origin.y,
        width: clampedWidth,
      },
    },
  };
}

/**
 * WS-006: when the first element lands in an empty canvas section (for example a
 * new Heading on a blank page or in a fresh "Section"), mark that section as a
 * placeholder so growSurfacesToFit sizes it to its content instead of keeping
 * the 800 px empty surface (840 px once padded).
 */
export function insertElementFitting(
  sections: CanvasSection[],
  containerId: string,
  element: CanvasElement,
  index?: number
): CanvasSection[] {
  const host = sections.find((section) => (section.children || []).some((container) => container.id === containerId));
  const prepared =
    host && isEmptyCanvasSection(host)
      ? sections.map((section) =>
          section.id === host.id
            ? { ...section, properties: { ...(section.properties || {}), placeholder: true } }
            : section
        )
      : sections;
  return insertElement(prepared, containerId, element, index);
}

export function addElementToPage(
  page: { id: string; sections?: unknown[]; globalStyles?: Record<string, unknown> },
  selectedId: string | null,
  type: ElementType,
  catalogId?: string
): { sections: CanvasSection[]; selectId: string; selectKind: NodeKind } {
  const sections = normalizeActiveSections(page);
  const found = findNode(sections, selectedId);
  const make = (container: CanvasContainer, order: number, at?: { x: number; y: number }) =>
    fitPlacementInContainer(
      container,
      applyPageThemeToElement(createElementByCatalog(catalogId || type, container.id, order), page.globalStyles),
      at
    );

  if (found?.kind === 'container') {
    const container = found.node as CanvasContainer;
    const element = make(container, container.children?.length || 0);
    return { sections: growSurfacesToFit(insertElementFitting(sections, container.id, element)), selectId: element.id, selectKind: 'element' };
  }

  if (found?.kind === 'element' && found.container) {
    const index = (found.container.children || []).findIndex((element) => element.id === found.node.id) + 1;
    const element = make(found.container, index);
    return { sections: growSurfacesToFit(insertElementFitting(sections, found.container.id, element, index)), selectId: element.id, selectKind: 'element' };
  }

  if (found?.kind === 'section' && found.section?.kind === 'canvas' && found.section.children?.[0]) {
    const container = found.section.children[0];
    const element = make(container, container.children.length);
    return { sections: growSurfacesToFit(insertElementFitting(sections, container.id, element)), selectId: element.id, selectKind: 'element' };
  }

  if (!found) {
    const emptyContainer = sections.find(isEmptyCanvasSection)?.children?.[0];
    if (emptyContainer) {
      const element = make(emptyContainer, emptyContainer.children?.length || 0);
      return { sections: growSurfacesToFit(insertElementFitting(sections, emptyContainer.id, element)), selectId: element.id, selectKind: 'element' };
    }
  }

  const index = found?.kind === 'section' ? sections.findIndex((section) => section.id === found.node.id) + 1 : sections.length;
  const rawSection = createCanvasSectionWithCatalog(page.id, catalogId || type, index);
  const section: CanvasSection = {
    ...rawSection,
    children: rawSection.children.map((c) => ({
      ...c,
      children: c.children.map((el) => applyPageThemeToElement(el, page.globalStyles)),
    })),
  };
  const elementId = section.children[0]?.children[0]?.id;
  return { sections: growSurfacesToFit(insertSectionReplacingEmpty(sections, section, index)), selectId: elementId || section.id, selectKind: elementId ? 'element' : 'section' };
}

export function addContainerToPage(
  page: { id: string; sections?: unknown[] },
  selectedId: string | null
): { sections: CanvasSection[]; selectId: string; selectKind: NodeKind } {
  const sections = normalizeActiveSections(page);
  const found = findNode(sections, selectedId);

  if (found?.kind === 'section' && (found.section?.kind === 'canvas' || found.section?.children?.length)) {
    const container = withFreeContainerPlacement(
      createContainer(found.section.id, found.section.children.length),
      nextFreeOrigin(found.section.children || [])
    );
    return { sections: growSurfacesToFit(insertContainer(sections, found.section.id, container)), selectId: container.id, selectKind: 'container' };
  }

  if (found?.kind === 'container' && found.section) {
    const index = (found.section.children || []).findIndex((container) => container.id === found.node.id) + 1;
    const container = withFreeContainerPlacement(
      createContainer(found.section.id, index),
      nextFreeOrigin(found.section.children || [])
    );
    return { sections: growSurfacesToFit(insertContainer(sections, found.section.id, container, index)), selectId: container.id, selectKind: 'container' };
  }

  if (found?.kind === 'element' && found.section) {
    const container = withFreeContainerPlacement(
      createContainer(found.section.id, found.section.children.length),
      nextFreeOrigin(found.section.children || [])
    );
    return { sections: growSurfacesToFit(insertContainer(sections, found.section.id, container)), selectId: container.id, selectKind: 'container' };
  }

  if (!found) {
    const empty = sections.find(isEmptyCanvasSection);
    if (empty) {
      const container = withFreeContainerPlacement(
        createContainer(empty.id, empty.children.length),
        nextFreeOrigin(empty.children || [])
      );
      return { sections: growSurfacesToFit(insertContainer(sections, empty.id, container)), selectId: container.id, selectKind: 'container' };
    }
  }

  const index = found?.kind === 'section' ? sections.findIndex((section) => section.id === found.node.id) + 1 : sections.length;
  const section = createCanvasSection(page.id, index);
  const boxed = withFreeContainerPlacement(createContainer(section.id, section.children.length), nextFreeOrigin(section.children || []));
  return {
    sections: growSurfacesToFit(insertSectionReplacingEmpty(sections, { ...section, children: [...(section.children || []), boxed] }, index)),
    selectId: boxed.id,
    selectKind: 'container',
  };
}

export function addSectionToPage(
  page: { id: string; sections?: unknown[]; globalStyles?: Record<string, unknown> },
  selectedId: string | null,
  sectionInput?: Record<string, unknown>,
  insertAt?: number
): { sections: CanvasSection[]; selectId: string; selectKind: NodeKind } {
  const sections = normalizeActiveSections(page);
  const found = findNode(sections, selectedId);
  const index =
    insertAt != null
      ? insertAt
      : found?.kind === 'section'
        ? sections.findIndex((section) => section.id === found.node.id) + 1
        : sections.length;
  let section = sectionInput
    ? needsPrebuiltExplode({
        kind: sectionInput.kind as CanvasSection['kind'],
        children: sectionInput.children as unknown[],
      })
      ? explodePrebuiltSection(sectionInput, page.id, index)
      : ({
          ...sectionInput,
          id: (sectionInput.id as string) || uuidv4(),
          kind: (sectionInput.kind as CanvasSection['kind']) || 'canvas',
          parentId: page.id,
          order: index,
          children: (sectionInput.children as CanvasSection['children']) || [],
          visibility: (sectionInput.visibility as CanvasSection['visibility']) || { desktop: true, tablet: true, mobile: true },
          responsiveStyles: sectionInput.responsiveStyles || {},
          properties: sectionInput.properties || {},
        } as CanvasSection)
    : createCanvasSection(page.id, index);
  if (page.globalStyles?.headingFont || page.globalStyles?.bodyFont) {
    [section] = applyTypographyToSections([section], {
      headingFont: page.globalStyles.headingFont ? String(page.globalStyles.headingFont) : undefined,
      bodyFont: page.globalStyles.bodyFont ? String(page.globalStyles.bodyFont) : undefined,
    });
  }
  const firstElement = section.children?.[0]?.children?.[0]?.id;
  return { sections: growSurfacesToFit(insertSectionReplacingEmpty(sections, section, index)), selectId: firstElement || section.id, selectKind: firstElement ? 'element' : 'section' };
}

export function addItemAtDropTarget(
  page: { id: string; sections?: unknown[]; globalStyles?: Record<string, unknown> },
  item: PaletteDragData,
  target: DropTarget | null,
  at?: { x: number; y: number }
): { sections: CanvasSection[]; selectId: string; selectKind: NodeKind } {
  if (item.itemKind === 'element' && item.elementType && !target) {
    return addElementToPage(page, null, item.elementType, item.catalogId);
  }
  if (item.itemKind === 'container' && !target) {
    return addContainerToPage(page, null);
  }
  if (item.itemKind === 'prebuilt' && !target) {
    return addSectionToPage(page, null);
  }

  if (!target) {
    if (item.elementType) return addElementToPage(page, null, item.elementType, item.catalogId);
    if (item.itemKind === 'container') return addContainerToPage(page, null);
    return addSectionToPage(page, null);
  }

  const sections = normalizeActiveSections(page);
  const index = dropIndex(target);

  if (item.itemKind === 'element' && item.elementType) {
    const catalogId = item.catalogId || item.elementType;
    const makeThemed = (parentId: string, order: number) =>
      applyPageThemeToElement(createElementByCatalog(catalogId, parentId, order), page.globalStyles);
    if (target.parentKind === 'container') {
      const parent = findNode(sections, target.parentId);
      const container = parent?.kind === 'container' ? (parent.node as CanvasContainer) : null;
      const element = container
        ? fitPlacementInContainer(container, makeThemed(target.parentId, index), at)
        : withFreePlacement(makeThemed(target.parentId, index), at || nextFreeOrigin([]));
      return { sections: growSurfacesToFit(insertElementFitting(sections, target.parentId, element, index)), selectId: element.id, selectKind: 'element' };
    }
    if (target.parentKind === 'section') {
      const found = findNode(sections, target.parentId);
      if (found?.section?.kind === 'prebuilt' && !(found.section.children || []).length) {
        const indexAfter = sections.findIndex((entry) => entry.id === target.parentId) + 1;
        const rawSection = createCanvasSectionWithCatalog(page.id, catalogId, indexAfter);
        const section: CanvasSection = {
          ...rawSection,
          children: rawSection.children.map((c) => ({
            ...c,
            children: c.children.map((el) => applyPageThemeToElement(el, page.globalStyles)),
          })),
        };
        const elementId = section.children[0]?.children[0]?.id;
        return { sections: growSurfacesToFit(insertSectionReplacingEmpty(sections, section, indexAfter)), selectId: elementId || section.id, selectKind: elementId ? 'element' : 'section' };
      }
      const existing = found?.section?.children?.[0];
      if (existing) {
        const element = fitPlacementInContainer(
          existing,
          makeThemed(existing.id, existing.children.length),
          at
        );
        return { sections: growSurfacesToFit(insertElementFitting(sections, existing.id, element)), selectId: element.id, selectKind: 'element' };
      }
      const container = createContainer(target.parentId, found?.section?.children?.length || 0);
      const element = withFreePlacement(makeThemed(container.id, 0), at || nextFreeOrigin([]));
      container.children = [element];
      return { sections: growSurfacesToFit(insertContainer(sections, target.parentId, container, index)), selectId: element.id, selectKind: 'element' };
    }
    if (target.parentKind === 'page') {
      const rawSection = createCanvasSectionWithCatalog(page.id, catalogId, index);
      const section: CanvasSection = {
        ...rawSection,
        children: rawSection.children.map((c) => ({
          ...c,
          children: c.children.map((el) => applyPageThemeToElement(el, page.globalStyles)),
        })),
      };
      const elementId = section.children[0]?.children[0]?.id;
      return { sections: growSurfacesToFit(insertSectionReplacingEmpty(sections, section, index)), selectId: elementId || section.id, selectKind: elementId ? 'element' : 'section' };
    }
    return addElementToPage(page, null, item.elementType, catalogId);
  }

  if (item.itemKind === 'container') {
    if (target.parentKind === 'section') {
      const found = findNode(sections, target.parentId);
      if (found?.section?.kind === 'prebuilt' && !(found.section.children || []).length) {
        const section = createCanvasSection(page.id, sections.findIndex((entry) => entry.id === target.parentId) + 1);
        return { sections: insertSectionReplacingEmpty(sections, section, sections.findIndex((entry) => entry.id === target.parentId) + 1), selectId: section.children[0].id, selectKind: 'container' };
      }
      const container = createContainer(target.parentId, index);
      return { sections: insertContainer(sections, target.parentId, container, index), selectId: container.id, selectKind: 'container' };
    }
    if (target.parentKind === 'page') {
      const section = createCanvasSection(page.id, index);
      return { sections: insertSectionReplacingEmpty(sections, section, index), selectId: section.children[0].id, selectKind: 'container' };
    }
    return addContainerToPage(page, null);
  }

  return addSectionToPage(page, null, undefined, target.parentKind === 'page' ? index : undefined);
}

export function addPrebuiltAtDropTarget(
  page: { id: string; sections?: unknown[] },
  sectionInput: Record<string, unknown>,
  target: DropTarget | null
): { sections: CanvasSection[]; selectId: string; selectKind: NodeKind } {
  const index = target?.parentKind === 'page' ? dropIndex(target) : undefined;
  return addSectionToPage(page, null, sectionInput, index);
}

export function applyNodePatch(page: { id: string; sections?: unknown[] }, id: string, patch: Record<string, unknown>): CanvasSection[] {
  return growSurfacesToFit(updateNodeById(normalizeActiveSections(page), id, patch));
}

export function applyStylePatch(
  page: { id: string; sections?: unknown[] },
  id: string,
  device: DeviceId,
  stylePatch: Record<string, unknown>
): CanvasSection[] {
  const sections = normalizeActiveSections(page);
  const found = findNode(sections, id);
  if (!found) return sections;
  const next = patchResponsiveStyles(found.node.styles || {}, found.node.responsiveStyles || {}, device, stylePatch);
  return updateNodeById(sections, id, next);
}

export function applyDelete(page: { id: string; sections?: unknown[] }, id: string): CanvasSection[] | null {
  const sections = normalizeActiveSections(page);
  const found = findNode(sections, id);
  if (!found || found.node.locked) return null;
  return removeNode(sections, id);
}

export function applyDeleteMany(page: { id: string; sections?: unknown[] }, ids: string[]): CanvasSection[] {
  let sections = normalizeActiveSections(page);
  for (const id of [...new Set(ids)]) {
    const found = findNode(sections, id);
    if (!found || found.node.locked) continue;
    sections = removeNode(sections, id);
  }
  return sections;
}

export const DUPLICATE_OFFSET = { x: 24, y: 48 };

function offsetDuplicatedNode(sections: CanvasSection[], id: string): CanvasSection[] {
  const found = findNode(sections, id);
  if (!found || !isFreePositioned(found.node)) return sections;
  const pos = getFreePosition(found.node);
  const siblings =
    found.kind === 'element' && found.container
      ? (found.container.children || []).filter((child) => child.id !== id)
      : found.kind === 'container' && found.section
        ? (found.section.children || []).filter((child) => child.id !== id)
        : [];
  const width = pos.width || parseFloat(String(found.node.styles?.width || '')) || 320;
  const height = estimatedElementHeight(found.node as CanvasElement);
  const origin = siblings.length
    ? resolveNonOverlappingOrigin({ x: pos.x + DUPLICATE_OFFSET.x, y: pos.y + DUPLICATE_OFFSET.y, width, height }, siblings)
    : { x: pos.x + DUPLICATE_OFFSET.x, y: pos.y + DUPLICATE_OFFSET.y };
  return growSurfacesToFit(
    updateNodeById(sections, id, {
      styles: {
        ...found.node.styles,
        position: 'absolute',
        left: `${Math.round(origin.x)}px`,
        top: `${Math.round(origin.y)}px`,
      },
      properties: {
        ...found.node.properties,
        placement: 'absolute',
        freePosition: { ...pos, x: origin.x, y: origin.y },
      },
    })
  );
}

export function applyDuplicate(
  page: { id: string; sections?: unknown[] },
  id: string,
  _device: DeviceId = 'desktop'
): { sections: CanvasSection[]; newId: string } | null {
  const result = cloneNode(normalizeActiveSections(page), id, page.id);
  if (!result) return null;
  return { sections: offsetDuplicatedNode(result.sections, result.newId), newId: result.newId };
}

export function applyDuplicateMany(
  page: { id: string; sections?: unknown[] },
  ids: string[],
  _device: DeviceId = 'desktop'
): { sections: CanvasSection[]; newIds: string[] } {
  let sections = normalizeActiveSections(page);
  const newIds: string[] = [];
  for (const id of ids) {
    const result = cloneNode(sections, id, page.id);
    if (!result) continue;
    sections = offsetDuplicatedNode(result.sections, result.newId);
    newIds.push(result.newId);
  }
  return { sections, newIds };
}

export function applyMove(
  page: { id: string; sections?: unknown[] },
  nodeId: string,
  target: DropTarget
): CanvasSection[] | null {
  const sections = normalizeActiveSections(page);
  const mapped = {
    parentId: target.parentId,
    parentKind: target.parentKind,
    index: target.edge === 'after' ? target.index + 1 : target.index,
  };
  if (!validateMove(sections, nodeId, mapped)) return null;
  const next = moveNode(sections, nodeId, mapped);
  return next === sections ? null : next;
}

export function copyNodeToClipboard(
  page: { id: string; sections?: unknown[] },
  id: string
): CanvasClipboard | null {
  const found = findNode(normalizeActiveSections(page), id);
  if (!found || found.kind === 'navbar' || found.kind === 'footer' || found.isFloating) return null;
  if (found.kind === 'section') return { kind: 'section', node: found.node as CanvasSection };
  if (found.kind === 'container') return { kind: 'container', node: found.node as CanvasContainer };
  return { kind: 'element', node: found.node as CanvasElement };
}

export function copyNodesToClipboard(
  page: { id: string; sections?: unknown[] },
  ids: string[]
): CanvasClipboard | null {
  const items = ids
    .map((id) => copyNodeToClipboard(page, id))
    .filter((item): item is CanvasClipboard => Boolean(item))
    .map(({ kind, node }) => ({ kind, node }));
  if (!items.length) return null;
  if (items.length === 1) return items[0];
  return { ...items[0], items };
}

function pasteClipboardItem(
  page: { id: string; sections?: unknown[] },
  clipboard: { kind: CanvasClipboard['kind']; node: CanvasClipboard['node'] },
  selectedId: string | null
): { sections: CanvasSection[]; selectId: string; selectKind: NodeKind } | null {
  const sections = normalizeActiveSections(page);
  const found = findNode(sections, selectedId);

  if (clipboard.kind === 'section') {
    const index = found?.kind === 'section' ? sections.findIndex((section) => section.id === found.node.id) + 1 : sections.length;
    const cloned = cloneSection(clipboard.node as CanvasSection, page.id, index);
    return { sections: insertSection(sections, cloned, index), selectId: cloned.id, selectKind: 'section' };
  }

  if (clipboard.kind === 'container') {
    if (found?.kind === 'container' && found.section) {
      const index = (found.section.children || []).findIndex((container) => container.id === found.node.id) + 1;
      const cloned = cloneContainer(clipboard.node as CanvasContainer, found.section.id, index);
      return { sections: insertContainer(sections, found.section.id, cloned, index), selectId: cloned.id, selectKind: 'container' };
    }
    if (found?.kind === 'section' && found.section) {
      const cloned = cloneContainer(clipboard.node as CanvasContainer, found.section.id, found.section.children.length);
      return { sections: insertContainer(sections, found.section.id, cloned), selectId: cloned.id, selectKind: 'container' };
    }
    if (found?.kind === 'element' && found.section) {
      const cloned = cloneContainer(clipboard.node as CanvasContainer, found.section.id, found.section.children.length);
      return { sections: insertContainer(sections, found.section.id, cloned), selectId: cloned.id, selectKind: 'container' };
    }
    if (sections[0]) {
      const cloned = cloneContainer(clipboard.node as CanvasContainer, sections[0].id, sections[0].children?.length || 0);
      return { sections: insertContainer(sections, sections[0].id, cloned), selectId: cloned.id, selectKind: 'container' };
    }
    const section = createCanvasSection(page.id, 0);
    const cloned = cloneContainer(clipboard.node as CanvasContainer, section.id, 0);
    return { sections: insertSection(sections, { ...section, children: [cloned] }, 0), selectId: cloned.id, selectKind: 'container' };
  }

  const type = (clipboard.node as CanvasElement).type;
  if (found?.kind === 'container') {
    const cloned = cloneElement(clipboard.node as CanvasElement, found.node.id, (found.node as CanvasContainer).children?.length || 0);
    return { sections: insertElement(sections, found.node.id, cloned), selectId: cloned.id, selectKind: 'element' };
  }
  if (found?.kind === 'element' && found.container) {
    const index = (found.container.children || []).findIndex((element) => element.id === found.node.id) + 1;
    const cloned = cloneElement(clipboard.node as CanvasElement, found.container.id, index);
    return { sections: insertElement(sections, found.container.id, cloned, index), selectId: cloned.id, selectKind: 'element' };
  }
  if (found?.kind === 'section' && found.section?.children?.[0]) {
    const container = found.section.children[0];
    const cloned = cloneElement(clipboard.node as CanvasElement, container.id, container.children.length);
    return { sections: insertElement(sections, container.id, cloned), selectId: cloned.id, selectKind: 'element' };
  }
  if (type) {
    return addElementToPage(page, selectedId, type);
  }
  return null;
}

export function pasteClipboard(
  page: { id: string; sections?: unknown[] },
  clipboard: CanvasClipboard,
  selectedId: string | null,
  device: DeviceId = 'desktop'
): { sections: CanvasSection[]; selectId: string; selectKind: NodeKind; selectIds?: string[] } | null {
  const items = clipboard.items?.length ? clipboard.items : [{ kind: clipboard.kind, node: clipboard.node }];
  let sections = normalizeActiveSections(page);
  let selected = selectedId;
  const newIds: string[] = [];
  let lastKind: NodeKind = items[0]?.kind || 'element';

  for (const item of items) {
    const result = pasteClipboardItem({ ...page, sections }, item, selected);
    if (!result) continue;
    sections = result.sections;
    selected = result.selectId;
    lastKind = result.selectKind;
    const loc = findNode(sections, result.selectId);
    if (loc && isFreePositioned(loc.node)) {
      const pos = getFreePosition(loc.node);
      const siblings =
        loc.kind === 'element' && loc.container
          ? (loc.container.children || []).filter((child) => child.id !== result.selectId)
          : loc.kind === 'container' && loc.section
            ? (loc.section.children || []).filter((child) => child.id !== result.selectId)
            : [];
      const w = pos.width || parseFloat(String(loc.node.styles?.width || '')) || 320;
      const h = estimatedElementHeight(loc.node as CanvasElement);
      const isSurface = loc.container ? isLayoutSurface(loc.container) || String(loc.container.styles?.width || '') === '100%' : true;
      const rawW = loc.container ? parseFloat(String(loc.container.styles?.width || '')) : NaN;
      const containerW = isSurface || !Number.isFinite(rawW) || rawW <= 0 ? DEVICE_WIDTHS.desktop : rawW;
      const clampedX = Math.max(0, Math.min(pos.x, Math.max(0, containerW - w)));
      const origin = siblings.length
        ? resolveNonOverlappingOrigin({ x: clampedX, y: pos.y + h + 20, width: w, height: h }, siblings)
        : { x: Math.max(0, Math.min(pos.x + 24, Math.max(0, containerW - w))), y: pos.y + 24 };
      sections = applyFreePosition({ ...page, sections }, result.selectId, device, {
        ...pos,
        x: origin.x,
        y: origin.y,
      });
    }
    newIds.push(result.selectId);
  }

  if (!newIds.length) return null;
  sections = growSurfacesToFit(sections);
  return {
    sections,
    selectId: newIds[newIds.length - 1],
    selectKind: lastKind,
    selectIds: newIds.length > 1 ? newIds : undefined,
  };
}

export function applyLayerShift(
  page: { id: string; sections?: unknown[] },
  id: string,
  action: LayerShift,
  device: DeviceId
): CanvasSection[] | null {
  const sections = normalizeActiveSections(page);
  const found = findNode(sections, id);
  if (!found || found.node.locked) return null;

  const siblings =
    found.kind === 'element' && found.container
      ? [...(found.container.children || [])]
      : found.kind === 'container' && found.section
        ? [...(found.section.children || [])]
        : found.kind === 'section'
          ? [...sections]
          : [];
  if (siblings.length < 2) return null;

  const ranked = siblings
    .map((node, index) => ({
      id: node.id,
      z: Number(node.styles?.zIndex) || index + 1,
      index,
    }))
    .sort((a, b) => a.z - b.z || a.index - b.index);

  const currentIndex = ranked.findIndex((item) => item.id === id);
  if (currentIndex < 0) return null;

  const next = [...ranked];
  const [current] = next.splice(currentIndex, 1);
  if (action === 'backward') next.splice(Math.max(0, currentIndex - 1), 0, current);
  else if (action === 'forward') next.splice(Math.min(next.length, currentIndex + 1), 0, current);
  else if (action === 'back') next.unshift(current);
  else next.push(current);

  let result = sections;
  next.forEach((item, index) => {
    result = applyStylePatch({ ...page, sections: result }, item.id, device, { zIndex: index + 1 });
  });
  return result;
}

export function applyResize(
  page: { id: string; sections?: unknown[] },
  id: string,
  device: DeviceId,
  patch: Partial<{ width: string; height: string; minHeight: string; minWidth: string; maxWidth: string }> | Record<string, unknown>
): CanvasSection[] {
  return applyStylePatch(page, id, device, patch);
}

export function applyFreePosition(
  page: { id: string; sections?: unknown[] },
  id: string,
  device: DeviceId,
  position: FreePosition
): CanvasSection[] {
  const sections = normalizeActiveSections(page);
  const found = findNode(sections, id);
  if (!found) return sections;

  const current = getFreePosition(found.node);
  const next = { ...current, ...position };
  const stylePatch: Record<string, unknown> = {
    position: 'absolute',
    left: `${Math.round(next.x)}px`,
    top: `${Math.round(next.y)}px`,
  };
  if (next.width != null) stylePatch.width = `${Math.max(8, Math.round(next.width))}px`;
  if (next.height != null) stylePatch.height = `${Math.max(8, Math.round(next.height))}px`;
  if (next.rotation != null) stylePatch.transform = `rotate(${next.rotation}deg)`;
  if (next.zIndex != null) stylePatch.zIndex = next.zIndex;

  const nextStyles = patchResponsiveStyles(found.node.styles || {}, found.node.responsiveStyles || {}, device, stylePatch);
  return growSurfacesToFit(updateNodeById(sections, id, {
    ...nextStyles,
    properties: {
      ...found.node.properties,
      placement: 'absolute',
      freePosition: next,
    },
  }));
}

export function applyManyFreePositions(
  page: { id: string; sections?: unknown[] },
  device: DeviceId,
  items: Array<{ id: string; position: FreePosition }>
): CanvasSection[] {
  let nextPage = { ...page, sections: normalizeActiveSections(page) };
  for (const item of items) {
    nextPage = { ...nextPage, sections: applyFreePosition(nextPage, item.id, device, item.position) };
  }
  return nextPage.sections || [];
}

export function applyPlacement(
  page: { id: string; sections?: unknown[] },
  id: string,
  placement: 'flow' | 'absolute'
): CanvasSection[] {
  const sections = normalizeActiveSections(page);
  const found = findNode(sections, id);
  if (!found) return sections;
  if (placement === 'flow') {
    const { left: _left, top: _top, ...styles } = found.node.styles || {};
    return updateNodeById(sections, id, {
      styles: { ...styles, position: 'relative', left: undefined, top: undefined, transform: undefined },
      properties: { ...found.node.properties, placement: 'flow', freePosition: undefined },
    });
  }
  return updateNodeById(sections, id, {
    styles: { ...found.node.styles, position: 'absolute', left: found.node.styles?.left || '0px', top: found.node.styles?.top || '0px' },
    properties: {
      ...found.node.properties,
      placement: 'absolute',
      freePosition: { x: 0, y: 0, zIndex: 1 },
    },
  });
}
