import { describe, expect, it } from 'vitest';
import { findCoveredFormControl, rectsOverlap } from './formCover';

function setRect(el: Element, left: number, top: number, width: number, height: number) {
  (el as HTMLElement).getBoundingClientRect = () =>
    ({ left, top, right: left + width, bottom: top + height, width, height, x: left, y: top, toJSON() {} }) as DOMRect;
}

describe('WS-QA-15: warn when an element covers a form field', () => {
  it('counts only a real overlap, not touching edges', () => {
    expect(rectsOverlap({ left: 0, top: 0, right: 100, bottom: 50 }, { left: 100, top: 0, right: 200, bottom: 50 })).toBe(false);
    expect(rectsOverlap({ left: 0, top: 0, right: 100, bottom: 50 }, { left: 80, top: 10, right: 200, bottom: 60 })).toBe(true);
  });

  it('finds a field in another container that the moved element covers', () => {
    document.body.innerHTML = `
      <div data-canvas-node="page-1" data-canvas-kind="page">
        <div data-canvas-node="form-box"><input id="email" /></div>
        <div data-canvas-node="banner"></div>
        <div data-canvas-node="far"></div>
      </div>`;
    setRect(document.getElementById('email')!, 40, 400, 300, 40);
    setRect(document.querySelector('[data-canvas-node="banner"]')!, 0, 380, 600, 120);
    setRect(document.querySelector('[data-canvas-node="far"]')!, 0, 0, 600, 120);
    expect(findCoveredFormControl('banner')?.id).toBe('email');
    expect(findCoveredFormControl('far')).toBeNull();
  });

  it('ignores the form element itself and fields outside the page', () => {
    document.body.innerHTML = `
      <input id="panel-field" />
      <div data-canvas-node="page-1" data-canvas-kind="page">
        <div data-canvas-node="form-box"><input id="email" /></div>
      </div>`;
    setRect(document.getElementById('panel-field')!, 0, 0, 300, 40);
    setRect(document.getElementById('email')!, 0, 0, 300, 40);
    setRect(document.querySelector('[data-canvas-node="form-box"]')!, 0, 0, 400, 200);
    expect(findCoveredFormControl('form-box')).toBeNull();
  });
});
