/**
 * @vitest-environment jsdom
 */
import { describe, it, expect } from 'vitest';
import { sanitizeBlogHTML, sanitizeHTML } from '@/utils/sanitize';

describe('sanitizeHTML', () => {
  it('strips script tags', () => {
    const result = sanitizeHTML('<p>Hi</p><script>alert("xss")</script>');
    expect(result).toBe('<p>Hi</p>');
  });

  it('keeps safe HTML', () => {
    const result = sanitizeHTML('<b>Bold</b> <a href="https://example.com">link</a>');
    expect(result).toContain('<b>Bold</b>');
    expect(result).toContain('<a');
  });

  it('strips event handlers', () => {
    const result = sanitizeHTML('<img src="x" onerror="alert(1)">');
    expect(result).not.toContain('onerror');
  });

  it('handles empty input', () => {
    expect(sanitizeHTML('')).toBe('');
  });
});

describe('sanitizeBlogHTML', () => {
  it('keeps the formatting a published post keeps', () => {
    const html = '<h2>Title</h2><p><b>Bold</b> <a href="https://example.com">link</a></p><ul><li>One</li></ul>';
    expect(sanitizeBlogHTML(html)).toBe(html);
  });

  it('drops scripts, handlers, embeds and unsafe links', () => {
    const result = sanitizeBlogHTML(
      '<script>alert(1)</script><iframe src="https://example.com"></iframe><p onclick="x()">Hi <a href="javascript:x()">a</a></p>',
    );
    expect(result).toBe('<p>Hi <a>a</a></p>');
  });

  it('drops styles and images the published page would not show', () => {
    expect(sanitizeBlogHTML('<p style="font-size:40px; font-weight:bold">Hi</p>')).toBe('<p style="font-weight:bold">Hi</p>');
    expect(sanitizeBlogHTML('<img src="data:image/png;base64,AAAA">')).toBe('');
  });
});
