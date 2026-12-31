import { memo, useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { ChevronUp, Lock } from 'lucide-react';
import { RiDragMove2Fill } from 'react-icons/ri';
import useBuilderStore from '@/store/useBuilderStore';
import { cn } from '@/lib/utils';
import { DEVICE_WIDTHS, type CanvasContainer, type CanvasElement, type CanvasSection, type CanvasStyles, type DeviceId, type NodeKind } from '@/builder/types';
import { motionProps, showProps } from '@/builder/canvasMotion';
import { resolveStyles, stylesToCss } from '@/builder/styles';
import { sortByOrder, isFreePositioned } from '@/builder/tree';
import { computeCanvasSectionMinHeight, isLayoutSurface, resolveResponsiveContainerLayout } from '@/builder/freeMove';
import { DRAG_THRESHOLD } from '@/builder/selection';
import { canvasDragId, ELEMENT_ACCEPTS, type CanvasDragData } from '@/builder/dnd';
import { DropZone } from '@/builder/components/DropZone';
import { SectionRenderer } from '@/components/sections/SectionRenderer';
import { useCanvasEngine } from './CanvasEngineContext';
import { CanvasElementRenderer } from './CanvasElementRenderer';
import { useFreePositionDrag } from './CanvasDrag';
import { useCanvasDndState } from '@/builder/components/CanvasDndContext';

function chromeColor(kind: NodeKind) {
  if (kind === 'section') return 'bg-blue-600';
  if (kind === 'container') return 'bg-violet-600';
  return 'bg-sky-600';
}

function isFormFieldTarget(target: EventTarget | null) {
  const node = target as HTMLElement | null;
  return Boolean(node?.closest?.('input, textarea, select, option, label, [data-canvas-form-field]'));
}

export const CanvasNodeFrame = memo(function CanvasNodeFrame({
  id,
  kind,
  name,
  type,
  hidden,
  locked,
  previewMode,
  children,
  className,
  style,
  onSelectParent,
  parentId,
  parentKind,
  index,
  pageId,
  childCount,
  dragDisabled,
  motion,
}: {
  id: string;
  kind: NodeKind;
  name: string;
  type?: string;
  hidden?: boolean;
  locked?: boolean;
  previewMode: boolean;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  onSelectParent?: () => void;
  parentId?: string;
  parentKind?: NodeKind;
  index?: number;
  pageId?: string;
  childCount?: number;
  dragDisabled?: boolean;
  motion?: Record<string, string | undefined>;
}) {
  const selectedIds = useBuilderStore((state) => state.editor.selectedNodeIds);
  const selectedId = useBuilderStore((state) => state.editor.selectedNodeId);
  const selected = Boolean(selectedIds?.includes(id) || selectedId === id);
  const selectNode = useBuilderStore((state) => state.selectNode);
  const { hoveredNodeId, setHoveredNodeId, liveGeometryRef, clickSuppressRef } = useCanvasEngine();
  const live = liveGeometryRef.current[id];
  const mergedStyle = live
    ? {
        ...style,
        position: 'absolute' as const,
        left: Math.round(live.left),
        top: Math.round(live.top),
        ...(live.width != null ? { width: Math.round(live.width), minWidth: Math.round(live.width), maxWidth: Math.round(live.width) } : {}),
        ...(live.height != null ? { height: Math.round(live.height), minHeight: Math.round(live.height), maxHeight: Math.round(live.height) } : {}),
        ...(live.rotation != null ? { transform: `rotate(${live.rotation}deg)` } : {}),
      }
    : style;
  const { isDragging } = useCanvasDndState();
  const multiSelected = Boolean(selected && (selectedIds?.length || 0) > 1);
  const showMoveHandle = !previewMode && !locked && selected && !multiSelected;
  const slideObject = kind === 'element' || kind === 'container';
  const positioned = style?.position === 'absolute' || Boolean(live);
  const { onPointerDown: onFreeMove, beginMove } = useFreePositionDrag(
    id,
    Boolean(slideObject && !previewMode && !locked && !dragDisabled),
    { group: multiSelected }
  );
  const sectionDragEnabled = !previewMode && !locked && !dragDisabled && !slideObject;
  const { attributes, listeners, setNodeRef: setDragRef, isDragging: nodeDragging } = useDraggable({
    id: canvasDragId(kind, id),
    data: {
      source: 'canvas',
      nodeId: id,
      kind,
      type: type || kind,
      name,
      parentId,
      index,
      pageId,
      locked,
      childCount,
      parentKind,
    } satisfies CanvasDragData,
    disabled: !sectionDragEnabled,
  });
  const { setNodeRef: setDropRef } = useDroppable({
    id: canvasDragId(kind, id),
    data: {
      source: 'canvas',
      nodeId: id,
      kind,
      type: type || kind,
      name,
      parentId,
      index,
      pageId,
      locked,
      childCount,
      parentKind,
    } satisfies CanvasDragData,
    disabled: previewMode || !isDragging,
  });

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      setDragRef(node);
      setDropRef(node);
    },
    [setDragRef, setDropRef]
  );

  return (
    <div
      ref={setRefs}
      data-canvas-node={id}
      data-canvas-kind={kind}
      data-canvas-name={name}
      data-canvas-parent={parentId || ''}
      data-canvas-index={index ?? 0}
      data-canvas-children={childCount ?? 0}
      {...(previewMode ? motion : undefined)}
      className={cn(
        'canvas-node',
        positioned ? 'absolute' : 'relative',
        selected && !previewMode && 'is-selected',
        hoveredNodeId === id && !selected && !previewMode && 'is-hovered',
        hidden && 'opacity-40',
        nodeDragging && 'opacity-40',
        !previewMode && !locked && 'cursor-pointer',
        slideObject && !previewMode && !locked && 'touch-none select-none',
        selected && slideObject && !previewMode && !locked && 'cursor-grab active:cursor-grabbing',
        'overflow-visible',
        className
      )}
      style={mergedStyle}
      onPointerOver={(event) => {
        if (previewMode) return;
        event.stopPropagation();
        setHoveredNodeId(id);
      }}
      onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
        if (previewMode || locked || dragDisabled || !slideObject) return;
        if (event.button !== 0) return;
        const target = event.target as Element | null;
        if (target?.closest?.('[data-canvas-move], [data-canvas-resize], [data-canvas-rotate], video, iframe, button')) return;
        if (isFormFieldTarget(event.target)) return;
        event.stopPropagation();
        const additive = event.shiftKey || event.metaKey || event.ctrlKey;
        if (!selected && !additive) {
          selectNode(id, kind, 'replace');
        }
        if (selected) event.preventDefault();
        const startX = event.clientX;
        const startY = event.clientY;
        const keys = { shiftKey: event.shiftKey, metaKey: event.metaKey, ctrlKey: event.ctrlKey };
        let dragging = false;

        const onMove = (moveEvent: PointerEvent) => {
          if (dragging) return;
          if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < DRAG_THRESHOLD) return;
          dragging = true;
          clickSuppressRef.current = true;
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          beginMove(startX, startY, keys, { clientX: moveEvent.clientX, clientY: moveEvent.clientY });
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      }}
      onContextMenu={(event) => {
        if (previewMode) return;
        event.preventDefault();
        event.stopPropagation();
        if (!selected) selectNode(id, kind, 'replace');
      }}
      onClick={(event) => {
        if (previewMode) return;
        event.stopPropagation();
        if (clickSuppressRef.current) {
          clickSuppressRef.current = false;
          return;
        }
        const target = event.target as Element | null;
        if (target?.closest?.('[data-canvas-move], video, iframe')) return;
        if (isFormFieldTarget(event.target)) return;
        const additive = event.shiftKey || event.metaKey || event.ctrlKey;
        selectNode(id, kind, additive ? 'toggle' : 'replace');
      }}
    >
      {!previewMode && type === 'icon' && (
        <span
          aria-hidden="true"
          data-icon-hit-area="true"
          className="pointer-events-auto absolute -inset-3.5"
        />
      )}
      {!previewMode && !multiSelected && (
        <div
          className={cn(
            'canvas-node-label pointer-events-none absolute -top-6 left-0 z-20 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white',
            chromeColor(kind),
            selected || hoveredNodeId === id ? 'opacity-100' : 'opacity-0',
            (selected || hoveredNodeId === id) && 'pointer-events-auto'
          )}
        >
          <span>{name}</span>
          {locked && <Lock className="h-3 w-3 opacity-80" />}
          {selected && onSelectParent && (
            <button type="button" className="rounded p-0.5 hover:bg-white/20" aria-label="Select parent" title="Select parent" onClick={(event) => { event.stopPropagation(); onSelectParent(); }}>
              <ChevronUp className="h-3 w-3" />
            </button>
          )}
        </div>
      )}
      {children}
      {showMoveHandle && !(slideObject && positioned) && (
        <button
          type="button"
          data-canvas-move={id}
          className="absolute left-1/2 top-full z-30 mt-2 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-md bg-slate-900 text-white shadow-sm cursor-grab active:cursor-grabbing"
          aria-label={`Move ${name}`}
          title="Drag to move"
          {...(sectionDragEnabled ? attributes : {})}
          {...(sectionDragEnabled ? listeners : {})}
          onClick={(event) => event.stopPropagation()}
          onPointerDown={(event) => {
            event.stopPropagation();
            if (dragDisabled) return;
            if (slideObject) {
              onFreeMove(event);
              return;
            }
            listeners.onPointerDown?.(event);
          }}
        >
          <RiDragMove2Fill className="h-5 w-5" />
        </button>
      )}
    </div>
  );
});

