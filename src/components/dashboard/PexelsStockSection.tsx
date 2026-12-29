import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Film,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Play,
  Plus,
  Save,
  Search,
  X,
} from 'lucide-react';
import {
  getCuratedStockPhotos,
  getPopularStockVideos,
  searchStockPhotos,
  searchStockVideos,
} from '@/api/stock';
import {
  videoFileUrl,
  videoName,
  videoThumb,
  videoThumbnails,
  type PexelsMediaType,
  type PexelsOrientation,
  type PexelsPhoto,
  type PexelsPhotoFilters,
  type PexelsSize,
  type PexelsVideo,
  type PexelsVideoFilters,
} from '@/api/pexels';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { dashboardSearchInputClass } from '@/components/dashboard/DashboardPageShell';
import { cn } from '@/lib/utils';
import { parseStockSearchQuery } from '@/lib/stockSearch';
import { STOCK_LIBRARY, findStockLibraryCategory } from '@/data/stockLibrary';

const PAGE_SIZE = 20;

const ORIENTATIONS: { id: '' | PexelsOrientation; label: string }[] = [
  { id: '', label: 'Any' },
  { id: 'landscape', label: 'Landscape' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'square', label: 'Square' },
];

const SIZES: { id: '' | PexelsSize; label: string }[] = [
  { id: '', label: 'Any size' },
  { id: 'large', label: 'Large' },
  { id: 'medium', label: 'Medium' },
  { id: 'small', label: 'Small' },
];

const COLORS = [
  { id: 'white', swatch: '#FFFFFF' },
  { id: 'black', swatch: '#000000' },
  { id: 'gray', swatch: '#9E9E9E' },
  { id: 'red', swatch: '#F44336' },
  { id: 'orange', swatch: '#FF9800' },
  { id: 'yellow', swatch: '#FFEB3B' },
  { id: 'green', swatch: '#4CAF50' },
  { id: 'turquoise', swatch: '#00BCD4' },
  { id: 'blue', swatch: '#2196F3' },
  { id: 'violet', swatch: '#9C27B0' },
  { id: 'pink', swatch: '#E91E63' },
] as const;

const MEDIA_TYPES: { id: PexelsMediaType; label: string }[] = [
  { id: 'images', label: 'Images' },
  { id: 'videos', label: 'Videos' },
];

const CATEGORIES: { id: string; label: string }[] = [
  { id: '', label: 'All Images' },
  { id: 'nature', label: 'Nature' },
  { id: 'landscape', label: 'Landscape' },
  { id: 'people', label: 'People' },
  { id: 'office', label: 'Office' },
  { id: 'food', label: 'Food' },
  { id: 'technology', label: 'Technology' },
  { id: 'texture', label: 'Texture' },
];

function photoName(photo: PexelsPhoto) {
  return (photo.alt || `Photo by ${photo.photographer}`).slice(0, 80);
}

function photoUrl(photo: PexelsPhoto) {
  return photo.src.original || photo.src.large2x || photo.src.large || photo.src.medium;
}

function photoSrc(photo: PexelsPhoto) {
  return photo.src.medium || photo.src.small || photo.src.large;
}

function formatDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function cardAspect(photo: { width?: number; height?: number }, compact?: boolean) {
  const w = Number(photo?.width) || 1200;
  const h = Number(photo?.height) || 800;
  const ratio = w / Math.max(h, 1);
  const min = compact ? 0.82 : 0.62;
  const max = compact ? 1.35 : 1.7;
  const clamped = Math.min(max, Math.max(min, ratio));
  return `${clamped} / 1`;
}

function getPageNumbers(current: number, total: number): (number | string)[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const windowSize = 5;
  let start = Math.max(1, current - 2);
  let end = start + windowSize - 1;

  if (end > total) {
    end = total;
    start = Math.max(1, end - windowSize + 1);
  }

  const pages: (number | string)[] = [];

  if (start > 1) {
    pages.push(1);
    if (start > 2) {
      pages.push('...');
    }
  }

  for (let i = start; i <= end; i++) {
    if (!pages.includes(i)) {
      pages.push(i);
    }
  }

  if (end < total) {
    pages.push('...');
  }

  return pages;
}

type StockPreview =
  | { kind: 'image'; photo: PexelsPhoto }
  | { kind: 'video'; video: PexelsVideo };

