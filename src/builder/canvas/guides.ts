import { overlaySpaceFromElements, parentLocalToOverlay, rectToParentLocal } from './coordinates';
import type { Box, ResizeConfig, ResizeHandle } from './resize';

export interface GuideBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AlignmentGuide {
  axis: 'x' | 'y';
  position: number;
  type: 'left' | 'right' | 'center' | 'top' | 'bottom' | 'middle';
}

const SNAP_THRESHOLD = 8;
export const COLLISION_GAP = 12;

export type AlignMode = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

export function snapValue(value: number, targets: number[], threshold = SNAP_THRESHOLD): { value: number; snapped: number | null } {
  let best: number | null = null;
  let bestDist = threshold;
  for (const target of targets) {
    const dist = Math.abs(value - target);
    if (dist <= bestDist) {
      best = target;
      bestDist = dist;
    }
  }
  return { value: best == null ? value : best, snapped: best };
}

export function snapToGrid(value: number, grid = 8): number {
  return Math.round(value / grid) * grid;
}

export function boxesOverlap(a: Box, b: Box, gap = 0): boolean {
  return (
    a.x < b.x + b.width + gap - 1 &&
    b.x < a.x + a.width + gap - 1 &&
    a.y < b.y + b.height + gap - 1 &&
    b.y < a.y + a.height + gap - 1
  );
}

export function computeAlignmentGuides(
  moving: GuideBox,
  others: GuideBox[],
  container?: GuideBox,
  options?: { snapToGrid?: boolean; grid?: number }
): { x: number; y: number; guides: AlignmentGuide[] } {
  const guides: AlignmentGuide[] = [];
  const movingCenterX = moving.x + moving.width / 2;
  const movingCenterY = moving.y + moving.height / 2;
  const movingRight = moving.x + moving.width;
  const movingBottom = moving.y + moving.height;

  const xTargets: Array<{ value: number; type: AlignmentGuide['type'] }> = [];
  const yTargets: Array<{ value: number; type: AlignmentGuide['type'] }> = [];

  const addBox = (box: GuideBox) => {
    xTargets.push(
      { value: box.x, type: 'left' },
      { value: box.x + box.width, type: 'right' },
      { value: box.x + box.width / 2, type: 'center' }
    );
    yTargets.push(
      { value: box.y, type: 'top' },
      { value: box.y + box.height, type: 'bottom' },
      { value: box.y + box.height / 2, type: 'middle' }
    );
  };

  for (const box of others) {
    if (box.id === moving.id) continue;
    addBox(box);
  }
  if (container) addBox(container);

  let nextX = moving.x;
  let nextY = moving.y;

  const leftSnap = snapValue(moving.x, xTargets.filter((item) => item.type === 'left').map((item) => item.value));
  const rightSnap = snapValue(movingRight, xTargets.filter((item) => item.type === 'right').map((item) => item.value));
  const centerSnap = snapValue(movingCenterX, xTargets.filter((item) => item.type === 'center').map((item) => item.value));
  const topSnap = snapValue(moving.y, yTargets.filter((item) => item.type === 'top').map((item) => item.value));
  const bottomSnap = snapValue(movingBottom, yTargets.filter((item) => item.type === 'bottom').map((item) => item.value));
  const middleSnap = snapValue(movingCenterY, yTargets.filter((item) => item.type === 'middle').map((item) => item.value));

  if (centerSnap.snapped != null) {
    nextX = centerSnap.snapped - moving.width / 2;
    guides.push({ axis: 'x', position: centerSnap.snapped, type: 'center' });
  } else if (leftSnap.snapped != null) {
    nextX = leftSnap.snapped;
    guides.push({ axis: 'x', position: leftSnap.snapped, type: 'left' });
  } else if (rightSnap.snapped != null) {
    nextX = rightSnap.snapped - moving.width;
    guides.push({ axis: 'x', position: rightSnap.snapped, type: 'right' });
  }

  if (middleSnap.snapped != null) {
    nextY = middleSnap.snapped - moving.height / 2;
    guides.push({ axis: 'y', position: middleSnap.snapped, type: 'middle' });
  } else if (topSnap.snapped != null) {
    nextY = topSnap.snapped;
    guides.push({ axis: 'y', position: topSnap.snapped, type: 'top' });
  } else if (bottomSnap.snapped != null) {
    nextY = bottomSnap.snapped - moving.height;
    guides.push({ axis: 'y', position: bottomSnap.snapped, type: 'bottom' });
  }

  if (options?.snapToGrid && !guides.length) {
    nextX = snapToGrid(nextX, options.grid);
    nextY = snapToGrid(nextY, options.grid);
  }

  return { x: nextX, y: nextY, guides };
}

