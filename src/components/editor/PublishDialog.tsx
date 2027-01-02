import React, { useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Globe,
  Rocket,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import useBuilderStore from '@/store/useBuilderStore';
import { publishService } from '@/services/publishService';
import { cn } from '@/lib/utils';
import { SITE_HOST } from '@/api/client';
import { extractApiErrorMessage } from '@/utils/errorUtils';
import { describeRequestError, isRetryableRequestError } from '@/lib/networkErrors';
import { countBlockingPlaceholderLinks, countPlaceholderLinks, getMissingNavLinkedSlugs } from '@/lib/defaultPageData';
import websiteApi from '@/api/website';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
const fieldClass =
  'h-11 border border-slate-200 bg-white text-sm text-[#0F172A] shadow-none hover:border-slate-300 hover:shadow-none focus:border-[#0F172A] focus:shadow-none focus-visible:border-[#0F172A] focus-visible:ring-2 focus-visible:ring-[#0F172A]/15';

export function validateSubdomain(raw: string): string | null {
  if (!raw) return null;
  if (!/^[a-z0-9-]+$/.test(raw)) {
    return 'Subdomain can only contain lowercase letters, numbers, and hyphens';
  }
  if (raw.startsWith('-') || raw.endsWith('-')) {
    return 'Subdomain cannot start or end with a hyphen';
  }
  if (raw.length < 3) {
    return 'Subdomain must be at least 3 characters';
  }
  if (raw.length > 63) {
    return 'Subdomain cannot exceed 63 characters';
  }
  return null;
}

export function PublishDialog({ open, onOpenChange, websiteId }) {
  const { websites, updateWebsite, setSaveStatus, flushSaveActiveWebsite, ensureWebsiteNavPages, fixWebsitePlaceholderLinks } = useBuilderStore();
  const website = websites.find(w => w.id === websiteId);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishStatus, setPublishStatus] = useState('idle');
  const [publishedUrl, setPublishedUrl] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [savedSubdomain, setSavedSubdomain] = useState('');
  const [dialogMode, setDialogMode] = useState<'publish' | 'update'>('publish');
  const [statusNote, setStatusNote] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [canRetryPublish, setCanRetryPublish] = useState(false);
  const [editingSubdomain, setEditingSubdomain] = useState(false);
  const [confirmDeadLinks, setConfirmDeadLinks] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [isUnpublishing, setIsUnpublishing] = useState(false);
  const isLive = String(website?.status || '').toLowerCase() === 'published';
  const initializedFor = useRef<string | null>(null);
  const subdomainInputRef = useRef<HTMLInputElement>(null);

  const isUpdate = dialogMode === 'update';
  const subdomainChanged = Boolean(subdomain) && subdomain !== savedSubdomain;
  const customDomainChanged = customDomain.trim() !== String(website?.customDomain || '').trim();

  React.useEffect(() => {
    if (!open) {
      initializedFor.current = null;
      return;
    }
    if (!website || initializedFor.current === website.id) return;

    let initialSubdomain = website.subdomain || '';
    let initialCustomDomain = website.customDomain || '';

    if (!initialSubdomain && !initialCustomDomain && website.publishedUrl) {
      try {
        const urlObj = new URL(website.publishedUrl);
        if (urlObj.hostname.includes(`.${SITE_HOST}`) || urlObj.hostname.endsWith(SITE_HOST)) {
          initialSubdomain = urlObj.hostname.split('.')[0];
        } else {
          initialCustomDomain = urlObj.hostname;
        }
      } catch {
        // ignore invalid URLs
      }
    }

    const alreadyLive =
      String(website.status || '').toLowerCase() === 'published' || Boolean(website.publishedUrl);

    initializedFor.current = website.id;
    setSubdomain(initialSubdomain);
    setSavedSubdomain(initialSubdomain);
    setCustomDomain(initialCustomDomain);
    setPublishedUrl(website.publishedUrl || '');
    setStatusNote('');
    setErrorMessage('');
    setEditingSubdomain(false);
    setConfirmDeadLinks(false);
    setDialogMode(alreadyLive ? 'update' : 'publish');
    setPublishStatus(alreadyLive ? 'success' : 'idle');
  }, [open, website]);

  const handleSubdomainChange = (val: string) => {
    setSubdomain(val);
    if (publishStatus === 'error') {
      setPublishStatus('idle');
      setErrorMessage('');
    }
  };

  const handleCustomDomainChange = (val: string) => {
    setCustomDomain(val);
    if (publishStatus === 'error') {
      setPublishStatus('idle');
      setErrorMessage('');
    }
  };

  const subdomainLocked = isUpdate && !editingSubdomain;
  const subdomainError = !subdomainLocked && subdomain ? validateSubdomain(subdomain) : null;
  const publishAllowed = !subdomainError && Boolean(subdomain?.trim() || customDomain?.trim());

  const missingNavSlugs = React.useMemo(
    () => (website?.pages ? getMissingNavLinkedSlugs(website.pages) : []),
    [website?.pages]
  );

  // WS-NEW-12: the server refuses to publish while a page section has a "#" link, so those must be fixed first.
  const blockingLinkCount = React.useMemo(
    () => (website?.pages ? countBlockingPlaceholderLinks(website.pages) : 0),
    [website?.pages]
  );

  const placeholderLinkCount = React.useMemo(
    () => (website?.pages ? Math.max(countPlaceholderLinks(website.pages), blockingLinkCount) : 0),
    [website?.pages, blockingLinkCount]
  );

  React.useEffect(() => {
    if (missingNavSlugs.length === 0 && placeholderLinkCount === 0 && confirmDeadLinks) {
      setConfirmDeadLinks(false);
    }
  }, [missingNavSlugs.length, placeholderLinkCount, confirmDeadLinks]);

  const handlePublish = async (bypassMissingCheck = false) => {
    // WS-014: every publish path (including "Publish Anyway") waits for a valid address.
    if (!publishAllowed) return;
    if (blockingLinkCount > 0) {
      setConfirmDeadLinks(true);
      return;
    }
    if ((missingNavSlugs.length > 0 || placeholderLinkCount > 0) && !bypassMissingCheck) {
      setConfirmDeadLinks(true);
      return;
    }
    setConfirmDeadLinks(false);
    setIsPublishing(true);
    setPublishStatus('publishing');
    setSaveStatus('publishing');
    setErrorMessage('');
    setCanRetryPublish(false);

    try {
      await flushSaveActiveWebsite?.();
      if (useBuilderStore.getState().editor.saveStatus === 'error') {
        setPublishStatus('error');
        setErrorMessage('Could not save your latest changes before publishing. Check your connection, then try again.');
        setCanRetryPublish(true);
        return;
      }
      const response = await publishService.publishWebsite({
        websiteId,
        subdomain: subdomain || undefined,
        customDomain: customDomain || undefined,
      });

      if (response.success) {
        setPublishStatus('success');
        setSaveStatus('published');
        setPublishedUrl(response.url);
        setSavedSubdomain(subdomain);
        setEditingSubdomain(false);
        const note = isUpdate
          ? (subdomainChanged ? 'Subdomain updated & site published!' : 'Website updated successfully!')
          : 'Website published successfully!';
        setStatusNote(note);
        updateWebsite(websiteId, {
          status: 'Published',
          publishedUrl: response.url,
          customDomain: customDomain,
          subdomain: subdomain,
        });
      } else {
        setPublishStatus('error');
        setSaveStatus('publish-error');
        setErrorMessage(
          response.message ||
            (isUpdate ? 'Could not update the website. Try again.' : 'Publishing failed. Try again.')
        );
      }
    } catch (error: any) {
      setPublishStatus('error');
      setSaveStatus('publish-error');
      const fallback = isUpdate ? 'Could not update the website. Try again.' : 'Publishing failed. Try again.';
      // WS-004: name connection and server failures instead of a raw "Network Error".
      setErrorMessage(
        describeRequestError(error, isUpdate ? 'update your live site' : 'publish your website') ??
          extractApiErrorMessage(error, fallback),
      );
      setCanRetryPublish(isRetryableRequestError(error));
      console.error('Publishing failed:', error);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    setConfirmUnpublish(false);
    setIsUnpublishing(true);
    setErrorMessage('');
    setCanRetryPublish(false);
    try {
      await websiteApi.unpublishWebsite(websiteId);
      // The server has already set the status, so only the copy on screen changes here.
      useBuilderStore.setState((state) => ({
        websites: state.websites.map((item) =>
          item.id === websiteId
            ? {
                ...item,
                status: 'Draft',
                publishedUrl: undefined,
                builderMeta: item.builderMeta
                  ? { ...item.builderMeta, publishedUrl: undefined, currentPublishedVersionId: undefined }
                  : item.builderMeta,
              }
            : item
        ),
      }));
      setDialogMode('publish');
      setPublishStatus('idle');
      setPublishedUrl('');
      setStatusNote('');
      setEditingSubdomain(false);
    } catch (error: any) {
      setPublishStatus('error');
      setErrorMessage(
        describeRequestError(error, 'take your website offline') ??
          extractApiErrorMessage(error, 'Could not take the website offline. Try again.'),
      );
      console.error('Unpublishing failed:', error);
    } finally {
      setIsUnpublishing(false);
    }
  };

  const liveHost = `${savedSubdomain || subdomain || 'your-site'}.${SITE_HOST}`;
  const nextHost = `${subdomain && !subdomainError ? subdomain : 'your-site'}.${SITE_HOST}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          'flex max-h-[min(92dvh,40rem)] w-[calc(100vw-1.5rem)] flex-col gap-0 overflow-hidden p-0',
          'rounded-2xl border-slate-200 bg-white text-[#0F172A] shadow-2xl sm:max-w-2xl',
          '[&>button]:right-3 [&>button]:top-3 [&>button]:text-[#0F172A] [&>button]:hover:bg-slate-100',
          '[&>button>svg]:mr-0 [&>button>svg]:h-5 [&>button>svg]:w-5',
        )}
      >
        <DialogHeader className="shrink-0 space-y-0 border-b border-slate-100 px-5 py-4 pr-12 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white">
              {isUpdate ? (subdomainChanged ? <Globe className="h-5 w-5" /> : <Rocket className="h-5 w-5" />) : <Rocket className="h-5 w-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-base font-semibold text-[#0F172A] sm:text-lg">
                  {isUpdate ? (subdomainChanged ? 'Update subdomain' : 'Update website') : 'Publish website'}
                </DialogTitle>
                {isUpdate && (
                  <Badge className="border-transparent bg-emerald-50 text-emerald-700 hover:bg-emerald-50">
                    Published
                  </Badge>
                )}
              </div>
              <DialogDescription className="mt-0.5 text-sm text-slate-500">
                {isUpdate
                  ? 'Your site is live. Publish your latest changes or update the address.'
                  : 'Choose an address and publish for the first time.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          {publishStatus === 'error' && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1">{errorMessage || (isUpdate ? 'Could not update the website. Try again.' : 'Publishing failed. Try again.')}</span>
              {canRetryPublish && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handlePublish(false)}
                  disabled={isPublishing}
                  className="h-7 shrink-0 gap-1 border-rose-300 bg-white px-2 text-xs text-rose-700 hover:bg-rose-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry
                </Button>
              )}
            </div>
          )}

          {publishStatus === 'publishing' && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              {isUpdate
                ? (subdomainChanged ? 'Updating subdomain & publishing…' : 'Publishing latest changes to live site…')
                : 'Publishing your website…'}
            </div>
          )}

          {publishStatus === 'success' && publishedUrl && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                  <CheckCircle className="h-3.5 w-3.5" />
                  {statusNote || 'Live'}
                </p>
                <p className="truncate font-mono text-sm text-emerald-950">{publishedUrl}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => window.open(publishedUrl, '_blank')}
                className="h-8 shrink-0 border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-100 hover:text-emerald-950"
              >
                <ExternalLink className="mr-1 h-3.5 w-3.5" />
                Visit
              </Button>
            </div>
          )}

          {missingNavSlugs.length > 0 && (
            <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  {confirmDeadLinks
                    ? `Confirm publish: ${missingNavSlugs.join(', ')} do not exist yet and will 404 on the live site.`
                    : `Navbar links point to uncreated pages (${missingNavSlugs.join(', ')}).`}
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => ensureWebsiteNavPages?.()}
                    className="h-7 border-amber-300 bg-white text-xs text-amber-950 hover:bg-amber-100"
                  >
                    Create Starter Pages
                  </Button>
                  {confirmDeadLinks && blockingLinkCount === 0 && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={isPublishing || !publishAllowed}
                      onClick={() => handlePublish(true)}
                      className="h-7 bg-amber-900 text-xs text-white hover:bg-amber-950"
                    >
                      Publish Anyway
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {placeholderLinkCount > 0 && (
            <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span role={confirmDeadLinks && blockingLinkCount > 0 ? 'alert' : undefined}>
                    {blockingLinkCount > 0
                      ? `${blockingLinkCount} ${blockingLinkCount === 1 ? 'button or link still points' : 'buttons or links still point'} to a missing "#" or "#contact" target. Your site cannot be published until ${blockingLinkCount === 1 ? 'it is' : 'they are'} fixed.`
                      : confirmDeadLinks && missingNavSlugs.length === 0
                      ? `Confirm publish: ${placeholderLinkCount} ${placeholderLinkCount === 1 ? 'button or link still uses' : 'buttons or links still use'} a "#" placeholder URL.`
                      : `${placeholderLinkCount} ${placeholderLinkCount === 1 ? 'button or link still points' : 'buttons or links still point'} to a "#" placeholder URL.`}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fixWebsitePlaceholderLinks?.()}
                    className="h-7 border-amber-300 bg-white text-xs text-amber-950 hover:bg-amber-100"
                  >
                    Fix Placeholder Links
                  </Button>
                  {confirmDeadLinks && missingNavSlugs.length === 0 && blockingLinkCount === 0 && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={isPublishing || !publishAllowed}
                      onClick={() => handlePublish(true)}
                      className="h-7 bg-amber-900 text-xs text-white hover:bg-amber-950"
                    >
                      Publish Anyway
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          <Tabs defaultValue="settings" className="w-full">
            <TabsList className="grid h-9 w-full grid-cols-2 rounded-lg bg-slate-100 p-1">
              <TabsTrigger
                value="settings"
                className="rounded-md text-sm text-slate-500 data-[state=active]:bg-white data-[state=active]:text-[#0F172A] data-[state=active]:shadow-sm"
              >
                Subdomain
              </TabsTrigger>
              <TabsTrigger
                value="domain"
                className="rounded-md text-sm text-slate-500 data-[state=active]:bg-white data-[state=active]:text-[#0F172A] data-[state=active]:shadow-sm"
              >
                Custom domain
              </TabsTrigger>
            </TabsList>

            <TabsContent value="settings" className="mt-4 space-y-2">
              <Label htmlFor="subdomain" className="text-sm font-medium text-[#0F172A]">
                Web Studio subdomain
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  ref={subdomainInputRef}
                  id="subdomain"
                  placeholder="my-awesome-site"
                  value={subdomain}
                  readOnly={subdomainLocked}
                  tabIndex={subdomainLocked ? -1 : 0}
                  aria-invalid={Boolean(subdomainError)}
                  onChange={(e) => handleSubdomainChange(e.target.value)}
                  className={cn(
                    fieldClass,
                    'min-w-0 flex-1 rounded-lg',
                    subdomainLocked && 'pointer-events-none bg-slate-50 text-slate-600',
                    (Boolean(subdomainError) || (publishStatus === 'error' && errorMessage.toLowerCase().includes('subdomain'))) && 'border-rose-400 focus:border-rose-500 focus-visible:ring-rose-500/15',
                  )}
                />
                <div className="flex h-11 shrink-0 items-center rounded-lg border border-slate-200 bg-slate-50 px-3">
                  <span className="whitespace-nowrap font-mono text-xs text-slate-500">.{SITE_HOST}</span>
                </div>
                {isUpdate && !editingSubdomain && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditingSubdomain(true);
                      window.setTimeout(() => subdomainInputRef.current?.focus(), 0);
                    }}
                    className="h-11 shrink-0 rounded-lg border-slate-200 px-4 text-[#0F172A] hover:bg-slate-50 hover:text-[#0F172A]"
                  >
                    Update
                  </Button>
                )}
                {isUpdate && editingSubdomain && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSubdomain(savedSubdomain);
                      setEditingSubdomain(false);
                    }}
                    className="h-11 shrink-0 rounded-lg border-slate-200 px-4 text-[#0F172A] hover:bg-slate-50 hover:text-[#0F172A]"
                  >
                    Cancel
                  </Button>
                )}
              </div>
              {subdomainError && (
                <p className="text-xs font-medium text-rose-600" role="alert">
                  {subdomainError}
                </p>
              )}
              <p className="text-xs leading-5 text-slate-500">
                {isUpdate && editingSubdomain && subdomainChanged && !subdomainError && (
                  <>Moves from <span className="font-mono text-[#0F172A]">{liveHost}</span> to <span className="font-mono text-[#0F172A]">{nextHost}</span>.</>
                )}
                {isUpdate && editingSubdomain && !subdomainChanged && 'Type a new name, then click Update Domain & Publish below.'}
                {isUpdate && !editingSubdomain && (
                  <>Your website is live at <span className="font-mono text-[#0F172A]">{liveHost}</span>. Click Update to edit address, or Update Website below to publish changes.</>
                )}
                {!isUpdate && !subdomainError && (
                  <>Free hosting and SSL. It will be live at <span className="font-mono text-[#0F172A]">{nextHost}</span>.</>
                )}
                {!isUpdate && subdomainError && 'Use lowercase letters, numbers and hyphens, for example my-school-site.'}
              </p>
            </TabsContent>

            <TabsContent value="domain" className="mt-4 space-y-2">
              <Label htmlFor="custom-domain" className="text-sm font-medium text-[#0F172A]">
                Custom domain <span className="font-normal text-slate-400">optional</span>
              </Label>
              <Input
                id="custom-domain"
                placeholder="www.yourdomain.com"
                value={customDomain}
                onChange={(e) => handleCustomDomainChange(e.target.value)}
                className={cn(
                  fieldClass,
                  publishStatus === 'error' && errorMessage.toLowerCase().includes('domain') && !errorMessage.toLowerCase().includes('subdomain') && 'border-rose-400 focus:border-rose-500 focus-visible:ring-rose-500/15',
                )}
              />
              {subdomainError && (
                <p className="text-xs font-medium text-rose-600" role="alert">
                  {subdomainError}
                </p>
              )}
              <p className="text-xs leading-5 text-slate-500">
                Point your domain at Web Studio after publishing. SSL is included.
              </p>
              {customDomain && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs leading-5 text-[#0F172A]">
                  A Record: 192.168.1.1
                  <br />
                  CNAME: www.{SITE_HOST}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="flex-col gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3 sm:flex-row sm:justify-end sm:px-6">
          {isUpdate && isLive && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmUnpublish(true)}
              disabled={isPublishing || isUnpublishing}
              className="h-10 w-full border-rose-200 bg-white text-rose-700 hover:bg-rose-50 hover:text-rose-800 sm:mr-auto sm:w-auto"
            >
              {isUnpublishing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isUnpublishing ? 'Taking offline…' : 'Unpublish'}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-10 w-full border-slate-200 bg-white text-[#0F172A] hover:bg-slate-50 hover:text-[#0F172A] sm:w-auto"
          >
            Close
          </Button>
          <Button
            onClick={() => handlePublish(false)}
            disabled={isPublishing || isUnpublishing || !publishAllowed}
            className="h-10 w-full bg-[#0F172A] text-white hover:bg-[#1e293b] sm:w-auto"
          >
            {isPublishing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isUpdate ? (subdomainChanged ? 'Updating domain…' : 'Updating website…') : 'Publishing…'}
              </>
            ) : isUpdate ? (
              <>
                {subdomainChanged ? <Globe className="mr-2 h-4 w-4" /> : <Rocket className="mr-2 h-4 w-4" />}
                {subdomainChanged ? 'Update Domain & Publish' : 'Update Website'}
              </>
            ) : (
              <>
                <Rocket className="mr-2 h-4 w-4" />
                Publish Website
              </>
            )}
          </Button>
        </DialogFooter>
        <ConfirmDialog
          open={confirmUnpublish}
          onOpenChange={setConfirmUnpublish}
          title="Take this website offline?"
          description={`Visitors will no longer be able to open ${publishedUrl || liveHost}. Your pages and settings stay here, and you can publish again at any time.`}
          confirmLabel="Unpublish"
          onConfirm={() => void handleUnpublish()}
        />
      </DialogContent>
    </Dialog>
  );
}
