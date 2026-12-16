import { describe, expect, it } from 'vitest';
import { ASSET_DRAG_MIME, assetFitsElement, isAssetDrag, readAssetDrag, replacedSourceContent, writeAssetDrag } from './assetDrop';
function fakeTransfer() { const d = new Map<string,string>(); return { setData: (k: string, v: string) => { d.set(k, v); }, getData: (k: string) => d.get(k) || '', get types() { return [...d.keys()]; } } as any; }

describe('assetDrop (WS-008)', () => {
it('round trip', () => {
  const t = fakeTransfer();
  writeAssetDrag(t, { id: 'a1', name: 'hero.webp', url: 'https://cdn.example.com/hero.webp', type: 'image' });
  expect(isAssetDrag(t)).toBe(true);
  expect(readAssetDrag(t)).toEqual({ id: 'a1', name: 'hero.webp', url: 'https://cdn.example.com/hero.webp', type: 'image' });
  expect(t.getData('text/uri-list')).toBe('https://cdn.example.com/hero.webp');
});
it('rejects unsafe or foreign payloads', () => {
  const t = fakeTransfer();
  t.setData(ASSET_DRAG_MIME, JSON.stringify({ url: 'javascript:alert(1)', type: 'image' }));
  expect(readAssetDrag(t)).toBe(null);
  const u = fakeTransfer(); u.setData('text/plain', 'x');
  expect(isAssetDrag(u)).toBe(false); expect(readAssetDrag(u)).toBe(null);
  const v = fakeTransfer(); v.setData(ASSET_DRAG_MIME, '{bad');
  expect(readAssetDrag(v)).toBe(null);
});
it('fits and content', () => {
  expect(assetFitsElement('image', 'image')).toBe(true);
  expect(assetFitsElement('image', 'video')).toBe(false);
  expect(assetFitsElement('video', 'video')).toBe(true);
  expect(replacedSourceContent({ src: 'old', alt: 'A dog' }, { url: 'new' })).toEqual({ src: 'new', alt: 'A dog' });
});

});
