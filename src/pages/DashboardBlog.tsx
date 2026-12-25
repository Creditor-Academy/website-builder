import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { AlertCircle, Info, Newspaper, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import blogApi, { type BlogPagination, type BlogPost, type BlogPostStatus } from '@/api/blog';
import websiteApi from '@/api/website';
import Loading from '@/components/Common/LoadingUI';
import { BlogPostForm } from '@/components/dashboard/BlogPostForm';
import { DashboardListCard, formatDashboardCardDate } from '@/components/dashboard/DashboardCard';
import {
  DashboardPageShell, dashboardFilterPillClass, dashboardFilterScrollClass, dashboardSearchInputClass,
} from '@/components/dashboard/DashboardPageShell';
import { dashboardHeroPrimaryClass } from '@/components/dashboard/DashboardHeroHeader';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { getBlogErrorMessage } from '@/lib/blogPost';
import { cn } from '@/lib/utils';

type StatusFilter = BlogPostStatus | 'all';
type WebsiteOption = { id: string; name: string };

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'ARCHIVED', label: 'Archived' },
];

const STATUS_BADGES: Record<BlogPostStatus, { label: string; className: string }> = {
  DRAFT: { label: 'Draft', className: 'bg-amber-50 text-amber-800' },
  PUBLISHED: { label: 'Published', className: 'bg-emerald-50 text-emerald-700' },
  ARCHIVED: { label: 'Archived', className: 'bg-[#dedfeb] text-[#191b24]' },
};

const LIVE_AFTER_PUBLISH = 'Publish the website again to update the live site.';

const rowActionClass =
  'inline-flex h-8 items-center gap-1 text-xs font-medium text-[#1b1b1d] transition-colors hover:text-black hover:underline disabled:opacity-50';

function describePostDate(post: BlogPost): string {
  const published = post.status === 'PUBLISHED' && post.publishedAt;
  const date = formatDashboardCardDate(published ? post.publishedAt : post.updatedAt);
  return date ? `${published ? 'Published' : 'Updated'} ${date}` : '';
}

