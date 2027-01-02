import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Monitor, Tablet, Smartphone, AlertCircle, RefreshCw } from 'lucide-react';
import websiteApi from '@/api/website';
import useBuilderStore from '@/store/useBuilderStore';
import { normalizePageSections } from '@/builder/adapter';
import { CanvasEngine } from '@/builder/canvas/CanvasEngine';
import { CanvasViewport } from '@/builder/canvas/CanvasViewport';
import { CanvasRenderer } from '@/builder/canvas/CanvasRenderer';
import { CanvasDndProvider } from '@/builder/components/CanvasDnd';
import { BuilderProvider } from '@/contexts/BuilderContext';
import Loading from '@/components/Common/LoadingUI';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DraftPage {
  id: string;
  name?: string;
  slug?: string;
  sections?: any[];
  navbar?: any;
  footer?: any;
  globalStyles?: Record<string, unknown>;
}

interface DraftWebsiteData {
  id: string;
  name: string;
  status?: string;
  updated_at?: string;
  content?: {
    pages?: DraftPage[];
    activePageId?: string | null;
    globalStyles?: Record<string, unknown>;
  };
}

export default function DraftPreview() {
  const { token = '' } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [website, setWebsite] = useState<DraftWebsiteData | null>(null);
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);

  const device = useBuilderStore((state) => state.editor.device);
  const setDevice = useBuilderStore((state) => state.setDevice);
  const setEditorState = useBuilderStore((state) => state.setEditorState);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    setEditorState({ previewMode: true, showLeftPanel: false, showRightPanel: false });
    return () => {
      setEditorState({ previewMode: false });
    };
  }, [setEditorState]);

  useEffect(() => {
    document.title = website?.name
      ? `${website.name} — Draft Preview | Athena Web Studio`
      : 'Draft Preview — Athena Web Studio';
  }, [website?.name]);

  const loadPreview = useCallback(async () => {
    if (!token) {
      setError('Missing draft preview token.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await websiteApi.getDraftPreview(token);
      const data = response?.data?.data || response?.data;
      const site = data?.website as DraftWebsiteData | null;
      if (!site) {
        throw new Error('This draft preview link is invalid or has expired.');
      }
      setWebsite(site);
      const pages = Array.isArray(site.content?.pages) ? site.content.pages : [];
      const initialPageId = site.content?.activePageId || pages[0]?.id || null;
      setSelectedPageId(initialPageId);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const apiMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      if (status === 401 || status === 403 || status === 404) {
        setError('This draft preview link is invalid or has expired.');
      } else {
        setError(apiMsg || 'Could not load draft preview. Check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview]);

  const pages = useMemo(
    () => (Array.isArray(website?.content?.pages) ? website.content.pages : []),
    [website],
  );

  const currentPage = useMemo(() => {
    if (pages.length === 0) return null;
    return pages.find((p) => p.id === selectedPageId) || pages[0];
  }, [pages, selectedPageId]);

  const sections = useMemo(
    () => (currentPage ? normalizePageSections(currentPage.sections || [], currentPage.id) : []),
    [currentPage],
  );

  if (loading) {
    return <Loading fullScreen label="Loading draft preview" />;
  }

  if (error || !website || !currentPage) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">Draft preview unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">
            {error || 'No pages were found in this draft.'}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button type="button" variant="outline" onClick={() => void loadPreview()} className="gap-1.5">
              <RefreshCw className="h-4 w-4" />
              Try again
            </Button>
            <Button asChild className="bg-[#0F172A] text-white hover:bg-slate-800">
              <Link to="/">Go to home</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100 font-sans">
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#0F172A] px-4 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="shrink-0 rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sky-300">
            Draft Preview
          </span>
          <span className="truncate text-sm font-semibold text-white">{website.name}</span>
        </div>

        {pages.length > 1 && (
          <div className="flex items-center gap-1 overflow-x-auto">
            {pages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPageId(p.id)}
                className={cn(
                  'shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  currentPage.id === p.id
                    ? 'bg-white text-[#0F172A]'
                    : 'text-white/75 hover:bg-white/10 hover:text-white',
                )}
              >
                {p.name || 'Page'}
              </button>
            ))}
          </div>
        )}

        <div className="flex shrink-0 items-center gap-1 rounded-lg bg-white/10 p-0.5">
          <button
            type="button"
            aria-label="Desktop preview"
            onClick={() => setDevice('desktop')}
            className={cn(
              'rounded-md p-1.5 transition-colors',
              device === 'desktop' ? 'bg-white text-[#0F172A]' : 'text-white/70 hover:text-white',
            )}
          >
            <Monitor className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Tablet preview"
            onClick={() => setDevice('tablet')}
            className={cn(
              'rounded-md p-1.5 transition-colors',
              device === 'tablet' ? 'bg-white text-[#0F172A]' : 'text-white/70 hover:text-white',
            )}
          >
            <Tablet className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Mobile preview"
            onClick={() => setDevice('mobile')}
            className={cn(
              'rounded-md p-1.5 transition-colors',
              device === 'mobile' ? 'bg-white text-[#0F172A]' : 'text-white/70 hover:text-white',
            )}
          >
            <Smartphone className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      <main className="relative min-h-0 flex-1 overflow-hidden">
        <BuilderProvider initialPage={currentPage}>
          <CanvasDndProvider>
            <CanvasEngine>
              <CanvasViewport>
                <CanvasRenderer
                  pageId={currentPage.id}
                  sections={sections}
                  navbar={currentPage.navbar}
                  footer={currentPage.footer}
                  globalStyles={currentPage.globalStyles || website.content?.globalStyles || pages[0]?.globalStyles || {}}
                />
              </CanvasViewport>
            </CanvasEngine>
          </CanvasDndProvider>
        </BuilderProvider>
      </main>
    </div>
  );
}
