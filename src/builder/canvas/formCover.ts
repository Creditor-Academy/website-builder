import { toast } from '@/hooks/use-toast';

/** Form controls a visitor must be able to reach. */
export const FORM_CONTROL_SELECTOR =
  'input:not([type="hidden"]), select, textarea, button[type="submit"], [role="checkbox"], [role="radio"], [role="combobox"]';

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** True when two rectangles share more than `tolerance` px on both axes. */
export function rectsOverlap(a: Rect, b: Rect, tolerance = 2): boolean {
  const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return overlapX > tolerance && overlapY > tolerance;
}

/**
 * WS-QA-15 (WS-021): moving and resizing already snap away from siblings in the same
 * container, but an element can still land on a form field that sits in another container
 * or section. Returns the first form control (outside the moved node) that the node covers.
 */
export function findCoveredFormControl(nodeId: string, root: ParentNode = document): HTMLElement | null {
  const node = root.querySelector(`[data-canvas-node="${CSS.escape(nodeId)}"]`) as HTMLElement | null;
  if (!node) return null;
  if (node.matches(FORM_CONTROL_SELECTOR)) return null;
  const box = node.getBoundingClientRect();
  if (box.width <= 0 || box.height <= 0) return null;
  // Only the page being edited: editor panels outside the canvas have their own inputs.
  const scope = node.closest('[data-canvas-kind="page"]') as HTMLElement | null;
  if (!scope) return null;
  const controls = Array.from(scope.querySelectorAll(FORM_CONTROL_SELECTOR)) as HTMLElement[];
  for (const control of controls) {
    if (node.contains(control)) continue;
    const owner = control.closest('[data-canvas-node]') as HTMLElement | null;
    if (owner && (owner === node || owner.contains(node))) continue;
    const rect = control.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    if (rectsOverlap(box, rect)) return control;
  }
  return null;
}

let lastWarnedAt = 0;

/** After a move or resize lands, warn once if the element now covers a form field. */
export function warnIfCoveringFormControl(nodeIds: string[]): void {
  if (typeof window === 'undefined' || !nodeIds.length) return;
  window.requestAnimationFrame(() => {
    const covered = nodeIds.some((id) => findCoveredFormControl(id));
    if (!covered) return;
    const now = Date.now();
    if (now - lastWarnedAt < 1500) return;
    lastWarnedAt = now;
    toast({
      title: 'This element covers a form field',
      description: 'Visitors may not be able to type in or press that field. Move it aside, or press Ctrl+Z to undo.',
    });
  });
}