function VideoThumb({ video, className }: { video: PexelsVideo; className?: string }) {
  const sources = useMemo(() => videoThumbnails(video), [video]);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const src = sources[Math.min(index, Math.max(0, sources.length - 1))];
  if (!src) {
    return <div className={cn('h-full w-full bg-slate-800', className)} />;
  }
  return (
    <>
      {!loaded && <div className="absolute inset-0 animate-pulse bg-slate-200" aria-hidden="true" />}
      <img
        src={src}
        alt={videoName(video)}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className={cn(className, 'transition-opacity duration-300', loaded ? 'opacity-100' : 'opacity-0')}
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (index < sources.length - 1) {
            setIndex((current) => current + 1);
          } else {
            setLoaded(true);
          }
        }}
      />
    </>
  );
}

function StockPhotoThumb({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {!loaded && <div className="absolute inset-0 animate-pulse bg-slate-200" aria-hidden="true" />}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={cn(className, 'transition-opacity duration-300', loaded ? 'opacity-100' : 'opacity-0')}
      />
    </>
  );
}

function SelectBadge({ selected, onToggle }: { selected: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-label={selected ? 'Deselect' : 'Select'}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.stopPropagation();
        }
      }}
      className={cn(
        'absolute right-2.5 top-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full shadow-sm',
        selected ? 'bg-emerald-500 text-white' : 'bg-white/90 text-slate-500'
      )}
    >
      {selected ? <Check className="h-3.5 w-3.5" strokeWidth={2.75} /> : <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />}
    </button>
  );
}

function StockCredit({ name, url }: { name?: string; url?: string }) {
  const label = `By ${name || 'a Pexels creator'} on Pexels`;
  if (!url?.startsWith('https://')) return <span>{label}</span>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="underline hover:text-[#0F172A]">
      {label}
    </a>
  );
}

function pillClass(active: boolean) {
  return cn(
    'shrink-0 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-colors sm:px-3 sm:text-xs',
    'min-h-8 touch-manipulation',
    active ? 'bg-[#111827] text-white' : 'bg-white text-[#6b7280] hover:bg-slate-50'
  );
}

const filterScrollClass =
  'flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible';

