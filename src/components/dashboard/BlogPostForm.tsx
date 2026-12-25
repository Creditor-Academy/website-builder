import React, { useId, useMemo, useState } from 'react';
import { ArrowLeft, Image as ImageIcon, X } from 'lucide-react';
import blogApi, { type BlogPost, type BlogPostStatus } from '@/api/blog';
import { BlogBodyEditor } from '@/components/dashboard/BlogBodyEditor';
import { DashboardPanel } from '@/components/dashboard/DashboardCard';
import { MediaLibrary } from '@/components/editor/MediaLibrary';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  BLOG_LIMITS, EMPTY_BLOG_POST_FORM, blogPostToFormValues, buildCreateBlogPostPayload, buildUpdateBlogPostPayload,
  getBlogErrorMessage, slugifyBlogTitle, validateBlogPostForm,
  type BlogPostFormErrors, type BlogPostFormValues,
} from '@/lib/blogPost';
import useBuilderStore from '@/store/useBuilderStore';
import { sanitizeBlogHTML } from '@/utils/sanitize';

const labelClass = 'mb-1.5 block text-sm font-medium text-[#1b1b1d]';
const helpClass = 'mt-1 text-xs text-[#45464d]';
const errorClass = 'mt-1 text-xs font-medium text-[#ba1a1a]';

type TextFieldKey = Exclude<keyof BlogPostFormValues, 'bodyHtml' | 'coverUrl'>;

interface BlogPostFormProps {
  websiteId: string;
  /** The post to edit, or null for a new one. */
  post: BlogPost | null;
  onSaved: (post: BlogPost, previousStatus: BlogPostStatus | null) => void;
  onClose: () => void;
}

