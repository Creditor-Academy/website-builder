import { useCallback, useLayoutEffect, useState } from 'react';
import { useCanvasEngine } from './CanvasEngineContext';

export const OVERLAY_MEASURE_EVENT = 'canvas-overlay-measure';
/** Frame width transition is 0.25s; measure just after it ends. */
export const FRAME_TRANSITION_SETTLE_MS = 320;

export function requestOverlayMeasure() {
  window.dispatchEvent(new Event(OVERLAY_MEASURE_EVENT));
}

export interface OverlayBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function measureOverlayBox(nodeId: string | null, overlay: HTMLElement | null): OverlayBox | null {
  if (!nodeId || !overlay) return null;
  const node = document.querySelector(`[data-canvas-node="${nodeId}"]`) as HTMLElement | null;
  if (!node) return null;
  const overlayRect = overlay.getBoundingClientRect();
  const rect = node.getBoundingClientRect();
  return {
    left: rect.left - overlayRect.left,
    top: rect.top - overlayRect.top,
    width: rect.width,
    height: rect.height,
  };
}

export function useOverlayBoxes(nodeIds: string[]) {
  const { overlayRef, frameRef, previewMode, zoom, device, interacting, viewportRef } = useCanvasEngine();
  const [boxes, setBoxes] = useState<Record<string, OverlayBox>>({});
  const key = nodeIds.join('|');

  const measure = useCallback(() => {
    if (previewMode) {
      setBoxes((current) => (Object.keys(current).length ? {} : current));
      return;
    }
    const overlay = overlayRef.current;
    const next: Record<string, OverlayBox> = {};
    for (const id of nodeIds) {
      const box = measureOverlayBox(id, overlay);
      if (box) next[id] = box;
    }
    setBoxes((current) => {
      const currentIds = Object.keys(current);
      const nextIds = Object.keys(next);
      if (currentIds.length === nextIds.length && nextIds.every((id) => current[id] && sameBox(current[id], next[id]))) {
        return current;
      }
      return next;
    });
  }, [nodeIds, overlayRef, previewMode]);

  useLayoutEffect(() => {
    measure();
    if (!nodeIds.length || previewMode) return;
    const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure());
    if (overlayRef.current && resizeObserver) resizeObserver.observe(overlayRef.current);
    if (frameRef.current && resizeObserver) resizeObserver.observe(frameRef.current);
    for (const id of nodeIds) {
      const el = document.querySelector(`[data-canvas-node="${id}"]`);
      if (el && resizeObserver) resizeObserver.observe(el);
    }
    const scroller = viewportRef.current;
    scroller?.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener(OVERLAY_MEASURE_EVENT, measure);
    const settleRaf = requestAnimationFrame(measure);
    const settleTimer = window.setTimeout(measure, 160);
    // WS-006: switching to tablet or mobile animates the frame width for 250 ms
    // (CanvasRenderer / CanvasViewport). A node that only moves during that
    // animation never triggers the ResizeObserver, so measure again once the
    // transition ends, with a timer as a fallback.
    const frameNode = frameRef.current;
    frameNode?.addEventListener('transitionend', measure);
    const transitionTimer = window.setTimeout(measure, FRAME_TRANSITION_SETTLE_MS);
    let frame = 0;
    if (interacting) {
      const tick = () => {
        measure();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => {
      resizeObserver?.disconnect();
      scroller?.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      window.removeEventListener(OVERLAY_MEASURE_EVENT, measure);
      cancelAnimationFrame(settleRaf);
      window.clearTimeout(settleTimer);
      window.clearTimeout(transitionTimer);
      frameNode?.removeEventListener('transitionend', measure);
      cancelAnimationFrame(frame);
    };
  }, [device, frameRef, interacting, key, measure, nodeIds, nodeIds.length, overlayRef, previewMode, viewportRef, zoom]);

  return boxes;
}

function sameBox(a: OverlayBox | null, b: OverlayBox | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5
  );
}

export function useOverlayBox(nodeId: string | null) {
  const { overlayRef, frameRef, previewMode, zoom, device, interacting, viewportRef } = useCanvasEngine();
  const [box, setBox] = useState<OverlayBox | null>(null);

  const measure = useCallback(() => {
    if (previewMode) {
      setBox((current) => (current ? null : current));
      return;
    }
    const next = measureOverlayBox(nodeId, overlayRef.current);
    setBox((current) => (sameBox(current, next) ? current : next));
  }, [nodeId, overlayRef, previewMode]);

  useLayoutEffect(() => {
    measure();
    if (!nodeId || previewMode) return;
    const node = document.querySelector(`[data-canvas-node="${nodeId}"]`);
    const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure());
    if (node && resizeObserver) resizeObserver.observe(node);
    if (overlayRef.current && resizeObserver) resizeObserver.observe(overlayRef.current);
    if (frameRef.current && resizeObserver) resizeObserver.observe(frameRef.current);
    const mutationObserver = typeof MutationObserver === 'undefined' ? null : new MutationObserver(() => measure());
    if (node && mutationObserver) mutationObserver.observe(node, { attributes: true, attributeFilter: ['style', 'class'] });
    const scroller = viewportRef.current;
    scroller?.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener(OVERLAY_MEASURE_EVENT, measure);
    const settleRaf = requestAnimationFrame(measure);
    const settleTimer = window.setTimeout(measure, 160);
    // WS-006: switching to tablet or mobile animates the frame width for 250 ms
    // (CanvasRenderer / CanvasViewport). A node that only moves during that
    // animation never triggers the ResizeObserver, so measure again once the
    // transition ends, with a timer as a fallback.
    const frameNode = frameRef.current;
    frameNode?.addEventListener('transitionend', measure);
    const transitionTimer = window.setTimeout(measure, FRAME_TRANSITION_SETTLE_MS);
    let frame = 0;
    if (interacting) {
      const tick = () => {
        measure();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => {
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      scroller?.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      window.removeEventListener(OVERLAY_MEASURE_EVENT, measure);
      cancelAnimationFrame(settleRaf);
      window.clearTimeout(settleTimer);
      window.clearTimeout(transitionTimer);
      frameNode?.removeEventListener('transitionend', measure);
      cancelAnimationFrame(frame);
    };
  }, [device, frameRef, interacting, measure, nodeId, overlayRef, previewMode, viewportRef, zoom]);

  return box;
}
