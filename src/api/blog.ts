import apiClient from './client';
import { USE_WEBSITE_API } from '@/lib/localMode';

export type BlogPostStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

/** Stored as JSON. The publish step renders `html` (allow-listed tags) or, failing that, `markdown` as plain paragraphs. */
export type BlogPostBody = string | { html?: string; markdown?: string; [key: string]: unknown };

export type BlogPostSeo = {
  title?: string | null;
  description?: string | null;
  [key: string]: unknown;
};

export interface BlogPost {
  id: string;
  websiteId: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverUrl: string | null;
  body: BlogPostBody | null;
  tags: string[];
  status: BlogPostStatus;
  publishedAt: string | null;
  seo: BlogPostSeo | null;
  author: { id: string; name: string; email?: string } | null;
  createdAt: string;
  updatedAt: string;
  urlPath: string;
}

export interface BlogPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ListBlogPostsParams {
  status?: BlogPostStatus | 'all';
  page?: number;
  limit?: number;
  tag?: string;
  q?: string;
}

/** Request fields are snake_case (`cover_url`); responses are camelCase. */
export interface CreateBlogPostPayload {
  title: string;
  slug?: string;
  excerpt?: string | null;
  cover_url?: string | null;
  body: { html: string };
  tags?: string[];
  status?: BlogPostStatus;
  /** Never null: the back end hands it straight to a JSON column. */
  seo?: BlogPostSeo;
}

export type UpdateBlogPostPayload = Partial<CreateBlogPostPayload>;

export interface BlogPostList {
  posts: BlogPost[];
  pagination: BlogPagination;
}

const postsPath = (websiteId: string) => `/websites/${encodeURIComponent(websiteId)}/blog/posts`;
const postPath = (websiteId: string, postId: string) => `${postsPath(websiteId)}/${encodeURIComponent(postId)}`;

const requireWebsiteApi = () => {
  if (!USE_WEBSITE_API) throw new Error('Blog posts are not available in local mode.');
};

const readPost = (data: { post?: BlogPost } | undefined): BlogPost => {
  if (!data?.post?.id) throw new Error('Blog API returned an invalid response.');
  return data.post;
};

const blogApi = {
  listPosts: async (websiteId: string, params: ListBlogPostsParams = {}): Promise<BlogPostList> => {
    requireWebsiteApi();
    const { data } = await apiClient.get(postsPath(websiteId), { params });
    if (!Array.isArray(data?.posts)) throw new Error('Blog API returned an invalid response.');
    const posts: BlogPost[] = data.posts;
    return {
      posts,
      pagination: data.pagination ?? { page: 1, limit: posts.length, total: posts.length, totalPages: 1 },
    };
  },
  getPost: async (websiteId: string, postId: string): Promise<BlogPost> => {
    requireWebsiteApi();
    const { data } = await apiClient.get(postPath(websiteId, postId));
    return readPost(data);
  },
  createPost: async (websiteId: string, payload: CreateBlogPostPayload): Promise<BlogPost> => {
    requireWebsiteApi();
    const { data } = await apiClient.post(postsPath(websiteId), payload);
    return readPost(data);
  },
  updatePost: async (websiteId: string, postId: string, payload: UpdateBlogPostPayload): Promise<BlogPost> => {
    requireWebsiteApi();
    const { data } = await apiClient.patch(postPath(websiteId, postId), payload);
    return readPost(data);
  },
  deletePost: async (websiteId: string, postId: string): Promise<void> => {
    requireWebsiteApi();
    await apiClient.delete(postPath(websiteId, postId));
  },
};

export default blogApi;
