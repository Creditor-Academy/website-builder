import { rectsOverlap } from './formCover';

/**
 * WS3D-05 (part 1): a newly added element could land on top of what is already on the
 * page (for example a new Form over the hero heading and image), because placement uses
 * estimated heights and only looks at free-positioned siblings in the same container.
 * This looks at what is really drawn: the other canvas elements and boxed containers on
 * the page, and returns the ones the new node covers.
 */
const BLOCK_SELECTOR = '[data-canvas-kind="element"], [data-canvas-kind="container"]:not([data-canvas-surface])';

/** Overlap must be bigger than this on both axes to count (ignores touching edges). */
const OVERLAP_TOLERANCE_PX = 4;

export function findCoveredContent(node: HTMLElement): HTMLElement[] {
  const box = node.getBoundingClientRect();
  if (box.width <= 0 || box.height <= 0) return [];
  const scope = node.closest('[data-canvas-kind="page"]') as HTMLElement | null;
  if (!scope) return [];

  const covered: HTMLElement[] = [];
  const blocks = Array.from(scope.querySelectorAll(BLOCK_SELECTOR)) as HTMLElement[];
  for (const block of blocks) {
    // Skip the node itself, anything inside it, and the containers that hold it.
    if (block === node || node.contains(block) || block.contains(node)) continue;
    if (block.closest('[data-canvas-kind="navbar"], [data-canvas-kind="footer"]')) continue;
    // An element inside a boxed container is checked through the container's own box.
    const holder = block.parentElement?.closest(BLOCK_SELECTOR) as HTMLElement | null;
    if (holder && holder !== node && !holder.contains(node)) continue;
    const rect = block.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    if (rectsOverlap(box, rect, OVERLAP_TOLERANCE_PX)) covered.push(block);
  }
  return covered;
}

/** The lowest bottom edge (screen px) of the given blocks, or null when there are none. */
export function lowestBottom(blocks: HTMLElement[]): number | null {
  let bottom: number | null = null;
  for (const block of blocks) {
    const b = block.getBoundingClientRect().bottom;
    if (bottom === null || b > bottom) bottom = b;
  }
  return bottom;
}