function pickFrameLayoutStyle(css: CSSProperties): CSSProperties {
  return {
    position: 'absolute',
    left: css.left,
    top: css.top,
    right: css.right,
    bottom: css.bottom,
    width: css.width,
    height: css.height,
    minWidth: css.minWidth,
    minHeight: css.minHeight,
    maxWidth: css.maxWidth,
    maxHeight: css.maxHeight,
    zIndex: css.zIndex,
    transform: css.transform,
    opacity: css.opacity,
    boxSizing: 'border-box',
  };
}

function resolveSectionWidthPx(css: CSSProperties, device: DeviceId): number | null {
  const frameW = DEVICE_WIDTHS[device] || DEVICE_WIDTHS.desktop;
  const parseDim = (val: unknown): number | null => {
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val !== 'string') return null;
    const trimmed = val.trim();
    if (trimmed.endsWith('%')) {
      const pct = parseFloat(trimmed);
      return Number.isFinite(pct) && pct > 0 ? (frameW * pct) / 100 : null;
    }
    if (trimmed.endsWith('px')) {
      const px = parseFloat(trimmed);
      return Number.isFinite(px) && px > 0 ? px : null;
    }
    return null;
  };
  const w = parseDim(css.width);
  const mw = parseDim(css.maxWidth);
  const candidates = [w, mw].filter((v): v is number => v !== null);
  if (!candidates.length) return null;
  const effective = Math.min(...candidates);
  return effective < frameW - 1 ? effective : null;
}

