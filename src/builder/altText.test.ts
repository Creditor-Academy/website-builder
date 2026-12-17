import { describe, expect, it } from 'vitest';
import { altTextStatus, cleanAltText, imageAltProps, isGenericAlt } from './altText';

describe('WS-009 alt text', () => {
  it('treats empty and placeholder alts as generic', () => {
    for (const alt of ['', '  ', 'Image', 'image', 'Gallery image', 'Gallery image 2', 'Photo', undefined, null]) {
      expect(isGenericAlt(alt)).toBe(true);
    }
    expect(isGenericAlt('Team at the 2026 offsite')).toBe(false);
    expect(isGenericAlt('Image of a red bike')).toBe(false);
  });

  it('never renders the generic "Image" alt', () => {
    expect(cleanAltText('Image')).toBe('');
    expect(cleanAltText(' Red bike ')).toBe('Red bike');
  });

  it('reports whether an image needs a description', () => {
    expect(altTextStatus({ alt: 'Image' })).toBe('missing');
    expect(altTextStatus({ alt: '' })).toBe('missing');
    expect(altTextStatus({ alt: '', decorative: true })).toBe('decorative');
    expect(altTextStatus({ alt: 'Red bike' })).toBe('described');
  });

  it('gives decorative images an empty alt and presentation role', () => {
    expect(imageAltProps({ alt: 'Red bike', decorative: true })).toEqual({ alt: '', role: 'presentation' });
    expect(imageAltProps({ alt: 'Image' })).toEqual({ alt: '' });
  });
});