function clampToHorizontalBounds(x: number, width: number, boundsWidth: number): number {
  if (!Number.isFinite(boundsWidth) || boundsWidth <= 0) return Math.max(0, x);
  const maxX = Math.max(0, boundsWidth - width);
  return Math.max(0, Math.min(x, maxX));
}

/**
 * Snaps a free-positioned box to alignment guides and grid while guaranteeing it
 * stays within horizontal bounds (`[0, bounds.width]`, `y >= 0`) and never overlaps siblings.
 */
export function snapNonOverlappingBox(
  moving: GuideBox,
  siblings: GuideBox[],
  bounds: GuideBox,
  options?: { extraTargets?: GuideBox[]; gap?: number; grid?: number }
): { x: number; y: number; guides: AlignmentGuide[] } {
  const gap = options?.gap ?? COLLISION_GAP;
  const grid = options?.grid ?? 8;
  const blockers = siblings.filter((box) => box.id !== moving.id && box.width > 0 && box.height > 0);
  const guideTargets = options?.extraTargets ? [...blockers, ...options.extraTargets] : blockers;

  const initialX = clampToHorizontalBounds(moving.x, moving.width, bounds.width);
  const initialY = Math.max(0, moving.y);
  const aligned = computeAlignmentGuides(
    { ...moving, x: initialX, y: initialY },
    guideTargets,
    bounds,
    { snapToGrid: true, grid }
  );

  let x = clampToHorizontalBounds(aligned.x, moving.width, bounds.width);
  let y = Math.max(0, aligned.y);

  for (let pass = 0; pass < 16; pass++) {
    const collider = blockers.find((b) =>
      boxesOverlap({ x, y, width: moving.width, height: moving.height }, b, gap)
    );
    if (!collider) break;

    const candidates: Array<{ x: number; y: number; dist: number }> = [];
    const pushLeft = collider.x - moving.width - gap;
    if (pushLeft >= 0) {
      candidates.push({ x: pushLeft, y, dist: Math.abs(x - pushLeft) });
    }
    const pushRight = collider.x + collider.width + gap;
    if (bounds.width <= 0 || pushRight + moving.width <= bounds.width) {
      candidates.push({ x: pushRight, y, dist: Math.abs(pushRight - x) });
    }
    const pushUp = collider.y - moving.height - gap;
    if (pushUp >= 0) {
      candidates.push({ x, y: pushUp, dist: Math.abs(y - pushUp) });
    }
    const pushDown = collider.y + collider.height + gap;
    candidates.push({ x, y: pushDown, dist: Math.abs(pushDown - y) });

    // Pick shortest displacement that stays non-overlapping where possible
    candidates.sort((a, b) => a.dist - b.dist);
    const chosen =
      candidates.find(
        (cand) =>
          !blockers.some((other) =>
            boxesOverlap({ x: cand.x, y: cand.y, width: moving.width, height: moving.height }, other, gap)
          )
      ) || candidates[0];

    x = clampToHorizontalBounds(chosen.x, moving.width, bounds.width);
    y = Math.max(0, chosen.y);
  }

  x = Math.round(x);
  y = Math.round(y);

  const finalAligned = computeAlignmentGuides(
    { ...moving, x, y },
    guideTargets,
    bounds,
    { snapToGrid: false }
  );

  // Only keep alignment guides that still match the collision-free position closely
  const guides = finalAligned.guides.filter((guide) => {
    if (guide.axis === 'x') {
      return Math.abs(finalAligned.x - x) <= 1;
    }
    return Math.abs(finalAligned.y - y) <= 1;
  });

  return { x, y, guides };
}

/**
 * Clamps and snaps an active resize box against container bounds and sibling edges
 * so resizing can never push across canvas boundaries or overlap adjacent elements.
 */
