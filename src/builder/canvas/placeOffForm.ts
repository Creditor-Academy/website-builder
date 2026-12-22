import { toast } from '@/hooks/use-toast';
import type { FreePosition } from '@/builder/types';
import { zoomFactor } from './coordinates';
import { findCoveredFormControl } from './formCover';
import { findCoveredContent, lowestBottom } from './contentCover';

/**
 * WS-QA-15 (WS-021, WS-NEW-03): moving or resizing onto a form field already warns
 * (formCover.ts), but a newly added element could still land on a form. In the 20 Dec retest
 * a new Video covered the contact form's Send button. After an element is added, move it
 * below the form field it covers; if it cannot be moved, warn.
 */
export interface NewElementPlacement {
  /** Editor zoom in percent (100 = 1:1). */
  zoom: number;
  /** Current free position of the node, or null when it is not free-positioned or is locked. */
  readPosition: (nodeId: string) => FreePosition | null;
  writePosition: (nodeId: string, position: FreePosition) => void;
}

const GAP_PX = 16;
const MAX_MOVES = 6;

function nextFrame(fn: () => void) {
  window.requestAnimationFrame(() => window.requestAnimationFrame(fn));
}

/** The block to move below: the canvas element that holds the field, else the field itself. */
function blockerFor(control: HTMLElement, node: HTMLElement): HTMLElement {
  const owner = control.closest('[data-canvas-node]') as HTMLElement | null;
  if (owner && owner.getAttribute('data-canvas-kind') === 'element' && !owner.contains(node)) return owner;
  return control;
}

/** Returns how far (canvas px) the node must move down to clear `blocker`, or 0. */
export function clearanceBelow(nodeTop: number, blockerBottom: number, zoomPercent: number): number {
  const delta = (blockerBottom - nodeTop) / zoomFactor(zoomPercent);
  return delta > 0 ? Math.ceil(delta + GAP_PX) : 0;
}

export function keepNewElementOffFormControls(nodeId: string | null | undefined, placement: NewElementPlacement): void {
  if (!nodeId || typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') return;
  let moves = 0;
  let movedOffForm = false;

  const check = () => {
    const node = document.querySelector(`[data-canvas-node="${CSS.escape(nodeId)}"]`) as HTMLElement | null;
    const control = findCoveredFormControl(nodeId);
    // WS3D-05: besides form fields, keep the new element off any element or boxed
    // container already drawn on the page (e.g. a new Form dropped on the hero).
    const covered = !control && node ? findCoveredContent(node) : [];
    if (!control && !covered.length) {
      if (moves > 0) {
        toast(
          movedOffForm
            ? {
                title: 'Placed below the form',
                description: 'The new element would have covered a form field, so it was moved down. Press Ctrl+Z to put it back.',
              }
            : {
                title: 'Placed below existing content',
                description: 'The new element would have covered what is already there, so it was moved down. Press Ctrl+Z to put it back.',
              },
        );
      }
      return;
    }
    const position = placement.readPosition(nodeId);
    const blockerBottom = control && node ? blockerFor(control, node).getBoundingClientRect().bottom : lowestBottom(covered);
    const dy = node && blockerBottom !== null
      ? clearanceBelow(node.getBoundingClientRect().top, blockerBottom, placement.zoom)
      : 0;
    if (!node || !position || dy <= 0 || moves >= MAX_MOVES) {
      toast(
        control
          ? {
              title: 'This element covers a form field',
              description: 'Visitors may not be able to type in or press that field. Move it aside, or press Ctrl+Z to undo.',
            }
          : {
              title: 'This element overlaps other content',
              description: 'It also overlaps on the published site. Drag it to free space, or press Ctrl+Z to undo.',
            },
      );
      return;
    }
    if (control) movedOffForm = true;
    placement.writePosition(nodeId, { ...position, y: position.y + dy });
    moves += 1;
    nextFrame(check);
  };

  nextFrame(check);
}
