import { describe, expect, it } from 'vitest';
import { uploadPercent, uploadProgressLabel, uploadSuccessToast, wasConvertedToWebp } from './uploadFeedback';

const png = { name: 'Team photo.png', type: 'image/png' };

describe('WS-020 upload feedback', () => {
  it('names the original file in the success toast', () => {
    expect(uploadSuccessToast(png, { url: 'https://cdn.example/a.png' }).title).toBe('Uploaded Team photo.png');
  });

  it('mentions WebP only when the server returned a WebP', () => {
    expect(wasConvertedToWebp(png, { url: 'https://cdn.example/a.webp' })).toBe(true);
    expect(wasConvertedToWebp(png, { url: 'https://cdn.example/a.webp?v=2' })).toBe(true);
    expect(wasConvertedToWebp(png, { url: 'https://cdn.example/a.png' })).toBe(false);
    expect(wasConvertedToWebp({ name: 'logo.svg', type: 'image/svg+xml' }, { url: 'https://cdn.example/logo.svg' })).toBe(false);
    expect(wasConvertedToWebp({ name: 'a.webp', type: 'image/webp' }, { url: 'https://cdn.example/a.webp' })).toBe(false);
    expect(uploadSuccessToast(png, { url: 'x.webp' }).description).toContain('WebP');
    expect(uploadSuccessToast(png, { url: 'x.png' }).description).not.toContain('WebP');
  });

  it('shows progress with the filename', () => {
    expect(uploadPercent(50, 200)).toBe(25);
    expect(uploadPercent(10, 0)).toBeNull();
    expect(uploadProgressLabel('a.png', 25)).toBe('Uploading a.png… 25%');
    expect(uploadProgressLabel('a.png', 100)).toBe('Optimizing a.png…');
    expect(uploadProgressLabel('a.png', null)).toBe('Uploading a.png…');
  });
});