export function snapAndClampResize(
  start: Box,
  candidate: Box,
  handle: ResizeHandle,
  siblings: GuideBox[],
  bounds: GuideBox,
  config: ResizeConfig,
  nodeId: string,
  extraTargets: GuideBox[] = []
): { box: Box; guides: AlignmentGuide[] } {
  const blockers = siblings.filter((b) => b.id !== nodeId && b.width > 0 && b.height > 0);
  const guideTargets = [...blockers, ...extraTargets, bounds];
  const guides: AlignmentGuide[] = [];
  const gap = 8;

  let x = candidate.x;
  let y = candidate.y;
  let width = Math.max(config.minWidth, candidate.width);
  let height = Math.max(config.minHeight, candidate.height);

  // Clamp to canvas left / top / right edges
  if (x < 0) {
    if (handle.includes('left')) {
      width = Math.max(config.minWidth, start.x + start.width);
    }
    x = 0;
  }
  if (y < 0) {
    if (handle.includes('top')) {
      height = Math.max(config.minHeight, start.y + start.height);
    }
    y = 0;
  }
  if (bounds.width > 0 && x + width > bounds.width) {
    width = Math.max(config.minWidth, bounds.width - x);
  }

  // Prevent growing over colliding siblings along each moved edge
  const fixedRight = start.x + start.width;
  const fixedBottom = start.y + start.height;

  for (const s of blockers) {
    const vOverlap = y < s.y + s.height + gap - 1 && s.y < y + height + gap - 1;
    if (vOverlap) {
      if (handle.includes('right') && s.x >= fixedRight - 2 && x + width > s.x - gap) {
        width = Math.max(config.minWidth, s.x - gap - x);
      }
      if (handle.includes('left') && s.x + s.width <= start.x + 2 && x < s.x + s.width + gap) {
        const clampedX = Math.min(fixedRight - config.minWidth, s.x + s.width + gap);
        x = Math.max(0, clampedX);
        width = Math.max(config.minWidth, fixedRight - x);
      }
    }

    const hOverlap = x < s.x + s.width + gap - 1 && s.x < x + width + gap - 1;
    if (hOverlap && !config.lockHeight) {
      if (handle.includes('bottom') && s.y >= fixedBottom - 2 && y + height > s.y - gap) {
        height = Math.max(config.minHeight, s.y - gap - y);
      }
      if (handle.includes('top') && s.y + s.height <= start.y + 2 && y < s.y + s.height + gap) {
        const clampedY = Math.min(fixedBottom - config.minHeight, s.y + s.height + gap);
        y = Math.max(0, clampedY);
        height = Math.max(config.minHeight, fixedBottom - y);
      }
    }
  }

  if (config.aspectRatio) {
    const ratio = start.width / Math.max(1, start.height);
    if (handle === 'top' || handle === 'bottom') {
      width = Math.max(config.minWidth, height * ratio);
      if (bounds.width > 0 && x + width > bounds.width) {
        width = Math.max(config.minWidth, bounds.width - x);
        height = Math.max(config.minHeight, width / ratio);
      }
    } else {
      height = Math.max(config.minHeight, width / ratio);
    }
    if (handle.includes('left')) x = fixedRight - width;
    if (handle.includes('top')) y = fixedBottom - height;
  }

  // Snap moved edges to sibling edges
  if (handle.includes('right')) {
    const edgeTargets = guideTargets.flatMap((b) => [b.x, b.x + b.width, b.x + b.width / 2]);
    const snapped = snapValue(x + width, edgeTargets);
    if (snapped.snapped != null && snapped.snapped - x >= config.minWidth && (bounds.width <= 0 || snapped.snapped <= bounds.width)) {
      const candBox = { x, y, width: snapped.snapped - x, height };
      if (!blockers.some((s) => boxesOverlap(candBox, s, gap - 1))) {
        width = snapped.snapped - x;
        guides.push({ axis: 'x', position: snapped.snapped, type: 'right' });
      }
    }
  } else if (handle.includes('left')) {
    const edgeTargets = guideTargets.flatMap((b) => [b.x, b.x + b.width, b.x + b.width / 2]);
    const snapped = snapValue(x, edgeTargets);
    if (snapped.snapped != null && snapped.snapped >= 0 && fixedRight - snapped.snapped >= config.minWidth) {
      const candBox = { x: snapped.snapped, y, width: fixedRight - snapped.snapped, height };
      if (!blockers.some((s) => boxesOverlap(candBox, s, gap - 1))) {
        x = snapped.snapped;
        width = fixedRight - x;
        guides.push({ axis: 'x', position: snapped.snapped, type: 'left' });
      }
    }
  }

  if (handle.includes('bottom') && !config.lockHeight) {
    const edgeTargets = guideTargets.flatMap((b) => [b.y, b.y + b.height, b.y + b.height / 2]);
    const snapped = snapValue(y + height, edgeTargets);
    if (snapped.snapped != null && snapped.snapped - y >= config.minHeight) {
      const candBox = { x, y, width, height: snapped.snapped - y };
      if (!blockers.some((s) => boxesOverlap(candBox, s, gap - 1))) {
        height = snapped.snapped - y;
        guides.push({ axis: 'y', position: snapped.snapped, type: 'bottom' });
      }
    }
  } else if (handle.includes('top') && !config.lockHeight) {
    const edgeTargets = guideTargets.flatMap((b) => [b.y, b.y + b.height, b.y + b.height / 2]);
    const snapped = snapValue(y, edgeTargets);
    if (snapped.snapped != null && snapped.snapped >= 0 && fixedBottom - snapped.snapped >= config.minHeight) {
      const candBox = { x, y: snapped.snapped, width, height: fixedBottom - snapped.snapped };
      if (!blockers.some((s) => boxesOverlap(candBox, s, gap - 1))) {
        y = snapped.snapped;
        height = fixedBottom - y;
        guides.push({ axis: 'y', position: snapped.snapped, type: 'top' });
      }
    }
  }

  return {
    box: { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) },
    guides,
  };
}

