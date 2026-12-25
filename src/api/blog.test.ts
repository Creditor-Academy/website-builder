import { beforeEach, describe, expect, it, vi } from 'vitest';

const { get, post, patch, del } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  del: vi.fn(),
}));

vi.mock('./client', () => ({
  default: { get, post, patch, delete: del },
}));

import blogApi from './blog';

describe('blogApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists posts for one website and passes the filters on', async () => {
    const pagination = { page: 1, limit: 20, total: 1, totalPages: 1 };
    get.mockResolvedValue({ data: { posts: [{ id: 'p1' }], pagination } });

    const result = await blogApi.listPosts('site-1', { status: 'DRAFT', q: 'news' });

    expect(get).toHaveBeenCalledWith('/websites/site-1/blog/posts', { params: { status: 'DRAFT', q: 'news' } });
    expect(result).toEqual({ posts: [{ id: 'p1' }], pagination });
  });

  it('rejects a malformed list', async () => {
    get.mockResolvedValue({ data: {} });
    await expect(blogApi.listPosts('site-1')).rejects.toThrow('Blog API returned an invalid response.');
  });

  it('creates, updates and deletes through the nested routes', async () => {
    post.mockResolvedValue({ data: { post: { id: 'p1' } } });
    patch.mockResolvedValue({ data: { post: { id: 'p1', status: 'PUBLISHED' } } });
    del.mockResolvedValue({ data: { message: 'Blog post deleted' } });

    const payload = { title: 'Hi', body: { html: '<p>Hi</p>' } };
    await blogApi.createPost('site-1', payload);
    const updated = await blogApi.updatePost('site-1', 'p1', { status: 'PUBLISHED' });
    await blogApi.deletePost('site-1', 'p1');

    expect(post).toHaveBeenCalledWith('/websites/site-1/blog/posts', payload);
    expect(patch).toHaveBeenCalledWith('/websites/site-1/blog/posts/p1', { status: 'PUBLISHED' });
    expect(del).toHaveBeenCalledWith('/websites/site-1/blog/posts/p1');
    expect(updated.status).toBe('PUBLISHED');
  });
});
