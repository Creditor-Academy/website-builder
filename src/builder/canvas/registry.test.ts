import { describe, expect, it } from 'vitest';
import { ELEMENT_REGISTRY, getElementDefinition, nodeAcceptsChild } from './registry';
import { boxesOverlap, computeAlignmentGuides, snapAndClampResize, snapNonOverlappingBox, snapToGrid } from './guides';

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
});
