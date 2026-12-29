import DOMPurify from 'dompurify';

export function sanitizeHTML(dirty: string | undefined | null): string {
  return DOMPurify.sanitize(dirty || '');
}

// Mirrors the allow-list the publish step applies to a blog body, so the editor
// never shows formatting that would vanish from the live page.
const BLOG_TAGS = [
  'a', 'b', 'strong', 'i', 'em', 'u', 's',
  'p', 'br', 'span', 'div',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'blockquote',
  'img', 'hr',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
];
const BLOG_ATTRIBUTES = [
  'href', 'name', 'target', 'rel', 'src', 'alt', 'title', 'width', 'height', 'colspan', 'rowspan', 'style',
];
const BLOG_STYLES = ['color', 'font-weight', 'font-style', 'text-align', 'text-decoration'];

export function sanitizeBlogHTML(dirty: string | undefined | null): string {
  const clean = DOMPurify.sanitize(dirty || '', {
    ALLOWED_TAGS: BLOG_TAGS,
    ALLOWED_ATTR: BLOG_ATTRIBUTES,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
  });
  const { body } = new DOMParser().parseFromString(clean, 'text/html');
  body.querySelectorAll<HTMLElement>('[style]').forEach((element) => {
    const kept = BLOG_STYLES
      .map((property) => [property, element.style.getPropertyValue(property)])
      .filter(([, value]) => value)
      .map(([property, value]) => `${property}:${value}`)
      .join(';');
    if (kept) element.setAttribute('style', kept);
    else element.removeAttribute('style');
  });
  // DOMPurify lets data: images through; the publish step drops their src.
  body.querySelectorAll('img').forEach((image) => {
    if (!/^https?:\/\//i.test(image.getAttribute('src') || '')) image.remove();
  });
  return body.innerHTML;
}