function fitCssToSectionWidth(
  css: CSSProperties,
  device: DeviceId,
  sectionWidthPx: number | null
): CSSProperties {
  if (!sectionWidthPx) return css;
  const frameW = DEVICE_WIDTHS[device] || DEVICE_WIDTHS.desktop;
  const ratio = Math.max(0.2, Math.min(1, sectionWidthPx / frameW));
  const next: CSSProperties = { ...css, maxWidth: '100%' };
  const rawLeft = typeof css.left === 'string' && css.left.endsWith('px') ? parseFloat(css.left) : null;
  const rawW = typeof css.width === 'string' && css.width.endsWith('px') ? parseFloat(css.width) : null;
  const scaledLeft = rawLeft !== null && Number.isFinite(rawLeft) ? Math.round(rawLeft * ratio) : null;
  const scaledW = rawW !== null && Number.isFinite(rawW) ? Math.round(rawW * ratio) : null;
  if (scaledLeft !== null) next.left = `${scaledLeft}px`;
  if (scaledW !== null) {
    const maxAllowed = scaledLeft !== null ? Math.max(32, Math.floor(sectionWidthPx - scaledLeft)) : Math.floor(sectionWidthPx);
    next.width = `${Math.min(scaledW, maxAllowed)}px`;
  }
  return next;
}

