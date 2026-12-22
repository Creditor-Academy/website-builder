/**
 * @vitest-environment happy-dom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearanceBelow, keepNewElementOffFormControls } from './placeOffForm';

const { mockToast } = vi.hoisted(() => ({ mockToast: vi.fn() }));
vi.mock('@/hooks/use-toast', () => ({ toast: mockToast }));

function setRect(el: Element, left: number, top: number, width: number, height: number) {
  (el as HTMLElement).getBoundingClientRect = () =>
    ({ left, top, right: left + width, bottom: top + height, width, height, x: left, y: top, toJSON() {} }) as DOMRect;
}

describe('WS-QA-15 (WS-NEW-03): a new element does not land on a form field', () => {
  beforeEach(() => {
    mockToast.mockReset();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: FrameRequestCallback) => {
      cb(0);
      return 0;
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('measures the move in canvas pixels at the current zoom', () => {
    expect(clearanceBelow(400, 500, 100)).toBe(116);
    expect(clearanceBelow(400, 500, 50)).toBe(216);
    expect(clearanceBelow(600, 500, 100)).toBe(0);
  });

  it('moves a new video below the form it covers and says so', () => {
    document.body.innerHTML = `
      <div data-canvas-node="page-1" data-canvas-kind="page">
        <div data-canvas-node="form-1" data-canvas-kind="element"><button type="submit" id="send">Send</button></div>
        <div data-canvas-node="video-1" data-canvas-kind="element"></div>
      </div>`;
    const form = document.querySelector('[data-canvas-node="form-1"]')!;
    const video = document.querySelector('[data-canvas-node="video-1"]')!;
    setRect(form, 0, 300, 600, 300);
    setRect(document.getElementById('send')!, 20, 540, 120, 44);
    setRect(video, 0, 400, 560, 315);

    let position = { x: 0, y: 400 };
    const writePosition = vi.fn((_id: string, next: { x: number; y: number }) => {
      position = next;
      setRect(video, 0, next.y, 560, 315);
    });
    keepNewElementOffFormControls('video-1', { zoom: 100, readPosition: () => position, writePosition });

    expect(writePosition).toHaveBeenCalledTimes(1);
    expect(position.y).toBe(616);
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Placed below the form' }));
  });

  it('only warns when the element cannot be moved (not free-positioned or locked)', () => {
    document.body.innerHTML = `
      <div data-canvas-node="page-1" data-canvas-kind="page">
        <div data-canvas-node="form-1" data-canvas-kind="element"><input id="email" /></div>
        <div data-canvas-node="img-1" data-canvas-kind="element"></div>
      </div>`;
    setRect(document.querySelector('[data-canvas-node="form-1"]')!, 0, 0, 400, 200);
    setRect(document.getElementById('email')!, 20, 40, 300, 40);
    setRect(document.querySelector('[data-canvas-node="img-1"]')!, 0, 20, 400, 100);
    const writePosition = vi.fn();
    keepNewElementOffFormControls('img-1', { zoom: 100, readPosition: () => null, writePosition });
    expect(writePosition).not.toHaveBeenCalled();
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'This element covers a form field' }));
  });

  it('does nothing when the new element is clear of every field', () => {
    document.body.innerHTML = `
      <div data-canvas-node="page-1" data-canvas-kind="page">
        <div data-canvas-node="form-1" data-canvas-kind="element"><input id="email" /></div>
        <div data-canvas-node="txt-1" data-canvas-kind="element"></div>
      </div>`;
    setRect(document.getElementById('email')!, 20, 40, 300, 40);
    setRect(document.querySelector('[data-canvas-node="txt-1"]')!, 0, 400, 400, 60);
    const writePosition = vi.fn();
    keepNewElementOffFormControls('txt-1', { zoom: 100, readPosition: () => ({ x: 0, y: 400 }), writePosition });
    expect(writePosition).not.toHaveBeenCalled();
    expect(mockToast).not.toHaveBeenCalled();
  });
  it('WS3D-05: moves a new form below the hero content it lands on', () => {
    document.body.innerHTML = `
      <div data-canvas-node="page-1" data-canvas-kind="page">
        <div data-canvas-node="sec-1" data-canvas-kind="container" data-canvas-surface="true">
          <div data-canvas-node="hero-h1" data-canvas-kind="element"></div>
          <div data-canvas-node="hero-img" data-canvas-kind="element"></div>
          <div data-canvas-node="form-new" data-canvas-kind="element"></div>
        </div>
      </div>`;
    setRect(document.querySelector('[data-canvas-node="sec-1"]')!, 0, 0, 1200, 900);
    setRect(document.querySelector('[data-canvas-node="hero-h1"]')!, 64, 64, 640, 120);
    setRect(document.querySelector('[data-canvas-node="hero-img"]')!, 64, 200, 480, 360);
    const form = document.querySelector('[data-canvas-node="form-new"]')!;
    setRect(form, 64, 150, 480, 440);

    let position = { x: 64, y: 150 };
    const writePosition = vi.fn((_id: string, next: { x: number; y: number }) => {
      position = next;
      setRect(form, 64, next.y, 480, 440);
    });
    keepNewElementOffFormControls('form-new', { zoom: 100, readPosition: () => position, writePosition });

    expect(writePosition).toHaveBeenCalledTimes(1);
    expect(position.y).toBe(150 + (560 - 150) + 16);
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Placed below existing content' }));
  });

  it('WS3D-05: leaves a new element alone when it is dropped in free space beside content', () => {
    document.body.innerHTML = `
      <div data-canvas-node="page-1" data-canvas-kind="page">
        <div data-canvas-node="hero-h1" data-canvas-kind="element"></div>
        <div data-canvas-node="btn-new" data-canvas-kind="element"></div>
      </div>`;
    setRect(document.querySelector('[data-canvas-node="hero-h1"]')!, 64, 64, 500, 120);
    setRect(document.querySelector('[data-canvas-node="btn-new"]')!, 700, 64, 180, 44);
    const writePosition = vi.fn();
    keepNewElementOffFormControls('btn-new', { zoom: 100, readPosition: () => ({ x: 700, y: 64 }), writePosition });
    expect(writePosition).not.toHaveBeenCalled();
    expect(mockToast).not.toHaveBeenCalled();
  });
});
