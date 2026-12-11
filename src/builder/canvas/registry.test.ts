import { describe, expect, it } from 'vitest';
import { ELEMENT_REGISTRY, getElementDefinition, nodeAcceptsChild } from './registry';
import {
  alignBoxesNonOverlapping,
  boxesOverlap,
  computeAlignmentGuides,
  nudgeNonOverlappingBox,
  snapAndClampResize,
  snapNonOverlappingBox,
  snapToGrid,
} from './guides';

describe('element registry', () => {
  it('defines core elements and parent rules', () => {
    expect(ELEMENT_REGISTRY.text.allowedParents).toContain('container');
    expect(ELEMENT_REGISTRY.image.resizable).toBe(true);
    expect(getElementDefinition('heading').inlineEditable).toBe(true);
    expect(nodeAcceptsChild('container')).toBe(true);
    expect(nodeAcceptsChild('element')).toBe(false);
  });
});

describe('alignment guides', () => {
  it('snaps a free-position box to a sibling center and grid', () => {
    const result = computeAlignmentGuides(
      { id: 'a', x: 82, y: 4, width: 40, height: 20 },
      [{ id: 'b', x: 0, y: 0, width: 200, height: 20 }]
    );
    expect(result.x).toBe(80);
    expect(result.guides.some((guide) => guide.type === 'center')).toBe(true);
    expect(snapToGrid(13, 8)).toBe(16);
  });

  it('prevents dragged boxes from overlapping siblings and keeps them inside horizontal bounds', () => {
    const sibling = { id: 'b', x: 64, y: 64, width: 320, height: 120 };
    const bounds = { id: 'page', x: 0, y: 0, width: 1280, height: 800 };
    const result = snapNonOverlappingBox(
      { id: 'a', x: 100, y: 90, width: 240, height: 100 },
      [sibling],
      bounds
    );
    expect(boxesOverlap({ x: result.x, y: result.y, width: 240, height: 100 }, sibling, 4)).toBe(false);

    const clamped = snapNonOverlappingBox(
      { id: 'c', x: 1200, y: -40, width: 240, height: 80 },
      [],
      bounds
    );
    expect(clamped.x).toBeLessThanOrEqual(bounds.width - 240);
    expect(clamped.y).toBeGreaterThanOrEqual(0);
  });

  it('clamps resize edges before colliding with siblings and emits alignment guides', () => {
    const sibling = { id: 'b', x: 400, y: 64, width: 200, height: 120 };
    const start = { x: 64, y: 64, width: 240, height: 80 };
    const bounds = { id: 'page', x: 0, y: 0, width: 1280, height: 800 };
    const res = snapAndClampResize(
      start,
      { x: 64, y: 64, width: 420, height: 80 },
      'right',
      [sibling],
      bounds,
      { handles: ['right'], aspectRatio: false, minWidth: 40, minHeight: 24 },
      'a'
    );
    expect(res.box.x + res.box.width).toBeLessThan(sibling.x);
    expect(boxesOverlap(res.box, sibling)).toBe(false);
  });

  it('prevents keyboard arrow nudging from leaving bounds or overlapping siblings', () => {
    const sibling = { id: 'b', x: 300, y: 64, width: 200, height: 100 };
    const bounds = { id: 'page', x: 0, y: 0, width: 1280, height: 800 };
    const nudgedLeft = nudgeNonOverlappingBox(
      { id: 'a', x: 4, y: 8, width: 120, height: 48 },
      -10,
      -20,
      [],
      bounds
    );
    expect(nudgedLeft).toEqual({ x: 0, y: 0 });

    const nudgedRight = nudgeNonOverlappingBox(
      { id: 'a', x: 180, y: 64, width: 100, height: 80 },
      40,
      0,
      [sibling],
      bounds
    );
    expect(boxesOverlap({ x: nudgedRight.x, y: nudgedRight.y, width: 100, height: 80 }, sibling, 4)).toBe(false);
  });

  it('aligns multiple selected boxes without stacking them on top of each other', () => {
    const bounds = { id: 'page', x: 0, y: 0, width: 1280, height: 800 };
    const alignedLeft = alignBoxesNonOverlapping(
      [
        { id: 'a', x: 64, y: 100, width: 200, height: 60 },
        { id: 'b', x: 340, y: 100, width: 200, height: 60 },
      ],
      'left',
      [],
      bounds
    );
    const first = { ...alignedLeft[0], width: 200, height: 60 };
    const second = { ...alignedLeft[1], width: 200, height: 60 };
    expect(first.x).toBe(64);
    expect(second.x).toBe(64);
    expect(boxesOverlap(first, second, 4)).toBe(false);

    const alignedTop = alignBoxesNonOverlapping(
      [
        { id: 'c', x: 64, y: 80, width: 180, height: 60 },
        { id: 'd', x: 64, y: 220, width: 180, height: 60 },
      ],
      'top',
      [],
      bounds
    );
    expect(alignedTop[0].y).toBe(80);
    expect(alignedTop[1].y).toBe(80);
    expect(
      boxesOverlap(
        { ...alignedTop[0], width: 180, height: 60 },
        { ...alignedTop[1], width: 180, height: 60 },
        4
      )
    ).toBe(false);
  });
});