export function PexelsStockSection({
  query,
  importingId,
  onClearQuery,
  onCopy,
  onAddToLibrary,
  onSaveToLibrary,
  layout = 'page',
  filtersOpen = true,
}: {
  query: string;
  importingId: string | null;
  onClearQuery?: () => void;
  onCopy?: (id: string, url: string) => void;
  onAddToLibrary: (item: { name: string; url: string; media: 'image' | 'video'; provider?: string; providerId?: string | number }) => void | Promise<void>;
  onSaveToLibrary?: (item: { name: string; url: string; media: 'image' | 'video'; provider?: string; providerId?: string | number }) => void | Promise<void>;
  layout?: 'page' | 'panel';
  filtersOpen?: boolean;
}) {
  const { requestsVideos, term } = parseStockSearchQuery(query);
  const [mediaType, setMediaType] = useState<PexelsMediaType>(() => requestsVideos ? 'videos' : 'images');
  const prevQueryRef = useRef(query);
  const prevTermRef = useRef(term);

  useEffect(() => {
    if (query !== prevQueryRef.current) {
      prevQueryRef.current = query;
      if (requestsVideos) {
        setMediaType('videos');
      }
    }
  }, [query, requestsVideos]);

  const isVideo = mediaType === 'videos';
  const [photos, setPhotos] = useState<PexelsPhoto[]>([]);
  const [videos, setVideos] = useState<PexelsVideo[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState('');
  const [business, setBusiness] = useState('');
  const [showLiveResults, setShowLiveResults] = useState(false);
  const [orientation, setOrientation] = useState<'' | PexelsOrientation>('');
  const [size, setSize] = useState<'' | PexelsSize>('');
  const [color, setColor] = useState('');
  const [selectedMap, setSelectedMap] = useState<Map<string, PexelsPhoto | PexelsVideo>>(new Map());
  const selectedIds = useMemo(() => new Set(selectedMap.keys()), [selectedMap]);
  const [copiedUrlId, setCopiedUrlId] = useState<string | null>(null);
  const [preview, setPreview] = useState<StockPreview | null>(null);
  const gridTopRef = useRef<HTMLDivElement>(null);
  const loadLockRef = useRef(false);
  const isPanel = layout === 'panel';
  const businessCategory = findStockLibraryCategory(business);
  const searchQuery = [term, category || businessCategory?.searchTerm].filter(Boolean).join(' ');
  const hasFilters = Boolean(orientation || size || (!isPanel && !isVideo && color));
  // A business type opens on our hand-picked set. Typing, filtering or asking for more goes to live Pexels search.
  const readySet = businessCategory && !term && !hasFilters && !showLiveResults ? businessCategory : undefined;
  const filterKey = `${mediaType}|${searchQuery}|${orientation}|${size}|${isPanel || isVideo ? '' : color}|${readySet?.id ?? ''}`;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchPage = async (nextPage: number) => {
    if (readySet) {
      const items = isVideo ? readySet.videos : readySet.photos;
      return { items: nextPage === 1 ? items : [], total: items.length, next: undefined };
    }
    if (isVideo) {
      const options: PexelsVideoFilters = { page: nextPage, perPage: PAGE_SIZE, orientation, size };
      const result = searchQuery || orientation || size
        ? await searchStockVideos(searchQuery || 'workspace', options)
        : await getPopularStockVideos({ page: nextPage, perPage: PAGE_SIZE });
      return { items: result.videos || [], total: result.total_results || result.videos?.length || 0, next: result.next_page };
    }
    const options: PexelsPhotoFilters = { page: nextPage, perPage: PAGE_SIZE, orientation, size, color: isPanel ? '' : color };
    const result = searchQuery || hasFilters
      ? await searchStockPhotos(searchQuery || 'workspace', options)
      : await getCuratedStockPhotos({ page: nextPage, perPage: PAGE_SIZE });
    return { items: result.photos || [], total: result.total_results || result.photos?.length || 0, next: result.next_page };
  };

  const filterRef = useRef(filterKey);
  useEffect(() => {
    if (filterRef.current !== filterKey) {
      filterRef.current = filterKey;
      setPhotos([]);
      setVideos([]);
      setHasMore(true);
      setSelectedMap(new Map());
      setLoading(true);
      if (page !== 1) {
        setPage(1);
        return;
      }
    }
    let cancelled = false;
    let started = false;
    loadLockRef.current = true;
    const isTyping = term !== prevTermRef.current;
    prevTermRef.current = term;
    const timer = window.setTimeout(async () => {
      started = true;
      if (page === 1) setLoading(true);
      else setLoadingMore(true);
      setError(null);
      try {
        const result = await fetchPage(page);
        if (cancelled) return;
        const incoming = result.items;

        if (incoming.length === 0 && page > 1) {
          // Safeguard: deep page has no results — adjust total to known items and step back to last valid page
          setHasMore(false);
          setTotal((page - 1) * PAGE_SIZE);
          setPage((prev) => Math.max(1, prev - 1));
          return;
        }

        if (isVideo) {
          setVideos(incoming as PexelsVideo[]);
          setPhotos([]);
        } else {
          setPhotos(incoming as PexelsPhoto[]);
          setVideos([]);
        }

        if (incoming.length < PAGE_SIZE) {
          // Reached true last page (fewer than 20 items returned)
          setHasMore(false);
          setTotal((page - 1) * PAGE_SIZE + incoming.length);
        } else {
          // Full page returned: has next if next_page is present OR if page * PAGE_SIZE < total
          const hasNext = Boolean(result.next) || (result.total > 0 ? page * PAGE_SIZE < result.total : true);
          setHasMore(hasNext);
          setTotal(result.total || incoming.length || 0);
        }
      } catch (err) {
        if (cancelled) return;
        if (page === 1) {
          setPhotos([]);
          setVideos([]);
          setTotal(0);
        }
        setHasMore(false);
        setError(err instanceof Error ? err.message : (isVideo ? 'Could not load stock videos' : 'Could not load stock photos'));
      } finally {
        loadLockRef.current = false;
        if (!cancelled) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    }, isTyping && page === 1 ? 400 : 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (!started) loadLockRef.current = false;
    };
  }, [filterKey, page, term, isVideo]);

  const itemsCount = isVideo ? videos.length : photos.length;
  const startItem = total === 0 || itemsCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = total === 0 || itemsCount === 0 ? 0 : Math.min(startItem + itemsCount - 1, total);

  const toggleSelected = (item: PexelsPhoto | PexelsVideo) => {
    const id = String(item.id);
    setSelectedMap((current) => {
      const next = new Map(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.set(id, item);
      }
      return next;
    });
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage === page || (total > 0 && newPage > totalPages) || loading || loadingMore) return;
    setPage(newPage);
    gridTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const chooseBusiness = (id: string) => {
    setBusiness(business === id ? '' : id);
    setCategory('');
    setShowLiveResults(false);
  };

  const chooseCategory = (id: string) => {
    setCategory(category === id ? '' : id);
    setBusiness('');
    setShowLiveResults(false);
  };

  const clearFilters = () => {
    setCategory('');
    setBusiness('');
    setShowLiveResults(false);
    setOrientation('');
    setSize('');
    setColor('');
    onClearQuery?.();
  };

  const applySelected = async () => {
    const items = Array.from(selectedMap.values());
    for (const item of items) {
      if ('video_files' in item) {
        const url = videoFileUrl(item);
        if (url) {
          await onAddToLibrary({ name: videoName(item), url, media: 'video', provider: 'pexels', providerId: item.id });
          setSelectedMap((current) => {
            const next = new Map(current);
            next.delete(String(item.id));
            return next;
          });
        }
      } else {
        await onAddToLibrary({ name: photoName(item), url: photoUrl(item), media: 'image', provider: 'pexels', providerId: item.id });
        setSelectedMap((current) => {
          const next = new Map(current);
          next.delete(String(item.id));
          return next;
        });
      }
    }
  };

  return (
    <div className={cn(!isPanel && 'min-w-0 space-y-3 pb-24', isPanel && 'flex h-full min-h-0 flex-col')}>
      <div className={cn(isPanel ? 'min-h-0 flex-1 space-y-3 overflow-y-auto p-3' : 'min-w-0 space-y-3')}>
        {(!isPanel || filtersOpen) && (
          <div className={cn('rounded-2xl bg-white px-3 py-3 sm:px-4 sm:py-3.5', isPanel && 'animate-in fade-in slide-in-from-top-2 duration-200')}>
            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-3">
                <div className="min-w-0">
                  <p className="mb-1.5 text-[11px] font-medium text-slate-400">Type</p>
                  <div className={filterScrollClass}>
                    {MEDIA_TYPES.map((option) => (
                      <button key={option.id} type="button" onClick={() => setMediaType(option.id)} className={pillClass(mediaType === option.id)}>
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
                {!isPanel && !isVideo && (
                  <div className="min-w-0">
                    <p className="mb-1.5 text-[11px] font-medium text-slate-400">Color</p>
                    <div className="inline-flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {COLORS.map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          title={option.id}
                          aria-label={`Filter by ${option.id} color`}
                          onClick={() => setColor(color === option.id ? '' : option.id)}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-110 touch-manipulation"
                        >
                          <span
                            className={cn(
                              'h-4 w-4 rounded-full border border-slate-200 shadow-sm transition-all',
                              color === option.id && 'ring-2 ring-[#111827] ring-offset-1'
                            )}
                            style={{ backgroundColor: option.swatch }}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="min-w-0">
                  <p className="mb-1.5 text-[11px] font-medium text-slate-400">Orientation</p>
                  <div className={filterScrollClass}>
                    {ORIENTATIONS.map((option) => (
                      <button key={option.id || 'any-shape'} type="button" onClick={() => setOrientation(orientation === option.id ? '' : option.id)} className={pillClass(orientation === option.id)}>
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="mb-1.5 text-[11px] font-medium text-slate-400">Size</p>
                  <div className={filterScrollClass}>
                    {SIZES.map((option) => (
                      <button key={option.id || 'any-size'} type="button" onClick={() => setSize(size === option.id ? '' : option.id)} className={pillClass(size === option.id)}>
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="ml-auto shrink-0 text-xs font-medium text-slate-400 hover:text-slate-700"
                >
                  Clear all filters
                </button>
              </div>
              <div className="min-w-0">
                <p className="mb-1.5 text-[11px] font-medium text-slate-400">Business type</p>
                <div className={cn(filterScrollClass, 'gap-1.5')}>
                  {STOCK_LIBRARY.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={business === item.id}
                      onClick={() => chooseBusiness(item.id)}
                      className={pillClass(business === item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="min-w-0">
                <p className="mb-1.5 text-[11px] font-medium text-slate-400">Category</p>
                <div className={cn(filterScrollClass, 'gap-1.5')}>
                  {CATEGORIES.map((item) => (
                    <button
                      key={item.id || 'all'}
                      type="button"
                      onClick={() => chooseCategory(item.id)}
                      className={pillClass(category === item.id && !business)}
                    >
                      {item.id === '' ? (isVideo ? 'All Videos' : 'All Images') : item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {(term || category || business || orientation || size || (!isVideo && color)) && (
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-slate-500 sm:text-sm">
            <span className="shrink-0">Filtered for</span>
            {term && (
              <button type="button" onClick={onClearQuery} className="inline-flex min-h-8 max-w-full items-center gap-1 truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                <span className="truncate">“{term}”</span> <X className="h-3 w-3 shrink-0" />
              </button>
            )}
            {category && (
              <button type="button" onClick={() => setCategory('')} className="inline-flex min-h-8 max-w-full items-center gap-1 truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                <span className="truncate">“{category}”</span> <X className="h-3 w-3 shrink-0" />
              </button>
            )}
            {businessCategory && (
              <button type="button" aria-label={`Remove ${businessCategory.label} filter`} onClick={() => chooseBusiness(business)} className="inline-flex min-h-8 max-w-full items-center gap-1 truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                <span className="truncate">{businessCategory.label}</span> <X className="h-3 w-3 shrink-0" />
              </button>
            )}
            {orientation && (
              <button type="button" aria-label={`Remove ${orientation} filter`} onClick={() => setOrientation('')} className="inline-flex min-h-8 max-w-full items-center gap-1 truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-700">
                <span className="truncate">{orientation}</span> <X className="h-3 w-3 shrink-0" />
              </button>
            )}
            {size && (
              <button type="button" aria-label={`Remove ${size} filter`} onClick={() => setSize('')} className="inline-flex min-h-8 max-w-full items-center gap-1 truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-700">
                <span className="truncate">{size}</span> <X className="h-3 w-3 shrink-0" />
              </button>
            )}
            {!isVideo && color && (
              <button type="button" aria-label={`Remove ${color} color filter`} onClick={() => setColor('')} className="inline-flex min-h-8 max-w-full items-center gap-1.5 truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-700">
                <span className="h-2.5 w-2.5 rounded-full border border-slate-300" style={{ backgroundColor: COLORS.find((c) => c.id === color)?.swatch || color }} />
                <span className="truncate">{color}</span> <X className="h-3 w-3 shrink-0" />
              </button>
            )}
          </div>
        )}

        {readySet && (
          <p className="text-xs text-slate-500">
            {`Hand-picked for ${readySet.label}. Free for commercial use under the `}
            <a href="https://www.pexels.com/license/" target="_blank" rel="noopener noreferrer" className="underline hover:text-slate-700">
              Pexels licence
            </a>
            .
          </p>
        )}

        {loading && itemsCount === 0 ? (
          <div className="flex h-[280px] flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-[#111827]" />
            <p className="text-sm font-medium">{isVideo ? 'Loading stock videos…' : 'Loading stock photos…'}</p>
          </div>
        ) : error && itemsCount === 0 ? (
          <div className="flex h-[280px] flex-col items-center justify-center gap-2 rounded-2xl bg-slate-50 px-6 text-center">
            {isVideo ? <Film className="h-8 w-8 opacity-40" /> : <ImageIcon className="h-8 w-8 opacity-40" />}
            <p className="text-sm font-bold text-[#111827]">{isVideo ? 'Stock videos unavailable' : 'Stock photos unavailable'}</p>
            <p className="max-w-md text-xs text-slate-500">{error.replace(/\.+$/, '')}. Ensure the API is reachable and PEXELS_API_KEY is set on the backend server.</p>
          </div>
        ) : itemsCount === 0 ? (
          <div className="flex h-[280px] flex-col items-center justify-center gap-2 rounded-2xl bg-slate-50 text-center">
            <p className="text-sm font-bold text-[#111827]">No {isVideo ? 'videos' : 'photos'} match these filters</p>
            <p className="text-xs text-slate-500">Clear a filter or try another search term.</p>
          </div>
        ) : (
          <>
            <div ref={gridTopRef} />
            <div className={cn(
              isPanel ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5',
              loadingMore && 'opacity-60 pointer-events-none transition-opacity duration-150'
            )}>
              {isVideo
                ? videos.map((video) => {
                  const id = String(video.id);
                  const selected = selectedIds.has(id);
                  const portrait = video.height > video.width;
                  return (
                    <div
                      key={`video-${video.id}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => setPreview({ kind: 'video', video })}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setPreview({ kind: 'video', video });
                        }
                      }}
                      className={cn(
                        'group relative w-full cursor-pointer overflow-hidden rounded-2xl bg-slate-100',
                        selected && 'ring-2 ring-emerald-500 ring-offset-2'
                      )}
                      style={{ aspectRatio: cardAspect(video, isPanel) }}
                    >
                      <VideoThumb
                        video={video}
                        className={cn('h-full w-full', portrait ? 'object-cover object-center' : 'object-cover')}
                      />
                      <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/10">
                        <span className={cn('flex items-center justify-center rounded-full bg-white/90 text-[#111827] shadow', isPanel ? 'h-11 w-11' : 'h-9 w-9')}>
                          <Play className={cn('fill-current', isPanel ? 'h-5 w-5' : 'h-4 w-4')} />
                        </span>
                      </span>
                      <span className="absolute left-2.5 bottom-2.5 rounded-md bg-black/45 px-1.5 py-0.5 text-[10px] font-medium text-white">
                        {formatDuration(video.duration)} · {video.width} × {video.height}
                      </span>
                      <SelectBadge selected={selected} onToggle={() => toggleSelected(video)} />
                    </div>
                  );
                })
                : photos.map((photo) => {
                  const id = String(photo.id);
                  const selected = selectedIds.has(id);
                  const portrait = photo.height > photo.width;
                  return (
                    <div
                      key={photo.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setPreview({ kind: 'image', photo })}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setPreview({ kind: 'image', photo });
                        }
                      }}
                      className={cn(
                        'group relative w-full cursor-pointer overflow-hidden rounded-2xl bg-slate-100',
                        selected && 'ring-2 ring-emerald-500 ring-offset-2'
                      )}
                      style={{ aspectRatio: cardAspect(photo, isPanel) }}
                    >
                      <StockPhotoThumb
                        src={photoSrc(photo)}
                        alt={photo.alt || photoName(photo)}
                        className={cn('h-full w-full', portrait ? 'object-cover object-center' : 'object-cover')}
                      />
                      <span className="absolute left-2.5 bottom-2.5 rounded-md bg-black/45 px-1.5 py-0.5 text-[10px] font-medium text-white">
                        {photo.width} × {photo.height}
                      </span>
                      <SelectBadge selected={selected} onToggle={() => toggleSelected(photo)} />
                    </div>
                  );
                })}
            </div>
            {loadingMore && (
              <div className="flex items-center justify-center gap-2 py-3 text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-[#111827]" />
                <p className="text-xs font-medium">{isVideo ? 'Loading more videos…' : 'Loading more photos…'}</p>
              </div>
            )}
          </>
        )}

        {readySet && !loading && (
          <div className="flex justify-center pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowLiveResults(true)}
              className="h-9 rounded-full border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              See more {isVideo ? 'videos' : 'photos'} from Pexels
            </Button>
          </div>
        )}

        <div className="flex flex-col gap-3.5 border-t border-slate-100 pt-6 pb-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <p className="text-center text-xs font-medium text-slate-500 sm:text-left">
            Showing {startItem.toLocaleString()}–{endItem.toLocaleString()} of {total.toLocaleString()} {isVideo ? 'videos' : 'photos'}
          </p>

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-1 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1 || loading || loadingMore}
                onClick={() => handlePageChange(page - 1)}
                className="h-8 gap-1 rounded-lg border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span className="hidden min-[480px]:inline">Previous</span>
              </Button>

              <div className="flex items-center gap-1">
                {getPageNumbers(page, totalPages).map((p, idx) =>
                  typeof p === 'number' ? (
                    <button
                      key={`page-${p}`}
                      type="button"
                      disabled={loading || loadingMore}
                      onClick={() => handlePageChange(p)}
                      aria-current={page === p ? 'page' : undefined}
                      className={cn(
                        'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors',
                        page === p
                          ? 'bg-[#111827] text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      )}
                    >
                      {p}
                    </button>
                  ) : (
                    <span key={`ellipsis-${idx}`} className="flex h-8 w-5 items-center justify-center text-xs text-slate-400">
                      …
                    </span>
                  )
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!hasMore || page >= totalPages || loading || loadingMore}
                onClick={() => handlePageChange(page + 1)}
                className="h-8 gap-1 rounded-lg border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <span className="hidden min-[480px]:inline">Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {selectedIds.size > 0 && !preview && (
        isPanel ? (
          <div className="shrink-0 bg-white p-2">
            <div className="flex items-center gap-2 rounded-full bg-[#111827] px-2 py-1.5 text-white">
              <span className="min-w-0 flex-1 truncate px-2 text-[11px] font-medium">
                {selectedIds.size} {selectedIds.size === 1 ? (isVideo ? 'video' : 'photo') : (isVideo ? 'videos' : 'photos')} selected
              </span>
              <Button
                type="button"
                disabled={Boolean(importingId)}
                onClick={() => void applySelected()}
                className="h-8 shrink-0 rounded-full bg-white px-3 text-[11px] font-semibold text-[#111827] hover:bg-slate-100"
              >
                {importingId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Add to assets'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[250] flex justify-center px-3 sm:bottom-6">
            <div className="pointer-events-auto flex w-full max-w-lg items-center gap-2 rounded-full bg-[#111827] px-2 py-1.5 text-white shadow-lg animate-in fade-in slide-in-from-bottom-3 duration-200">
              <span className="min-w-0 flex-1 truncate px-2 text-[11px] font-medium sm:text-xs">
                {selectedIds.size} {selectedIds.size === 1 ? (isVideo ? 'video' : 'photo') : (isVideo ? 'videos' : 'photos')} selected
              </span>
              <Button
                type="button"
                disabled={Boolean(importingId)}
                onClick={() => void applySelected()}
                className="h-8 shrink-0 rounded-full bg-white px-3 text-[11px] font-semibold text-[#111827] hover:bg-slate-100"
              >
                {importingId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Add to assets'}
              </Button>
            </div>
          </div>
        )
      )}

      <Dialog open={Boolean(preview)} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <DialogContent
          overlayClassName="z-[260]"
          className={cn(
            'z-[261] flex max-h-[min(92dvh,52rem)] w-[calc(100vw-1.5rem)] flex-col gap-0 overflow-hidden p-0',
            'rounded-2xl border-0 bg-white shadow-2xl sm:max-w-4xl',
            '[&>button]:right-3 [&>button]:top-3 [&>button]:text-[#0F172A] [&>button]:hover:bg-slate-100',
            '[&>button>svg]:mr-0 [&>button>svg]:h-5 [&>button>svg]:w-5',
          )}
        >
          <DialogHeader className="shrink-0 px-4 py-3 pr-12 sm:px-5 sm:py-4">
            <DialogTitle className="truncate text-left text-sm font-semibold text-[#0F172A] sm:text-base">
              {preview?.kind === 'video'
                ? videoName(preview.video)
                : preview?.kind === 'image'
                  ? photoName(preview.photo)
                  : 'Stock preview'}
            </DialogTitle>
          </DialogHeader>

          <div className="flex min-h-0 flex-1 items-center justify-center bg-[#0F172A] p-3 sm:p-6">
            {preview?.kind === 'video' ? (
              <video
                key={preview.video.id}
                src={videoFileUrl(preview.video)}
                poster={videoThumb(preview.video)}
                controls
                autoPlay
                playsInline
                className="max-h-[min(58dvh,32rem)] w-full max-w-full rounded-lg bg-black sm:max-h-[min(68dvh,38rem)]"
              />
            ) : preview?.kind === 'image' ? (
              <img
                src={photoUrl(preview.photo)}
                alt={photoName(preview.photo)}
                className="max-h-[min(58dvh,32rem)] max-w-full rounded-lg object-contain sm:max-h-[min(68dvh,38rem)]"
              />
            ) : null}
          </div>

          {preview && (
            <div className="flex shrink-0 flex-col gap-3 bg-[#fcf8fa] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="min-w-0 truncate text-[11px] text-[#76777d] sm:text-xs">
                <span className="uppercase tracking-wider">{preview.kind === 'video' ? 'Video' : 'Image'}</span>
                <span className="mx-1">·</span>
                <span>
                  {preview.kind === 'video'
                    ? `${preview.video.width} × ${preview.video.height}`
                    : `${preview.photo.width} × ${preview.photo.height}`}
                </span>
                {preview.kind === 'video' && (
                  <>
                    <span className="mx-1">·</span>
                    <span>{formatDuration(preview.video.duration)}</span>
                  </>
                )}
                <span className="mx-1">·</span>
                <StockCredit
                  name={preview.kind === 'video' ? preview.video.user?.name : preview.photo.photographer}
                  url={preview.kind === 'video' ? preview.video.user?.url : preview.photo.photographer_url}
                />
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#c6c6cd] bg-white px-3 text-xs font-medium text-[#0F172A] hover:bg-[#eae7e9]"
                  onClick={() => {
                    const url = preview.kind === 'video'
                      ? videoFileUrl(preview.video)
                      : photoUrl(preview.photo);
                    if (url) window.open(url, '_blank', 'noopener,noreferrer');
                  }}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Preview
                </button>
                {onCopy && (
                  <button
                    type="button"
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#c6c6cd] bg-white px-3 text-xs font-medium text-[#0F172A] hover:bg-[#eae7e9]"
                    onClick={() => {
                      const url = preview.kind === 'video'
                        ? videoFileUrl(preview.video)
                        : photoUrl(preview.photo);
                      const id = String(preview.kind === 'video' ? preview.video.id : preview.photo.id);
                      if (!url) return;
                      onCopy(id, url);
                      setCopiedUrlId(id);
                      setTimeout(() => setCopiedUrlId((curr) => (curr === id ? null : curr)), 2000);
                    }}
                  >
                    {copiedUrlId === String(preview.kind === 'video' ? preview.video.id : preview.photo.id) ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy link
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  disabled={Boolean(importingId)}
                  className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-[#131924] px-3 text-xs font-medium text-white hover:bg-[#202838] disabled:opacity-60"
                  onClick={() => {
                    const item = preview.kind === 'video'
                      ? { name: videoName(preview.video), url: videoFileUrl(preview.video), media: 'video' as const, provider: 'pexels', providerId: preview.video.id }
                      : { name: photoName(preview.photo), url: photoUrl(preview.photo), media: 'image' as const, provider: 'pexels', providerId: preview.photo.id };
                    if (!item.url) return;
                    void (onSaveToLibrary || onAddToLibrary)(item);
                    setPreview(null);
                  }}
                >
                  {importingId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Save
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function PexelsStockBrowser({
  query,
  onQueryChange,
  importingId,
  onAddToLibrary,
  onSaveToLibrary,
  onCopy,
  onClose,
  layout,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  importingId: string | null;
  onAddToLibrary: (item: { name: string; url: string; media: 'image' | 'video'; provider?: string; providerId?: string | number }) => void | Promise<void>;
  onSaveToLibrary?: (item: { name: string; url: string; media: 'image' | 'video'; provider?: string; providerId?: string | number }) => void | Promise<void>;
  onCopy?: (id: string, url: string) => void;
  onClose?: () => void;
  layout?: 'page' | 'panel';
}) {
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <div className="sticky top-0 z-20 shrink-0 bg-white px-4 pb-3 pt-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787778]" />
            <Input
              placeholder="Search stock photos and videos…"
              className={cn(dashboardSearchInputClass, 'h-9 rounded-full pl-9')}
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
            />
          </div>
          {onClose && (
            <button
              type="button"
              aria-label="Close Pexels"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#0F172A] hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:px-5">
        <PexelsStockSection
          query={query}
          importingId={importingId}
          onClearQuery={() => onQueryChange('')}
          onCopy={onCopy}
          onAddToLibrary={onAddToLibrary}
          onSaveToLibrary={onSaveToLibrary}
          layout={layout}
        />
      </div>
    </div>
  );
}

export { cardAspect, formatDuration, getPageNumbers, photoName, photoUrl, videoFileUrl, videoName };
