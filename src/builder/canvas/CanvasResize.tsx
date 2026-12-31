import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import useBuilderStore from '@/store/useBuilderStore';
import { findNode, isFreePositioned } from '@/builder/tree';
import { isLayoutSurface } from '@/builder/freeMove';
import { normalizePageSections } from '@/builder/adapter';
import { applyResizeDelta, boxToStylePatch, getResizeConfig, type Box, type ResizeHandle } from './resize';
import { clientDeltaToCanvas } from './coordinates';
import { collectSnapDomContext, snapAndClampResize } from './guides';
import { useCanvasEngine } from './CanvasEngineContext';
import { requestOverlayMeasure, useOverlayBox } from './useOverlayBox';
import { growOffsetParents } from '@/builder/freeMove';
import { preserveNavbarFlowSlot } from './navbarSlot';
import { warnIfCoveringFormControl } from './formCover';

const HANDLE_POSITIONS: Record<ResizeHandle, string> = {
  'top-left': 'left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize',
  top: 'left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize',
  'top-right': 'right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize',
  right: 'right-0 top-1/2 translate-x-1/2 -translate-y-1/2 cursor-ew-resize',
  'bottom-right': 'bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize',
  bottom: 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize',
  'bottom-left': 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize',
  left: 'left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize',
};

function readStartBox(node: HTMLElement | null, fallback: Box, free: boolean): Box {
  if (!node) return fallback;
  return {
    x: free ? node.offsetLeft : fallback.x,
    y: free ? node.offsetTop : fallback.y,
    width: node.offsetWidth,
    height: node.offsetHeight,
  };
}

function applyLiveBox(node: HTMLElement, box: Box, free: boolean, kind?: string) {
  const height = `${Math.round(box.height)}px`;
  if (kind === 'section') {
    node.style.minHeight = height;
    if (node.style.height && node.style.height !== 'auto') {
      node.style.height = height;
    }
    return;
  }
  const width = `${Math.round(box.width)}px`;
  node.style.boxSizing = 'border-box';
  node.style.width = width;
  node.style.height = height;
  node.style.minWidth = width;
  node.style.minHeight = height;
  node.style.maxWidth = width;
  node.style.maxHeight = height;
  if (free) {
    preserveNavbarFlowSlot(node);
    node.style.position = 'absolute';
    node.style.left = `${Math.round(box.x)}px`;
    node.style.top = `${Math.round(box.y)}px`;
  }
  const inner = node.querySelector(':scope > [data-canvas-content]') as HTMLElement | null;
  if (inner) {
    inner.style.boxSizing = 'border-box';
    inner.style.width = '100%';
    inner.style.height = '100%';
    inner.style.maxWidth = '100%';
    inner.style.maxHeight = '100%';
    inner.style.overflow = 'hidden';
  }
}

function measureSectionContentMinHeight(node: HTMLElement | null, fallbackMin: number): number {
  if (!node) return fallbackMin;
  const zoom = (useBuilderStore.getState().editor.zoom || 100) / 100;
  const prebuilt = node.querySelector(':scope > [data-prebuilt-section]') as HTMLElement | null;
  if (prebuilt) {
    const unscaled = prebuilt.offsetHeight || (prebuilt.getBoundingClientRect().height / (zoom || 1));
    return Math.max(fallbackMin, Math.ceil(unscaled || 0));
  }
  const sectionRect = node.getBoundingClientRect();
  let maxChildBottom = 0;
  node.querySelectorAll('[data-canvas-node]').forEach((el) => {
    const htmlEl = el as HTMLElement;
    const rect = htmlEl.getBoundingClientRect();
    const bottom = (rect.bottom - sectionRect.top) / (zoom || 1);
    if (Number.isFinite(bottom) && bottom > maxChildBottom) {
      maxChildBottom = bottom;
    }
  });
  return Math.max(fallbackMin, maxChildBottom > 0 ? Math.ceil(maxChildBottom + 12) : 0);
}