/**
 * Nudges a free-positioned box by `(dx, dy)` while staying within container bounds
 * and never overlapping sibling elements.
 */
export function nudgeNonOverlappingBox(
  moving: GuideBox,
  dx: number,
  dy: number,
  siblings: GuideBox[],
  bounds: GuideBox,
  gap = COLLISION_GAP
): { x: number; y: number } {
  const blockers = siblings.filter((b) => b.id !== moving.id && b.width > 0 && b.height > 0);
  const clampedX = Math.round(clampToHorizontalBounds(moving.x + dx, moving.width, bounds.width));
  const clampedY = Math.round(Math.max(0, moving.y + dy));

  const collidesAt = (x: number, y: number) =>
    blockers.find((b) => boxesOverlap({ x, y, width: moving.width, height: moving.height }, b, gap));

  const collider = collidesAt(clampedX, clampedY);
  if (!collider) {
    return { x: clampedX, y: clampedY };
  }

  // Try stopping flush against the collider edge on a larger shift (e.g. Shift+Arrow 10px step),
  // or jumping past the collider along the pressed direction when clear.
  const candidates: Array<{ x: number; y: number }> = [];
  if (dx > 0) {
    candidates.push(
      { x: Math.round(clampToHorizontalBounds(collider.x - moving.width - gap, moving.width, bounds.width)), y: clampedY },
      { x: Math.round(clampToHorizontalBounds(collider.x + collider.width + gap, moving.width, bounds.width)), y: clampedY }
    );
  } else if (dx < 0) {
    candidates.push(
      { x: Math.round(clampToHorizontalBounds(collider.x + collider.width + gap, moving.width, bounds.width)), y: clampedY },
      { x: Math.round(clampToHorizontalBounds(collider.x - moving.width - gap, moving.width, bounds.width)), y: clampedY }
    );
  }
  if (dy > 0) {
    candidates.push(
      { x: clampedX, y: Math.round(Math.max(0, collider.y - moving.height - gap)) },
      { x: clampedX, y: Math.round(Math.max(0, collider.y + collider.height + gap)) }
    );
  } else if (dy < 0) {
    candidates.push(
      { x: clampedX, y: Math.round(Math.max(0, collider.y + collider.height + gap)) },
      { x: clampedX, y: Math.round(Math.max(0, collider.y - moving.height - gap)) }
    );
  }

  for (const cand of candidates) {
    if (!collidesAt(cand.x, cand.y)) {
      return cand;
    }
  }

  return {
    x: Math.round(clampToHorizontalBounds(moving.x, moving.width, bounds.width)),
    y: Math.round(Math.max(0, moving.y)),
  };
}

/**
 * Aligns multi-selected boxes along an axis while keeping all aligned elements inside bounds
 * and pushing cross-axis positions apart so aligned elements never stack on top of each other.
 */
