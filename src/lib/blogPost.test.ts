import { describe, expect, it } from 'vitest';
import type { BlogPost } from '@/api/blog';
import {
  EMPTY_BLOG_POST_FORM,
  blogBodyToHtml,
  blogPostToFormValues,
  buildCreateBlogPostPayload,
  buildUpdateBlogPostPayload,
  getBlogErrorMessage,
  getBlogSlugError,
  isBlogBodyEmpty,
  normalizeBlogLink,
  parseBlogTags,
  slugifyBlogTitle,
  validateBlogPostForm,
} from './blogPost';

const post: BlogPost = {
  id: 'p1',
  websiteId: 'site-1',
  title: 'Open day',
  slug: 'open-day',
  excerpt: null,
  coverUrl: 'https://cdn.example.com/a.webp',
  body: { html: '<p>Welcome</p>' },
  tags: ['news', 'events'],
  status: 'DRAFT',
  publishedAt: null,
  seo: { title: 'Open day 2026', robots: 'noindex', ogImage: null },
  author: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  urlPath: '/blog/open-day',
};

describe('blog slugs', () => {
  it('builds a slug the back end accepts', () => {
    expect(slugifyBlogTitle("  Don't Panic: A/B Testing — 101! ")).toBe('dont-panic-a-b-testing-101');
    expect(slugifyBlogTitle('Café déjà vu')).toBe('cafe-deja-vu');
    const long = slugifyBlogTitle(`-${'word '.repeat(60)}`);
    expect(long.length).toBeLessThanOrEqual(120);
    expect(getBlogSlugError(long)).toBeNull();
  });

  it('returns nothing for a title without Latin letters, so the form asks for a slug', () => {
    expect(slugifyBlogTitle('नमस्ते')).toBe('');
    expect(getBlogSlugError('')).not.toBeNull();
  });

  it.each(['Bad-Case', 'two--hyphens', '-lead', 'trail-', 'with space', 'a'.repeat(121)])('rejects %s', (slug) => {
    expect(getBlogSlugError(slug)).not.toBeNull();
  });
});

describe('blog body', () => {
  it('shows a text-only body as escaped paragraphs', () => {
    expect(blogBodyToHtml({ markdown: 'One\ntwo\n\n<b>three</b>' })).toBe(
      '<p>One<br>two</p><p>&lt;b&gt;three&lt;/b&gt;</p>',
    );
    expect(blogBodyToHtml({ html: '<p>Hi</p>', markdown: 'ignored' })).toBe('<p>Hi</p>');
    expect(blogBodyToHtml(null)).toBe('');
  });

  it('knows when nothing was written', () => {
    expect(isBlogBodyEmpty('<p><br></p><p>&nbsp;</p>')).toBe(true);
    expect(isBlogBodyEmpty('<p>x</p>')).toBe(false);
    expect(isBlogBodyEmpty('<img src="https://a.test/i.png">')).toBe(false);
  });

  it('keeps only links the published page keeps', () => {
    expect(normalizeBlogLink('example.com/a?b=1')).toBe('https://example.com/a?b=1');
    expect(normalizeBlogLink('/about')).toBe('/about');
    expect(normalizeBlogLink('mailto:hello@example.com')).toBe('mailto:hello@example.com');
    expect(normalizeBlogLink('javascript:alert(1)')).toBeNull();
    expect(normalizeBlogLink('//evil.test')).toBeNull();
    expect(normalizeBlogLink('two words')).toBeNull();
  });
});

describe('blog payloads', () => {
  it('creates with back end field names and leaves empty SEO out', () => {
    const payload = buildCreateBlogPostPayload(
      { ...EMPTY_BLOG_POST_FORM, title: ' Hello ', slug: 'hello', bodyHtml: '<p>Hi</p>', tags: 'a, b, a, ' },
      'DRAFT',
    );
    expect(payload).toEqual({
      title: 'Hello',
      slug: 'hello',
      excerpt: null,
      cover_url: null,
      body: { html: '<p>Hi</p>' },
      tags: ['a', 'b'],
      status: 'DRAFT',
    });
  });

  it('updates only what changed', () => {
    const initial = blogPostToFormValues(post);
    expect(buildUpdateBlogPostPayload(initial, initial, post.seo)).toEqual({});
    expect(buildUpdateBlogPostPayload({ ...initial, coverUrl: '' }, initial, post.seo, 'PUBLISHED')).toEqual({
      cover_url: null,
      status: 'PUBLISHED',
    });
  });

  it('keeps SEO settings the form does not show and drops nulls the back end rejects', () => {
    const initial = blogPostToFormValues(post);
    const payload = buildUpdateBlogPostPayload(
      { ...initial, seoTitle: '', seoDescription: 'Visit us' },
      initial,
      post.seo,
    );
    expect(payload).toEqual({ seo: { robots: 'noindex', description: 'Visit us' } });
  });
});

describe('blog form validation', () => {
  it('accepts a saved post and names each problem', () => {
    expect(validateBlogPostForm(blogPostToFormValues(post))).toEqual({});
    const errors = validateBlogPostForm({
      ...EMPTY_BLOG_POST_FORM,
      excerpt: 'x'.repeat(501),
      coverUrl: '/local.png',
      tags: 'y'.repeat(41),
    });
    expect(Object.keys(errors).sort()).toEqual(['bodyHtml', 'coverUrl', 'excerpt', 'slug', 'tags', 'title']);
  });

  it('splits tags on commas', () => {
    expect(parseBlogTags(' news ,, open day ')).toEqual(['news', 'open day']);
  });
});

describe('getBlogErrorMessage', () => {
  it("shows the server's message, also for a 500", () => {
    const conflict = { response: { status: 409, data: { message: 'A post with slug "a" already exists on this website' } } };
    expect(getBlogErrorMessage(conflict, 'save the post')).toBe('A post with slug "a" already exists on this website');
    const failure = { response: { status: 500, data: { error: 'Database is down' } } };
    expect(getBlogErrorMessage(failure, 'save the post')).toBe('Database is down');
  });

  it('explains a request that never reached the server', () => {
    expect(getBlogErrorMessage({ code: 'ERR_NETWORK', message: 'Network Error' }, 'load your posts')).toContain(
      "Couldn't load your posts because",
    );
  });
});