export const CanvasElementNode = memo(function CanvasElementNode({
  element,
  device,
  previewMode,
  onSelectParent,
  parentId,
  index,
  responsiveStylesOverride,
  sectionWidthPx,
}: {
  element: CanvasElement;
  device: DeviceId;
  previewMode: boolean;
  onSelectParent: () => void;
  parentId: string;
  index: number;
  responsiveStylesOverride?: CanvasStyles;
  sectionWidthPx?: number | null;
}) {
  const { editingNodeId, setEditingNodeId } = useCanvasEngine();
  const updateCanvasNode = useBuilderStore((state) => state.updateCanvasNode);
  const visible = element.visibility?.[device] !== false;
  if (!visible && previewMode) return null;
  const editing = !previewMode && editingNodeId === element.id;
  const effectiveStyles = responsiveStylesOverride || resolveStyles(element.styles, element.responsiveStyles, device);
  const baseCss = stylesToCss(effectiveStyles);
  const free = Boolean(element.properties?.placement === 'absolute' || element.styles?.position === 'absolute');
  const css = free ? fitCssToSectionWidth(baseCss, device, sectionWidthPx ?? null) : baseCss;
  const allowVerticalGrowth = element.type === 'text' || element.type === 'button';
  return (
    <CanvasNodeFrame
      id={element.id}
      kind="element"
      type={element.type}
      name={element.name || element.type}
      hidden={!visible}
      locked={element.locked}
      previewMode={previewMode}
      onSelectParent={onSelectParent}
      parentId={parentId}
      parentKind="container"
      index={index}
      childCount={0}
      dragDisabled={editing}
      motion={motionProps(element.animation)}
      style={free ? pickFrameLayoutStyle(css) : undefined}
    >
      <div
        data-canvas-content
        className={free ? cn('w-full', allowVerticalGrowth ? 'overflow-visible' : 'h-full overflow-hidden') : undefined}
        style={
          free
            ? {
                width: '100%',
                height: css.height === 'auto' ? 'auto' : '100%',
                boxSizing: 'border-box',
              }
            : undefined
        }
        onDoubleClick={(event) => {
          if (previewMode || element.locked || element.type !== 'text') return;
          event.stopPropagation();
          setEditingNodeId(element.id);
        }}
      >
        <CanvasElementRenderer
          element={element}
          css={{
            ...css,
            position: 'relative',
            left: undefined,
            top: undefined,
            ...(free
              ? {
                  width: '100%',
                  height: css.height === 'auto' ? 'auto' : '100%',
                  maxWidth: '100%',
                  ...(allowVerticalGrowth ? {} : { maxHeight: '100%' }),
                  boxSizing: 'border-box',
                }
              : {}),
          }}
          editing={editing}
          editingCanvas={!previewMode}
          onSaveText={(html, historyGroup) => {
            updateCanvasNode(element.id, { content: { ...element.content, text: html } }, historyGroup ? { historyGroup } : undefined);
          }}
          onCancelEdit={() => setEditingNodeId(null)}
        />
      </div>
    </CanvasNodeFrame>
  );
});

