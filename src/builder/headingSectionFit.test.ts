import { describe, expect, it } from 'vitest';
import { createCanvasSection } from './defaults';
import { addElementToPage, insertElementFitting } from './documentOps';
import { createHeadingElement } from './defaults';
import { growSurfacesToFit } from './freeMove';

const minH = (value: unknown) => parseFloat(String(value ?? 0));

describe('WS-006: a new Heading gets a section sized to its content', () => {
  it('shrinks an empty (non-placeholder) section when a Heading is added to a page', () => {
    const empty = createCanvasSection('p-1', 0);
    expect(empty.properties?.placeholder).toBeFalsy();
    const { sections, selectKind } = addElementToPage({ id: 'p-1', sections: [empty] }, null, 'text', 'heading');
    expect(selectKind).toBe('element');
    expect(sections).toHaveLength(1);
    expect(minH(sections[0].styles.minHeight)).toBeLessThan(400);
    expect(minH(sections[0].children[0].styles.minHeight)).toBeLessThan(400);
    expect(sections[0].properties?.placeholder).toBeFalsy();
  });

  it('shrinks the section when the Heading is added with the empty section selected', () => {
    const empty = createCanvasSection('p-1', 0);
    const { sections } = addElementToPage({ id: 'p-1', sections: [empty] }, empty.id, 'text', 'heading');
    expect(minH(sections[0].styles.minHeight)).toBeLessThan(400);
  });

  it('leaves sections that already have content at their size', () => {
    const section = createCanvasSection('p-1', 0);
    const container = section.children[0];
    container.children = [createHeadingElement(container.id, 0)];
    const before = minH(section.styles.minHeight);
    const next = growSurfacesToFit(
      insertElementFitting([section], container.id, createHeadingElement(container.id, 1))
    );
    expect(minH(next[0].styles.minHeight)).toBeGreaterThanOrEqual(before);
  });
});