function ErrorPanel({ title, message, onRetry }: { title: string; message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex min-h-[220px] flex-col items-center justify-center rounded-lg border border-[#ba1a1a]/30 bg-[#ba1a1a]/5 px-6 py-10 text-center">
      <AlertCircle className="mb-3 h-10 w-10 text-[#ba1a1a]" />
      <h3 className="text-base font-semibold text-[#1b1b1d]">{title}</h3>
      <p className="mt-1 max-w-md break-words text-sm text-[#45464d]">{message}</p>
      <Button type="button" variant="outline" size="sm" className="mt-4" onClick={onRetry}>Try again</Button>
    </div>
  );
}

function EmptyPanel({ title, message, children }: { title: string; message: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-[#c6c6cd] bg-[#f6f3f5] px-6 py-10 text-center">
      <Newspaper className="mb-3 h-10 w-10 text-[#76777d]" />
      <h3 className="text-base font-semibold text-[#1b1b1d]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#45464d]">{message}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export default function DashboardBlog() {
  const location = useLocation();
  const basePath = location.pathname.startsWith('/admin') ? '/admin' : '/dashboard';
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  const [websites, setWebsites] = useState<WebsiteOption[]>([]);
  const [websitesLoading, setWebsitesLoading] = useState(true);
  const [websitesError, setWebsitesError] = useState('');

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [pagination, setPagination] = useState<BlogPagination | null>(null);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const [form, setForm] = useState<{ post: BlogPost | null } | null>(null);
  const [busyPostId, setBusyPostId] = useState<string | null>(null);
  const [postToDelete, setPostToDelete] = useState<BlogPost | null>(null);

  const requestedWebsiteId = searchParams.get('websiteId');
  const websiteId = requestedWebsiteId || websites[0]?.id || '';

  const fetchWebsites = useCallback(async () => {
    setWebsitesLoading(true);
    setWebsitesError('');
    try {
      const res = await websiteApi.getWebsites({ limit: 100 });
      const raw = res?.data?.websites || [];
      const list: WebsiteOption[] = Array.isArray(raw) ? raw : raw.websites || [];
      setWebsites(list.map(({ id, name }) => ({ id, name })));
    } catch (error) {
      setWebsitesError(getBlogErrorMessage(error, 'load your websites'));
    } finally {
      setWebsitesLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWebsites();
  }, [fetchWebsites]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(searchTerm.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    if (!websiteId) return;
    let cancelled = false;
    setPostsLoading(true);
    setPostsError('');
    blogApi
      .listPosts(websiteId, { status: statusFilter, page, ...(query ? { q: query } : {}) })
      .then((result) => {
        if (cancelled) return;
        // The last post of the last page was deleted or left this filter.
        if (result.posts.length === 0 && page > 1) {
          setPage(page - 1);
          return;
        }
        setPosts(result.posts);
        setPagination(result.pagination);
        setPostsLoading(false);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setPosts([]);
        setPagination(null);
        setPostsError(getBlogErrorMessage(error, 'load the posts'));
        setPostsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [websiteId, statusFilter, page, query, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const handleWebsiteChange = (id: string) => {
    setPosts([]);
    setPagination(null);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    next.set('websiteId', id);
    setSearchParams(next, { replace: true });
  };

  const handleEdit = async (post: BlogPost) => {
    setBusyPostId(post.id);
    try {
      setForm({ post: await blogApi.getPost(websiteId, post.id) });
    } catch (error) {
      toast({ title: 'Could not open the post', description: getBlogErrorMessage(error, 'open the post'), variant: 'destructive' });
    } finally {
      setBusyPostId(null);
    }
  };

  const handleStatusChange = async (post: BlogPost, status: BlogPostStatus) => {
    const publishing = status === 'PUBLISHED';
    setBusyPostId(post.id);
    try {
      await blogApi.updatePost(websiteId, post.id, { status });
      toast({ title: publishing ? 'Post published' : 'Post moved to draft', description: LIVE_AFTER_PUBLISH });
      reload();
    } catch (error) {
      toast({
        title: publishing ? 'Could not publish the post' : 'Could not unpublish the post',
        description: getBlogErrorMessage(error, publishing ? 'publish the post' : 'unpublish the post'),
        variant: 'destructive',
      });
    } finally {
      setBusyPostId(null);
    }
  };

  const handleDelete = async (post: BlogPost) => {
    setPostToDelete(null);
    setBusyPostId(post.id);
    try {
      await blogApi.deletePost(websiteId, post.id);
      toast({ title: 'Post deleted', ...(post.status === 'PUBLISHED' ? { description: LIVE_AFTER_PUBLISH } : {}) });
      reload();
    } catch (error) {
      toast({ title: 'Could not delete the post', description: getBlogErrorMessage(error, 'delete the post'), variant: 'destructive' });
    } finally {
      setBusyPostId(null);
    }
  };

  const handleSaved = (saved: BlogPost, previousStatus: BlogPostStatus | null) => {
    setForm(null);
    const justPublished = saved.status === 'PUBLISHED' && previousStatus !== 'PUBLISHED';
    toast({
      title: justPublished ? 'Post published' : previousStatus ? 'Post saved' : 'Draft saved',
      ...(saved.status === 'PUBLISHED' ? { description: LIVE_AFTER_PUBLISH } : {}),
    });
    reload();
  };

  const isFiltered = statusFilter !== 'all' || query !== '';
  const websiteInList = websites.some((website) => website.id === websiteId);

  const renderPosts = () => {
    if (postsError) return <ErrorPanel title="Posts could not be loaded" message={postsError} onRetry={reload} />;
    if (posts.length === 0 && (postsLoading || !pagination)) return <Loading label="Loading posts" />;
    if (posts.length === 0) {
      return isFiltered ? (
        <EmptyPanel title="No posts found" message="Try another search or status." />
      ) : (
        <EmptyPanel title="No posts yet" message="Write the first post for this website.">
          <Button type="button" size="sm" className="gap-1.5" onClick={() => setForm({ post: null })}>
            <Plus className="h-4 w-4" /> New post
          </Button>
        </EmptyPanel>
      );
    }
    return (
      <ul className={cn('space-y-3', postsLoading && 'opacity-60')} aria-busy={postsLoading}>
        {posts.map((post) => {
          const badge = STATUS_BADGES[post.status];
          const busy = busyPostId === post.id;
          return (
            <li key={post.id}>
              <DashboardListCard className="cursor-default border border-[#f3f4f6] p-3 sm:p-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="break-words text-sm font-semibold text-[#1b1b1d] sm:text-base">{post.title}</h4>
                      <span className={cn('rounded px-2 py-0.5 text-xs font-semibold', badge.className)}>{badge.label}</span>
                    </div>
                    <p className="mt-0.5 break-all text-xs text-[#45464d]">/blog/{post.slug}/</p>
                  </div>
                  <p className="shrink-0 text-xs text-[#45464d]">{describePostDate(post)}</p>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-4 border-t border-[#f3f4f6] pt-2">
                  <button type="button" className={rowActionClass} disabled={busy} onClick={() => void handleEdit(post)} aria-label={`Edit ${post.title}`}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  {post.status === 'PUBLISHED' ? (
                    <button type="button" className={rowActionClass} disabled={busy} onClick={() => void handleStatusChange(post, 'DRAFT')} aria-label={`Unpublish ${post.title}`}>
                      Unpublish
                    </button>
                  ) : (
                    <button type="button" className={rowActionClass} disabled={busy} onClick={() => void handleStatusChange(post, 'PUBLISHED')} aria-label={`Publish ${post.title}`}>
                      Publish
                    </button>
                  )}
                  <button
                    type="button"
                    className={cn(rowActionClass, 'ml-auto text-[#ba1a1a] hover:text-[#93000a]')}
                    disabled={busy}
                    onClick={() => setPostToDelete(post)}
                    aria-label={`Delete ${post.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </DashboardListCard>
            </li>
          );
        })}
      </ul>
    );
  };

  const renderList = () => (
    <>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787778]" />
          <Input
            placeholder="Search posts..."
            aria-label="Search posts"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className={cn(dashboardSearchInputClass, 'h-9 rounded-full pl-9')}
          />
        </div>
        <div className={cn(dashboardFilterScrollClass, 'lg:flex-none')}>
          {STATUS_FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={statusFilter === value}
              onClick={() => {
                setStatusFilter(value);
                setPage(1);
              }}
              className={dashboardFilterPillClass(statusFilter === value)}
            >
              {label}
            </button>
          ))}
        </div>
        <select
          value={websiteId}
          onChange={(event) => handleWebsiteChange(event.target.value)}
          aria-label="Website"
          className="h-9 w-full shrink-0 rounded-full border border-[#c6c6cd] bg-white px-3 text-sm text-[#1b1b1d] lg:w-[200px]"
        >
          {!websiteInList && <option value={websiteId}>Current website</option>}
          {websites.map((website) => (
            <option key={website.id} value={website.id}>{website.name}</option>
          ))}
        </select>
      </div>

      <p className="mb-4 flex items-start gap-2 rounded-lg border border-[#c6c6cd] bg-white px-3 py-2 text-sm text-[#45464d]">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Published posts, and later changes to them, appear on your site after you next publish the website.{' '}
          <Link to={`/builder/${websiteId}`} className="font-medium text-[#1b1b1d] underline">Open the website editor</Link>
        </span>
      </p>

      {renderPosts()}

      {pagination && pagination.totalPages > 1 && !postsError && (
        <div className="mt-4 flex items-center justify-between gap-3 text-sm text-[#45464d]">
          <Button type="button" variant="outline" size="sm" disabled={page <= 1 || postsLoading} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span>Page {pagination.page} of {pagination.totalPages}</span>
          <Button type="button" variant="outline" size="sm" disabled={page >= pagination.totalPages || postsLoading} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </>
  );

  const renderContent = () => {
    if (form && websiteId) {
      return (
        <BlogPostForm
          key={form.post?.id ?? 'new'}
          websiteId={websiteId}
          post={form.post}
          onSaved={handleSaved}
          onClose={() => setForm(null)}
        />
      );
    }
    if (websitesLoading) return <Loading label="Loading websites" />;
    if (websitesError && !websiteId) {
      return <ErrorPanel title="Websites could not be loaded" message={websitesError} onRetry={() => void fetchWebsites()} />;
    }
    if (!websiteId) return <EmptyPanel title="No websites yet" message="Create a website first, then write posts for it here." />;
    return renderList();
  };

  return (
    <>
      <Helmet>
        <title>Blog | Web Studio</title>
      </Helmet>

      <DashboardPageShell
        basePath={basePath}
        title="Blog"
        description="Write and manage the posts on your websites."
        actions={
          websiteId && !form ? (
            <Button type="button" className={cn(dashboardHeroPrimaryClass, 'gap-1.5')} onClick={() => setForm({ post: null })}>
              <Plus className="h-4 w-4" /> New post
            </Button>
          ) : undefined
        }
      >
        {renderContent()}
      </DashboardPageShell>

      <AlertDialog open={Boolean(postToDelete)} onOpenChange={(open) => !open && setPostToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this post?</AlertDialogTitle>
            <AlertDialogDescription>
              "{postToDelete?.title}" will be deleted for good.
              {postToDelete?.status === 'PUBLISHED' &&
                ' The live site changes only after you publish the website again, and old links to the post may still open.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#ba1a1a] text-white hover:bg-[#93000a]"
              onClick={() => postToDelete && void handleDelete(postToDelete)}
            >
              Delete post
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