export const CanvasContainerNode = memo(function CanvasContainerNode({
  container,
  device,
  previewMode,
  onSelectParent,
  parentId,
  index,
  responsiveTopOverride,
  responsiveHeightOverride,
  sectionWidthPx,
}: {
  container: CanvasContainer;
  device: DeviceId;
  previewMode: boolean;
  onSelectParent: () => void;
  parentId: string;
  index: number;
  responsiveTopOverride?: number;
  responsiveHeightOverride?: number;
  sectionWidthPx?: number | null;
}) {
  const visible = container.visibility?.[device] !== false;
  if (!visible && previewMode) return null;
  const css = stylesToCss(resolveStyles(container.styles, container.responsiveStyles, device));
  const children = sortByOrder(container.children || []);
  const free = Boolean(container.properties?.placement === 'absolute' || container.styles?.position === 'absolute');
  const surface = isLayoutSurface(container) || !isFreePositioned(container);
  const responsiveLayout = resolveResponsiveContainerLayout(children, device);
  const effectiveMinHeight = Math.max(
    parseFloat(String(css.minHeight || css.height || 0)) || 0,
    responsiveLayout.requiredHeight || 0,
    responsiveHeightOverride || 0
  );
  const responsiveContainerBounds: CSSProperties = (() => {
    if (!free || device === 'desktop') return {};
    const targetWidth = DEVICE_WIDTHS[device] || DEVICE_WIDTHS.mobile;
    const gutter = device === 'mobile' ? 20 : 32;
    const maxFitW = Math.max(120, targetWidth - gutter * 2);
    const rawW = typeof css.width === 'string' && css.width.endsWith('px') ? parseFloat(css.width) : NaN;
    const clampedW = Number.isFinite(rawW) ? Math.min(maxFitW, Math.max(120, rawW)) : maxFitW;
    const rawL = typeof css.left === 'string' && css.left.endsWith('px') ? parseFloat(css.left) : gutter;
    const clampedL = Math.max(gutter, Math.min(Number.isFinite(rawL) ? rawL : gutter, targetWidth - gutter - clampedW));
    return {
      width: `${Math.round(clampedW)}px`,
      left: `${Math.round(clampedL)}px`,
      maxWidth: '100%',
    };
  })();
  const containerCss: CSSProperties = {
    ...css,
    ...responsiveContainerBounds,
    ...(responsiveTopOverride !== undefined ? { top: `${responsiveTopOverride}px` } : {}),
    ...(effectiveMinHeight > 0 ? { minHeight: `${effectiveMinHeight}px` } : {}),
    ...(responsiveLayout.requiredHeight > 0 && css.height && effectiveMinHeight > (parseFloat(String(css.height)) || 0)
      ? { height: `${effectiveMinHeight}px` }
      : {}),
  };

  if (surface) {
    return (
      <div
        data-canvas-node={container.id}
        data-canvas-kind="container"
        data-canvas-surface="true"
        data-canvas-parent={parentId}
        data-canvas-index={index}
        data-canvas-children={children.length}
        className={cn('relative w-full overflow-visible', !visible && 'opacity-40')}
        style={{ ...containerCss, position: 'relative', width: containerCss.width || '100%' }}
      >
        {!previewMode && children.length === 0 && (
          <DropZone parentId={container.id} parentKind="container" index={0} edge="inside" accepts={ELEMENT_ACCEPTS} empty />
        )}
        {children.map((element, elementIndex) => (
          <CanvasElementNode
            key={element.id}
            element={element}
            device={device}
            previewMode={previewMode}
            parentId={container.id}
            index={elementIndex}
            onSelectParent={onSelectParent}
            responsiveStylesOverride={responsiveLayout.byId[element.id]?.styles}
            sectionWidthPx={sectionWidthPx}
          />
        ))}
      </div>
    );
  }

  return (
    <CanvasNodeFrame
      id={container.id}
      kind="container"
      type="container"
      name={container.name || 'Container'}
      hidden={!visible}
      locked={container.locked}
      previewMode={previewMode}
      onSelectParent={onSelectParent}
      parentId={parentId}
      parentKind="section"
      index={index}
      childCount={children.length}
      style={
        free
          ? { ...containerCss, position: 'absolute' }
          : { ...containerCss, position: 'relative', width: containerCss.width || '100%' }
      }
    >
      {!previewMode && children.length === 0 && (
        <DropZone parentId={container.id} parentKind="container" index={0} edge="inside" accepts={ELEMENT_ACCEPTS} empty />
      )}
      {children.map((element, elementIndex) => (
        <CanvasElementNode
          key={element.id}
          element={element}
          device={device}
          previewMode={previewMode}
          parentId={container.id}
          index={elementIndex}
          onSelectParent={() => useBuilderStore.getState().selectNode(container.id, 'container')}
          responsiveStylesOverride={responsiveLayout.byId[element.id]?.styles}
          sectionWidthPx={sectionWidthPx}
        />
      ))}
    </CanvasNodeFrame>
  );
});