export function alignBoxesNonOverlapping(
  boxes: GuideBox[],
  mode: AlignMode,
  siblings: GuideBox[],
  bounds: GuideBox,
  gap = COLLISION_GAP
): Array<{ id: string; x: number; y: number }> {
  if (boxes.length < 2) {
    return boxes.map((b) => ({ id: b.id, x: b.x, y: b.y }));
  }

  const minX = Math.min(...boxes.map((b) => b.x));
  const maxRight = Math.max(...boxes.map((b) => b.x + b.width));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxBottom = Math.max(...boxes.map((b) => b.y + b.height));
  const centerX = (minX + maxRight) / 2;
  const middleY = (minY + maxBottom) / 2;

  const isHorizontalAlign = mode === 'left' || mode === 'center' || mode === 'right';
  const sorted = [...boxes].sort((a, b) =>
    isHorizontalAlign ? a.y - b.y || a.x - b.x : a.x - b.x || a.y - b.y
  );

  const selectedIds = new Set(boxes.map((b) => b.id));
  const placed: GuideBox[] = siblings.filter((b) => !selectedIds.has(b.id) && b.width > 0 && b.height > 0);
  const results = new Map<string, { id: string; x: number; y: number }>();

  for (const box of sorted) {
    let x = box.x;
    let y = box.y;
    if (mode === 'left') x = minX;
    if (mode === 'center') x = centerX - box.width / 2;
    if (mode === 'right') x = maxRight - box.width;
    if (mode === 'top') y = minY;
    if (mode === 'middle') y = middleY - box.height / 2;
    if (mode === 'bottom') y = maxBottom - box.height;

    x = clampToHorizontalBounds(x, box.width, bounds.width);
    y = Math.max(0, y);

    for (let pass = 0; pass < 32; pass++) {
      const collider = placed.find((other) =>
        boxesOverlap({ x, y, width: box.width, height: box.height }, other, gap)
      );
      if (!collider) break;

      if (isHorizontalAlign) {
        y = collider.y + collider.height + gap;
      } else {
        const pushRight = collider.x + collider.width + gap;
        if (bounds.width <= 0 || pushRight + box.width <= bounds.width) {
          x = pushRight;
        } else {
          // If out of horizontal room, step down cleanly below the colliding row
          y = collider.y + collider.height + gap;
        }
      }
    }

    const finalX = Math.round(clampToHorizontalBounds(x, box.width, bounds.width));
    const finalY = Math.round(Math.max(0, y));
    placed.push({ id: box.id, x: finalX, y: finalY, width: box.width, height: box.height });
    results.set(box.id, { id: box.id, x: finalX, y: finalY });
  }

  return boxes.map((b) => results.get(b.id) || { id: b.id, x: b.x, y: b.y });
}

export interface SnapDomContext {
  siblings: GuideBox[];
  parentBox: GuideBox;
  pageBox: GuideBox | null;
  toOverlayGuides: (guides: AlignmentGuide[]) => AlignmentGuide[];
}

export function collectSnapDomContext(
  parent: HTMLElement,
  nodeKind: string,
  excludeIds: string[],
  movingEl: HTMLElement | null,
  overlayEl: HTMLElement | null,
  zoom: number
): SnapDomContext {
  const excluded = new Set(excludeIds);
  const siblings: GuideBox[] = Array.from(parent.querySelectorAll(`[data-canvas-kind="${nodeKind}"]`))
    .filter((child) => {
      const el = child as HTMLElement;
      const cid = el.dataset.canvasNode || '';
      if (excluded.has(cid)) return false;
      if (movingEl && (movingEl.contains(el) || el.contains(movingEl))) return false;
      return true;
    })
    .map((child) => {
      const el = child as HTMLElement;
      return {
        id: el.dataset.canvasNode || '',
        x: el.offsetLeft,
        y: el.offsetTop,
        width: el.offsetWidth,
        height: el.offsetHeight,
      };
    });

  const parentBox: GuideBox = {
    id: parent.dataset.canvasNode || 'parent',
    x: 0,
    y: 0,
    width: parent.clientWidth,
    height: parent.clientHeight,
  };

  const pageRoot = document.getElementById('canvas-root');
  const space = overlayEl ? overlaySpaceFromElements(parent, overlayEl) : null;
  const pageBox =
    pageRoot && space
      ? { id: 'canvas-root', ...rectToParentLocal(pageRoot.getBoundingClientRect(), space.parent) }
      : null;

  const toOverlayGuides = (guides: AlignmentGuide[]): AlignmentGuide[] =>
    space
      ? guides.map((guide) => ({
          ...guide,
          position: parentLocalToOverlay(guide.position, guide.axis, space),
        }))
      : guides.map((guide) => ({
          ...guide,
          position: guide.position * ((zoom || 100) / 100),
        }));

  return { siblings, parentBox, pageBox, toOverlayGuides };
}
