import type {
  BlogPost,
  BlogPostBody,
  BlogPostSeo,
  BlogPostStatus,
  CreateBlogPostPayload,
  UpdateBlogPostPayload,
} from '@/api/blog';
import { classifyRequestError, describeRequestError } from '@/lib/networkErrors';
import { extractApiErrorMessage } from '@/utils/errorUtils';

/** Same limits as the back end's blog validation. */
export const BLOG_LIMITS = { title: 200, slug: 120, excerpt: 500, tags: 20, tag: 40 } as const;

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface BlogPostFormValues {
  title: string;
  slug: string;
  excerpt: string;
  bodyHtml: string;
  coverUrl: string;
  /** Comma-separated. */
  tags: string;
  seoTitle: string;
  seoDescription: string;
}

export type BlogPostFormErrors = Partial<Record<keyof BlogPostFormValues, string>>;

export const EMPTY_BLOG_POST_FORM: BlogPostFormValues = {
  title: '',
  slug: '',
  excerpt: '',
  bodyHtml: '',
  coverUrl: '',
  tags: '',
  seoTitle: '',
  seoDescription: '',
};

/** Slug suggestion from a title. Empty when the title has no Latin letters or digits. */
export function slugifyBlogTitle(title: string): string {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, BLOG_LIMITS.slug + 1)
    .replace(/^-+/, '')
    .slice(0, BLOG_LIMITS.slug)
    .replace(/-+$/, '');
}

export function getBlogSlugError(slug: string): string | null {
  const value = slug.trim();
  if (!value) return 'Add a slug using lowercase letters, numbers and hyphens.';
  if (value.length > BLOG_LIMITS.slug) return `Keep the slug to ${BLOG_LIMITS.slug} characters or fewer.`;
  if (!SLUG_REGEX.test(value)) return 'Use only lowercase letters, numbers and single hyphens between words.';
  return null;
}

export function parseBlogTags(input: string): string[] {
  return [...new Set(input.split(',').map((tag) => tag.trim()).filter(Boolean))];
}

export function isBlogBodyEmpty(html: string): boolean {
  if (/<img\b/i.test(html)) return false;
  return html.replace(/<[^>]*>/g, '').replace(/&nbsp;|\u00a0/gi, ' ').trim() === '';
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Stored body as HTML for the editor. Text-only bodies become paragraphs, exactly as they are published. */
export function blogBodyToHtml(body: BlogPostBody | null | undefined): string {
  if (!body) return '';
  if (typeof body !== 'string' && typeof body.html === 'string') return body.html;
  const text = typeof body === 'string' ? body : body.markdown;
  if (typeof text !== 'string' || !text) return '';
  return text
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

/** A link the publish step will keep, or null. Bare domains get https://. */
export function normalizeBlogLink(input: string): string | null {
  const value = input.trim();
  if (!value || /\s/.test(value)) return null;
  if (/^mailto:.+@.+/i.test(value)) return value;
  if (/^(?:#|\/(?!\/)).*/.test(value)) return value;
  if (/^https?:\/\//i.test(value)) return isHttpUrl(value) ? value : null;
  if (/^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[/?#].*)?$/i.test(value)) return `https://${value}`;
  return null;
}

function isHttpUrl(value: string): boolean {
  try {
    return /^https?:$/.test(new URL(value).protocol);
  } catch {
    return false;
  }
}

export function blogPostToFormValues(post: BlogPost): BlogPostFormValues {
  return {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt ?? '',
    bodyHtml: blogBodyToHtml(post.body),
    coverUrl: post.coverUrl ?? '',
    tags: post.tags.join(', '),
    seoTitle: post.seo?.title ?? '',
    seoDescription: post.seo?.description ?? '',
  };
}

export function validateBlogPostForm(values: BlogPostFormValues): BlogPostFormErrors {
  const errors: BlogPostFormErrors = {};
  const title = values.title.trim();
  if (!title) errors.title = 'Add a title.';
  else if (title.length > BLOG_LIMITS.title) errors.title = `Keep the title to ${BLOG_LIMITS.title} characters or fewer.`;

  const slugError = getBlogSlugError(values.slug);
  if (slugError) errors.slug = slugError;

  if (values.excerpt.trim().length > BLOG_LIMITS.excerpt) {
    errors.excerpt = `Keep the excerpt to ${BLOG_LIMITS.excerpt} characters or fewer.`;
  }
  if (isBlogBodyEmpty(values.bodyHtml)) errors.bodyHtml = 'Write something in the post body.';
  if (values.coverUrl.trim() && !isHttpUrl(values.coverUrl.trim())) {
    errors.coverUrl = 'The cover image needs a full http or https address.';
  }

  const tags = parseBlogTags(values.tags);
  if (tags.length > BLOG_LIMITS.tags) errors.tags = `Use ${BLOG_LIMITS.tags} tags or fewer.`;
  else if (tags.some((tag) => tag.length > BLOG_LIMITS.tag)) {
    errors.tags = `Keep each tag to ${BLOG_LIMITS.tag} characters or fewer.`;
  }
  return errors;
}

/** Applies the two editable SEO fields and keeps the rest (robots, ogImage...), because an update replaces all of `seo`. */
function mergeBlogSeo(existing: BlogPostSeo | null, values: BlogPostFormValues): BlogPostSeo {
  const merged = Object.fromEntries(
    Object.entries({
      ...existing,
      title: values.seoTitle.trim(),
      description: values.seoDescription.trim(),
    }).filter(([, value]) => value !== null && value !== undefined && value !== ''),
  );
  return merged;
}

export function buildCreateBlogPostPayload(
  values: BlogPostFormValues,
  status: BlogPostStatus,
): CreateBlogPostPayload {
  const seo = mergeBlogSeo(null, values);
  return {
    title: values.title.trim(),
    slug: values.slug.trim(),
    excerpt: values.excerpt.trim() || null,
    cover_url: values.coverUrl.trim() || null,
    body: { html: values.bodyHtml },
    tags: parseBlogTags(values.tags),
    status,
    ...(Object.keys(seo).length > 0 ? { seo } : {}),
  };
}

/** Only what changed since `initial`, so an untouched body or SEO block is never rewritten. */
export function buildUpdateBlogPostPayload(
  values: BlogPostFormValues,
  initial: BlogPostFormValues,
  existingSeo: BlogPostSeo | null,
  status?: BlogPostStatus,
): UpdateBlogPostPayload {
  const changed = (...keys: (keyof BlogPostFormValues)[]) =>
    keys.some((key) => values[key].trim() !== initial[key].trim());

  const payload: UpdateBlogPostPayload = {};
  if (changed('title')) payload.title = values.title.trim();
  if (changed('slug')) payload.slug = values.slug.trim();
  if (changed('excerpt')) payload.excerpt = values.excerpt.trim() || null;
  if (changed('coverUrl')) payload.cover_url = values.coverUrl.trim() || null;
  if (changed('bodyHtml')) payload.body = { html: values.bodyHtml };
  if (changed('tags')) payload.tags = parseBlogTags(values.tags);
  if (changed('seoTitle', 'seoDescription')) payload.seo = mergeBlogSeo(existingSeo, values);
  if (status) payload.status = status;
  return payload;
}

/** The server's own message when it sent one; a plain sentence when it could not be reached. `action` completes "Couldn't ...". */
export function getBlogErrorMessage(error: unknown, action: string): string {
  const kind = classifyRequestError(error);
  const connectionMessage = kind === 'server' || kind === 'other' ? null : describeRequestError(error, action);
  return connectionMessage ?? extractApiErrorMessage(error, `Couldn't ${action}. Please try again.`);
}