export const CanvasSectionNode = memo(function CanvasSectionNode({
  section,
  index,
  device,
  previewMode,
  isAlternate,
  pageId,
}: {
  section: CanvasSection;
  index: number;
  device: DeviceId;
  previewMode: boolean;
  isAlternate: boolean;
  pageId: string;
}) {
  const selectNode = useBuilderStore((state) => state.selectNode);
  const updateSection = useBuilderStore((state) => state.updateSection);
  const zoom = useBuilderStore((state) => state.editor.zoom || 100);
  const [domMinH, setDomMinH] = useState(0);
  const measureTimerRef = useRef<number>(0);
  const visible = section.visible !== false && section.visibility?.[device] !== false;
  const isCanvas = section.kind === 'canvas' && (section.children || []).length > 0;
  const containers = sortByOrder(section.children || []);

  useLayoutEffect(() => {
    if (!isCanvas || (!visible && previewMode)) {
      setDomMinH(0);
      return;
    }
    const measure = () => {
      const sectionEl = document.querySelector(`[data-canvas-node="${section.id}"]`) as HTMLElement | null;
      if (!sectionEl) return;
      const sectionRect = sectionEl.getBoundingClientRect();
      const factor = (useBuilderStore.getState().editor.zoom || 100) / 100;
      let maxBottom = 0;
      sectionEl.querySelectorAll('[data-canvas-kind="element"], [data-canvas-kind="container"]:not([data-canvas-surface])').forEach((child) => {
        const rect = child.getBoundingClientRect();
        if (rect.height <= 0 && rect.width <= 0) return;
        const bottom = (rect.bottom - sectionRect.top) / (factor || 1);
        if (Number.isFinite(bottom) && bottom > maxBottom) {
          maxBottom = bottom;
        }
      });
      const needed = maxBottom > 0 ? Math.ceil(maxBottom + 24) : 0;
      setDomMinH((prev) => (Math.abs(prev - needed) <= 1 ? prev : needed));
    };

    const scheduleMeasure = () => {
      if (measureTimerRef.current) cancelAnimationFrame(measureTimerRef.current);
      measureTimerRef.current = requestAnimationFrame(measure);
    };

    measure();
    const sectionEl = document.querySelector(`[data-canvas-node="${section.id}"]`) as HTMLElement | null;
    const observer = typeof ResizeObserver !== 'undefined' && sectionEl
      ? new ResizeObserver(scheduleMeasure)
      : null;
    if (observer && sectionEl) {
      observer.observe(sectionEl);
      sectionEl.querySelectorAll('img, [data-canvas-kind="element"], [data-canvas-kind="container"]').forEach((child) => {
        observer.observe(child);
      });
    }
    sectionEl?.addEventListener('load', scheduleMeasure, true);
    return () => {
      if (measureTimerRef.current) cancelAnimationFrame(measureTimerRef.current);
      observer?.disconnect();
      sectionEl?.removeEventListener('load', scheduleMeasure, true);
    };
  }, [isCanvas, visible, previewMode, section.id, device, zoom, containers]);

  if (!visible && previewMode) return null;
  const css = stylesToCss(resolveStyles(section.styles, section.responsiveStyles, device));

  // Compute non-overlapping stacked heights when multiple absolute containers (e.g. 2-column layout) render on mobile/tablet
  const containerPlacement: Array<{ top?: number; height?: number }> = [];
  let sectionRequiredMinHeight = 0;
  if (isCanvas && device !== 'desktop') {
    const hasAbsoluteContainers = containers.some((c) => !isLayoutSurface(c) && isFreePositioned(c));
    if (hasAbsoluteContainers) {
      let cursorY = device === 'mobile' ? 24 : 32;
      containers.forEach((container) => {
        const cCss = resolveStyles(container.styles, container.responsiveStyles, device);
        const childLayout = resolveResponsiveContainerLayout(sortByOrder(container.children || []), device);
        const cHeight = Math.max(
          parseFloat(String(cCss.height || cCss.minHeight || 0)) || 0,
          childLayout.requiredHeight || 0,
          240
        );
        containerPlacement.push({ top: cursorY, height: cHeight });
        cursorY += cHeight + 24;
      });
      sectionRequiredMinHeight = cursorY + 12;
    } else {
      containers.forEach((container) => {
        const childLayout = resolveResponsiveContainerLayout(sortByOrder(container.children || []), device);
        sectionRequiredMinHeight = Math.max(sectionRequiredMinHeight, childLayout.requiredHeight);
        containerPlacement.push({});
      });
    }
  }

  const baseMinH = parseFloat(String(css.minHeight || 0)) || 0;
  const finalMinH = computeCanvasSectionMinHeight(baseMinH, sectionRequiredMinHeight);
  const sectionWidthPx = resolveSectionWidthPx(css, device);

  const effectiveSectionMinH = Math.max(finalMinH, domMinH);

  return (
    <CanvasNodeFrame
      id={section.id}
      kind="section"
      type={section.type}
      name={section.name || section.type}
      hidden={!visible}
      locked={section.locked}
      previewMode={previewMode}
      parentId={pageId}
      parentKind="page"
      index={index}
      pageId={pageId}
      childCount={containers.length}
      motion={isCanvas ? showProps(section.properties) : undefined}
      style={{
        ...css,
        position: 'relative',
        minHeight: `${effectiveSectionMinH}px`,
        ...(isCanvas ? { padding: 0 } : {}),
      }}
    >
      {isCanvas ? (
        containers.map((container, containerIndex) => (
          <CanvasContainerNode
            key={container.id}
            container={container}
            device={device}
            previewMode={previewMode}
            parentId={section.id}
            index={containerIndex}
            onSelectParent={() => selectNode(section.id, 'section')}
            responsiveTopOverride={containerPlacement[containerIndex]?.top}
            responsiveHeightOverride={containerPlacement[containerIndex]?.height}
            sectionWidthPx={sectionWidthPx}
          />
        ))
      ) : (
        <div data-prebuilt-section="true">
          <SectionRenderer
            section={section}
            idx={index}
            isAlternate={isAlternate}
            isSelected={false}
            isEditing={!previewMode}
            onContentChange={(field, value) => {
              updateSection(section.id, { content: { ...section.content, [field]: value } });
            }}
          />
        </div>
      )}
    </CanvasNodeFrame>
  );
});
