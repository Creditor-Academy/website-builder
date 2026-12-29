const GA4_ID_PATTERN = /^G-[A-Z0-9]{6,15}$/;
const GTM_ID_PATTERN = /^GTM-[A-Z0-9]{4,12}$/;
export const MAX_CUSTOM_HEAD_LENGTH = 10_000;

export function normalizeTrackingId(value: string): string {
  return value.trim().toUpperCase();
}

export function validateGaMeasurementId(value: string): string | null {
  const normalized = normalizeTrackingId(value);
  if (!normalized) return null;
  if (!GA4_ID_PATTERN.test(normalized)) {
    return 'Enter a valid GA4 Measurement ID (e.g. G-XXXXXXXXXX).';
  }
  return null;
}

export function validateGtmContainerId(value: string): string | null {
  const normalized = normalizeTrackingId(value);
  if (!normalized) return null;
  if (!GTM_ID_PATTERN.test(normalized)) {
    return 'Enter a valid GTM Container ID (e.g. GTM-XXXXXXX).';
  }
  return null;
}

export function validateCustomHeadCode(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > MAX_CUSTOM_HEAD_LENGTH) {
    return `Custom head code must be ${MAX_CUSTOM_HEAD_LENGTH.toLocaleString()} characters or fewer.`;
  }
  if (/<\/?(html|body|head)\b/i.test(trimmed)) {
    return 'Do not include <html>, <head>, or <body> wrapper tags.';
  }
  if (/javascript\s*:/i.test(trimmed)) {
    return 'javascript: URLs are not allowed in custom head code.';
  }
  return null;
}

export const MAX_COOKIE_MESSAGE_LENGTH = 300;

/** Cookie policy link for the published banner: a site path like /privacy or an http(s) URL. */
export function validateCookiePolicyUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\/(?!\/)[^\s<>"']*$/.test(trimmed)) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol === 'https:' || url.protocol === 'http:') return null;
  } catch {
    // fall through
  }
  return 'Use a page path like /privacy or a full https:// link.';
}
