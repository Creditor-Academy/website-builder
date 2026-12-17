// WS-009: images must not ship with a generic alt like "Image". An image either
// has a real description, or the user marks it decorative (alt="" on purpose).

export const ALT_TEXT_PROMPT = 'Describe this image for screen readers, or mark it as decorative.';

const GENERIC_ALT = /^(image|img|photo|picture|placeholder|gallery image)(\s*\d+)?$/i;

/** True for empty-looking or placeholder alt text that tells a screen reader nothing. */
export function isGenericAlt(alt: unknown): boolean {
  const text = typeof alt === 'string' ? alt.trim() : '';
  return text === '' || GENERIC_ALT.test(text);
}

/** The alt text to render: the user's description, or '' when it is missing or generic. */
export function cleanAltText(alt: unknown): string {
  return isGenericAlt(alt) ? '' : String(alt).trim();
}

export type AltTextStatus = 'described' | 'decorative' | 'missing';

export function altTextStatus(content: { alt?: unknown; decorative?: unknown } | undefined): AltTextStatus {
  if (content?.decorative === true) return 'decorative';
  return isGenericAlt(content?.alt) ? 'missing' : 'described';
}

/** Props for an <img>: decorative images get alt="" and are hidden from assistive tech. */
export function imageAltProps(content: { alt?: unknown; decorative?: unknown } | undefined): { alt: string; role?: 'presentation' } {
  if (content?.decorative === true) return { alt: '', role: 'presentation' };
  return { alt: cleanAltText(content?.alt) };
}