export function BlogPostForm({ websiteId, post, onSaved, onClose }: BlogPostFormProps) {
  const idPrefix = useId();
  // The stored body may come from another author, so it is cleaned before it reaches the page.
  const initial = useMemo<BlogPostFormValues>(() => {
    if (!post) return EMPTY_BLOG_POST_FORM;
    const stored = blogPostToFormValues(post);
    return { ...stored, bodyHtml: sanitizeBlogHTML(stored.bodyHtml) };
  }, [post]);

  const [values, setValues] = useState<BlogPostFormValues>(initial);
  const [errors, setErrors] = useState<BlogPostFormErrors>({});
  const [slugEdited, setSlugEdited] = useState(Boolean(post));
  const [savingAs, setSavingAs] = useState<BlogPostStatus | 'SAVE' | null>(null);
  const [saveError, setSaveError] = useState('');
  const [mediaOpen, setMediaOpen] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const saving = savingAs !== null;
  const isPublished = post?.status === 'PUBLISHED';

  const setField = (field: keyof BlogPostFormValues, value: string) => {
    setValues((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'title' && !slugEdited ? { slug: slugifyBlogTitle(value) } : {}),
    }));
    setErrors((prev) => ({ ...prev, [field]: undefined, ...(field === 'title' ? { slug: undefined } : {}) }));
  };

  const handleSlugChange = (value: string) => {
    setSlugEdited(true);
    setField('slug', value.toLowerCase());
  };

  const handleCoverSelect = (urls: string[]) => {
    const assets = useBuilderStore.getState().getScopedAssets(websiteId);
    const image = urls.find((url) => assets.find((asset) => asset.url === url)?.type === 'image');
    if (image) setField('coverUrl', image);
    else setErrors((prev) => ({ ...prev, coverUrl: 'Choose an image. Videos cannot be used as a cover.' }));
  };

  const handleSave = async (status?: BlogPostStatus) => {
    const clean: BlogPostFormValues = {
      ...values,
      bodyHtml: values.bodyHtml === initial.bodyHtml ? values.bodyHtml : sanitizeBlogHTML(values.bodyHtml),
    };
    const found = validateBlogPostForm(clean);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setSaveError('Please fix the marked fields, then save again.');
      return;
    }

    setSaveError('');
    setSavingAs(status ?? 'SAVE');
    try {
      let saved: BlogPost;
      if (post) {
        const payload = buildUpdateBlogPostPayload(clean, initial, post.seo, status);
        if (Object.keys(payload).length === 0) {
          onClose();
          return;
        }
        saved = await blogApi.updatePost(websiteId, post.id, payload);
      } else {
        saved = await blogApi.createPost(websiteId, buildCreateBlogPostPayload(clean, status ?? 'DRAFT'));
      }
      onSaved(saved, post?.status ?? null);
    } catch (error) {
      setSaveError(getBlogErrorMessage(error, 'save the post'));
      setSavingAs(null);
    }
  };

  const handleBack = () => {
    const dirty = (Object.keys(values) as (keyof BlogPostFormValues)[]).some((key) => values[key] !== initial[key]);
    if (dirty) setConfirmDiscard(true);
    else onClose();
  };

  const fieldProps = (field: TextFieldKey, hasHelp = false) => ({
    id: `${idPrefix}-${field}`,
    value: values[field],
    disabled: saving,
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `${idPrefix}-${field}-error` : hasHelp ? `${idPrefix}-${field}-help` : undefined,
  });

  const renderError = (field: keyof BlogPostFormValues) =>
    errors[field] ? <p id={`${idPrefix}-${field}-error`} className={errorClass}>{errors[field]}</p> : null;

  return (
    <div className="space-y-4">
      <Button type="button" variant="outline" size="sm" onClick={handleBack} disabled={saving} className="gap-1.5">
        <ArrowLeft className="h-4 w-4" /> Back to posts
      </Button>

      <DashboardPanel className="space-y-5 border border-[#f3f4f6] p-4 sm:p-6">
        <h3 className="text-lg font-semibold text-[#1b1b1d]">{post ? 'Edit post' : 'New post'}</h3>

        <div>
          <label htmlFor={`${idPrefix}-title`} className={labelClass}>Title</label>
          <Input {...fieldProps('title')} maxLength={BLOG_LIMITS.title} onChange={(e) => setField('title', e.target.value)} />
          {renderError('title')}
        </div>

        <div>
          <label htmlFor={`${idPrefix}-slug`} className={labelClass}>Slug</label>
          <Input
            {...fieldProps('slug', true)}
            maxLength={BLOG_LIMITS.slug}
            onChange={(e) => handleSlugChange(e.target.value)}
          />
          {renderError('slug') ?? (
            <p id={`${idPrefix}-slug-help`} className={helpClass}>
              Page address: /blog/{values.slug || 'your-post'}/
              {isPublished && values.slug !== initial.slug && '. The old address will not redirect to the new one.'}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${idPrefix}-excerpt`} className={labelClass}>Excerpt (optional)</label>
          <Textarea
            {...fieldProps('excerpt', true)}
            rows={3}
            maxLength={BLOG_LIMITS.excerpt}
            onChange={(e) => setField('excerpt', e.target.value)}
          />
          {renderError('excerpt') ?? (
            <p id={`${idPrefix}-excerpt-help`} className={helpClass}>
              Shown in the blog list and above the post. {values.excerpt.length}/{BLOG_LIMITS.excerpt}
            </p>
          )}
        </div>

        <div>
          <span id={`${idPrefix}-body-label`} className={labelClass}>Body</span>
          <BlogBodyEditor
            value={values.bodyHtml}
            onChange={(html) => setField('bodyHtml', html)}
            labelId={`${idPrefix}-body-label`}
            describedBy={errors.bodyHtml ? `${idPrefix}-bodyHtml-error` : undefined}
            invalid={Boolean(errors.bodyHtml)}
            disabled={saving}
          />
          {renderError('bodyHtml')}
        </div>

        <div>
          <span className={labelClass}>Cover image (optional)</span>
          {values.coverUrl && (
            <img src={values.coverUrl} alt="Selected cover" className="mb-2 max-h-48 rounded-lg border border-[#eae7e9] object-cover" />
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => setMediaOpen(true)} className="gap-1.5">
              <ImageIcon className="h-4 w-4" /> {values.coverUrl ? 'Change image' : 'Choose image'}
            </Button>
            {values.coverUrl && (
              <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => setField('coverUrl', '')} className="gap-1.5">
                <X className="h-4 w-4" /> Remove
              </Button>
            )}
          </div>
          {renderError('coverUrl')}
        </div>

        <div>
          <label htmlFor={`${idPrefix}-tags`} className={labelClass}>Tags (optional)</label>
          <Input {...fieldProps('tags', true)} placeholder="news, events" onChange={(e) => setField('tags', e.target.value)} />
          {renderError('tags') ?? <p id={`${idPrefix}-tags-help`} className={helpClass}>Separate tags with commas.</p>}
        </div>

        <fieldset className="space-y-4 border-t border-[#eae7e9] pt-4">
          <legend className="sr-only">Search engine settings</legend>
          <div>
            <label htmlFor={`${idPrefix}-seoTitle`} className={labelClass}>SEO title (optional)</label>
            <Input {...fieldProps('seoTitle', true)} onChange={(e) => setField('seoTitle', e.target.value)} />
            <p id={`${idPrefix}-seoTitle-help`} className={helpClass}>If empty, the post title and website name are used.</p>
          </div>
          <div>
            <label htmlFor={`${idPrefix}-seoDescription`} className={labelClass}>SEO description (optional)</label>
            <Textarea {...fieldProps('seoDescription', true)} rows={2} onChange={(e) => setField('seoDescription', e.target.value)} />
            <p id={`${idPrefix}-seoDescription-help`} className={helpClass}>
              If empty, the excerpt or the start of the post is used.
            </p>
          </div>
        </fieldset>

        {saveError && (
          <p role="alert" className="rounded-lg border border-[#ba1a1a]/30 bg-[#ba1a1a]/5 px-3 py-2 text-sm text-[#93000a]">
            {saveError}
          </p>
        )}

        <div className="flex flex-col gap-2 border-t border-[#eae7e9] pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={saving} onClick={() => void handleSave(post ? undefined : 'DRAFT')}>
            {savingAs === 'SAVE' || savingAs === 'DRAFT' ? 'Saving...' : post ? 'Save changes' : 'Save draft'}
          </Button>
          {!isPublished && (
            <Button type="button" disabled={saving} onClick={() => void handleSave('PUBLISHED')}>
              {savingAs === 'PUBLISHED' ? 'Publishing...' : 'Publish post'}
            </Button>
          )}
        </div>
      </DashboardPanel>

      <MediaLibrary open={mediaOpen} onOpenChange={setMediaOpen} onSelect={handleCoverSelect} websiteId={websiteId} />

      <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
            <AlertDialogDescription>Your changes to this post will be lost.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction onClick={onClose}>Leave</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
