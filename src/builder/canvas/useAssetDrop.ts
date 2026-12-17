import { useCallback, useRef, type DragEvent } from 'react';
import useBuilderStore from '@/store/useBuilderStore';
import { toast } from '@/hooks/use-toast';
import { normalizePageSections } from '@/builder/adapter';
import { findNode } from '@/builder/tree';
import type { CanvasElement } from '@/builder/types';
import { assetFitsElement, isAssetDrag, readAssetDrag, replacedSourceContent } from '@/builder/assetDrop';

const HIGHLIGHT = '2px solid #10b981';

function findElement(nodeId: string | null): CanvasElement | null {
  if (!nodeId) return null;
  const page = useBuilderStore.getState().getActivePage();
  if (!page) return null;
  const found = findNode(normalizePageSections(page.sections, page.id), nodeId);
  return found?.kind === 'element' ? (found.node as CanvasElement) : null;
}

function nodeIdAt(target: EventTarget | null): { id: string; el: HTMLElement } | null {
  const el = (target as Element | null)?.closest?.('[data-canvas-node]') as HTMLElement | null;
  const id = el?.getAttribute('data-canvas-node');
  return el && id ? { id, el } : null;
}

/**
 * WS-008: native drop target for Asset Library cards. Dropping an image on an
 * image element (or a video on a video element) replaces its source and selects
 * it; dropping elsewhere on the canvas inserts a new element.
 */
export function useAssetDrop(disabled: boolean) {
  const highlighted = useRef<{ el: HTMLElement; outline: string } | null>(null);

  const clearHighlight = useCallback(() => {
    if (highlighted.current) {
      highlighted.current.el.style.outline = highlighted.current.outline;
      highlighted.current = null;
    }
  }, []);

  const onDragOver = useCallback(
    (event: DragEvent<HTMLElement>) => {
      if (disabled || !isAssetDrag(event.dataTransfer)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      const hit = nodeIdAt(event.target);
      const element = findElement(hit?.id ?? null);
      // Asset type isn't readable during dragover, so highlight any image or video element.
      const target = hit && element && (element.type === 'image' || element.type === 'video') ? hit.el : null;
      if (highlighted.current?.el === target) return;
      clearHighlight();
      if (target) {
        highlighted.current = { el: target, outline: target.style.outline };
        target.style.outline = HIGHLIGHT;
      }
    },
    [clearHighlight, disabled]
  );

  const onDragLeave = useCallback(
    (event: DragEvent<HTMLElement>) => {
      if (!isAssetDrag(event.dataTransfer)) return;
      const next = event.relatedTarget as Node | null;
      if (!next || !(event.currentTarget as HTMLElement).contains(next)) clearHighlight();
    },
    [clearHighlight]
  );

  const onDrop = useCallback(
    (event: DragEvent<HTMLElement>) => {
      if (disabled || !isAssetDrag(event.dataTransfer)) return;
      event.preventDefault();
      event.stopPropagation();
      clearHighlight();
      const asset = readAssetDrag(event.dataTransfer);
      if (!asset) return;
      const store = useBuilderStore.getState();
      const hit = nodeIdAt(event.target);
      const element = findElement(hit?.id ?? null);

      if (element && assetFitsElement(asset.type, element.type)) {
        store.updateCanvasNode(element.id, { content: replacedSourceContent(element.content, asset) });
        store.selectNode(element.id, 'element');
        toast({
          title: asset.type === 'video' ? 'Video replaced' : 'Image replaced',
          description: `Updated "${element.name}" with ${asset.name}.`,
        });
        return;
      }

      const insertedId = store.addCanvasElement(asset.type);
      if (insertedId) {
        store.updateCanvasNode(insertedId, {
          content:
            asset.type === 'video'
              ? { src: asset.url, autoplay: false, controls: true, loop: false, muted: false }
              : { src: asset.url, alt: '' },
        });
        toast({
          title: asset.type === 'video' ? 'Video added to canvas' : 'Image added to canvas',
          description: `Inserted ${asset.name} onto the active page.`,
        });
      }
    },
    [clearHighlight, disabled]
  );

  return { onDragOver, onDragLeave, onDrop };
}