export function CanvasResize() {
  const { previewMode, setResizePreview, setInteracting, setGuides, liveGeometryRef, overlayRef } = useCanvasEngine();
  const selectedId = useBuilderStore((state) => state.editor.selectedNodeId);
  const selectedIds = useBuilderStore((state) => state.editor.selectedNodeIds);
  const selectedKind = useBuilderStore((state) => state.editor.selectedKind);
  const page = useBuilderStore((state) => state.getActivePage());
  const updateCanvasStyles = useBuilderStore((state) => state.updateCanvasStyles);
  const updateFreePosition = useBuilderStore((state) => state.updateFreePosition);
  const box = useOverlayBox(selectedId);
  const [minHeightLimitHit, setMinHeightLimitHit] = useState<number | null>(null);
  const dragRef = useRef<{
    handle: ResizeHandle;
    start: Box;
    origin: { x: number; y: number };
    last: Box;
    free: boolean;
    kind: NonNullable<typeof selectedKind>;
    type?: string;
    minContentHeight?: number;
  } | null>(null);

  const location = page && selectedId ? findNode(normalizePageSections(page.sections, page.id), selectedId) : null;
  const free = Boolean(location && isFreePositioned(location.node)) || selectedId === 'navbar';
  const config = getResizeConfig(selectedKind || 'element', location && 'type' in location.node ? String(location.node.type) : undefined, free);

  if (previewMode || !selectedId || !box || !config.handles.length || location?.node.locked) return null;
  if ((selectedIds?.length || 0) > 1) return null;
  if (selectedKind === 'footer' || selectedKind === 'page') return null;
  if (selectedKind === 'navbar' && selectedId !== 'navbar') return null;
  if (location && isLayoutSurface(location.node)) return null;

  const onPointerDown = (handle: ResizeHandle) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const zoomPercent = useBuilderStore.getState().editor.zoom || 100;
    const node = document.querySelector(`[data-canvas-node="${selectedId}"]`) as HTMLElement | null;
    const start = readStartBox(node, {
      x: 0,
      y: 0,
      width: box.width / ((zoomPercent || 100) / 100),
      height: box.height / ((zoomPercent || 100) / 100),
    }, free);
    if (free && !node && location) {
      start.x = parseFloat(String(location.node.styles.left || '0')) || 0;
      start.y = parseFloat(String(location.node.styles.top || '0')) || 0;
    }
    const minContentHeight =
      selectedKind === 'section'
        ? measureSectionContentMinHeight(node, config.minHeight)
        : undefined;
    dragRef.current = {
      handle,
      start,
      last: start,
      origin: { x: event.clientX, y: event.clientY },
      free,
      kind: selectedKind || 'element',
      type: location && 'type' in location.node ? String(location.node.type) : undefined,
      minContentHeight,
    };
    setMinHeightLimitHit(null);
    setInteracting(true);
    event.currentTarget.setPointerCapture(event.pointerId);

    let frame = 0;
    let latest: PointerEvent | null = null;

    const applyMove = (moveEvent: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const delta = clientDeltaToCanvas(moveEvent.clientX - drag.origin.x, moveEvent.clientY - drag.origin.y, zoomPercent);
      const rawNext = applyResizeDelta(drag.start, drag.handle, delta, config);
      const moving = document.querySelector(`[data-canvas-node="${selectedId}"]`) as HTMLElement | null;
      const parent = moving?.offsetParent as HTMLElement | null;
      let next = rawNext;
      if (drag.kind === 'section' && drag.minContentHeight && rawNext.height <= drag.minContentHeight) {
        next = { ...rawNext, height: drag.minContentHeight };
        setMinHeightLimitHit(Math.round(drag.minContentHeight));
      } else {
        setMinHeightLimitHit(null);
      }
      if (moving && parent && drag.free) {
        const ctx = collectSnapDomContext(
          parent,
          drag.kind === 'container' ? 'container' : 'element',
          [selectedId],
          moving,
          overlayRef.current,
          zoomPercent
        );
        const snapped = snapAndClampResize(
          drag.start,
          rawNext,
          drag.handle,
          ctx.siblings,
          ctx.parentBox,
          config,
          selectedId,
          ctx.pageBox ? [ctx.pageBox] : []
        );
        next = snapped.box;
        setGuides(ctx.toOverlayGuides(snapped.guides));
      } else {
        setGuides([]);
      }
      drag.last = next;
      setResizePreview({ nodeId: selectedId, box: next });
      liveGeometryRef.current[selectedId] = {
        left: next.x,
        top: next.y,
        width: next.width,
        height: next.height,
      };
      if (moving) {
        applyLiveBox(moving, next, drag.free, drag.kind);
        growOffsetParents(moving);
      }
      requestOverlayMeasure();
    };

    const onMove = (moveEvent: PointerEvent) => {
      moveEvent.preventDefault();
      latest = moveEvent;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (latest) applyMove(latest);
      });
    };

    const onUp = () => {
      if (frame) window.cancelAnimationFrame(frame);
      if (latest) applyMove(latest);
      const drag = dragRef.current;
      dragRef.current = null;
      delete liveGeometryRef.current[selectedId];
      setInteracting(false);
      setGuides([]);
      setMinHeightLimitHit(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (!drag) return;
      const next = drag.last;
      const patch = boxToStylePatch(next, drag.kind, drag.free);
      if (drag.kind === 'section') {
        const state = useBuilderStore.getState();
        const device = state.editor.device || 'desktop';
        const activePage = state.getActivePage();
        const currentNode = activePage && selectedId ? findNode(normalizePageSections(activePage.sections, activePage.id), selectedId)?.node : null;
        const explicitH =
          (device !== 'desktop' && currentNode && 'responsiveStyles' in currentNode
            ? currentNode.responsiveStyles?.[device]?.height
            : undefined) ?? currentNode?.styles?.height;
        if (explicitH && explicitH !== 'auto') {
          patch.height = `${Math.round(next.height)}px`;
        }
      }
      if (drag.free) {
        updateFreePosition(selectedId, {
          x: next.x,
          y: next.y,
          width: next.width,
          height: next.height,
        });
      } else {
        updateCanvasStyles(selectedId, patch);
      }
      setResizePreview(null);
      warnIfCoveringFormControl([selectedId]);
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      className="pointer-events-none absolute z-30"
      style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
    >
      {minHeightLimitHit !== null && (
        <div
          data-min-height-limit={minHeightLimitHit}
          className="pointer-events-none absolute bottom-0 left-0 right-0 flex items-center justify-center border-b-2 border-dashed border-amber-500"
        >
          <span className="-translate-y-4 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-semibold text-slate-950 shadow-sm">
            Min height: {minHeightLimitHit}px (content)
          </span>
        </div>
      )}
      {config.handles.map((handle) => {
        const compact = box.width < 36 || box.height < 36;
        return (
          <button
            key={handle}
            type="button"
            aria-label={`Resize ${handle}`}
            className={`pointer-events-auto absolute flex ${compact ? 'h-2.5 w-2.5' : 'h-4 w-4'} items-center justify-center ${HANDLE_POSITIONS[handle]}`}
            data-canvas-resize={handle}
            onPointerDown={onPointerDown(handle)}
            onClick={(event) => event.stopPropagation()}
          >
            <span className={`${compact ? 'h-2 w-2' : 'h-2.5 w-2.5'} rounded-sm border border-white bg-[#0F172A] shadow-sm`} />
          </button>
        );
      })}
    </div>
  );
}
