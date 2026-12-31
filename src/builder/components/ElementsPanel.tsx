import { useMemo, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import useBuilderStore from '@/store/useBuilderStore';
import { CATALOG_CATEGORIES, ELEMENT_CATALOG, PREBUILT_CATALOG, footerFromCatalog, navbarFromCatalog, type CatalogItem } from '@/builder/catalog';
import { paletteDragId, type PaletteDragData } from '@/builder/dnd';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';

/**
 * WS-010: a click on Hero (or any section) did add it, but at the end of the page and out of
 * view, with nothing on screen to show it, so the first click looked like it did nothing and
 * people clicked again. Bring the new node into view once the canvas has rendered it.
 */
export function revealCanvasNode(nodeId: string | null | undefined, kind: 'section' | 'node' = 'node') {
  if (!nodeId || typeof window === 'undefined') return;
  const reveal = () => {
    const node = document.querySelector(`[data-canvas-node="${CSS.escape(nodeId)}"]`) as HTMLElement | null;
    if (!node) return;
    const target = kind === 'section' ? ((node.closest('[data-canvas-kind="section"]') as HTMLElement | null) ?? node) : node;
    target.scrollIntoView?.({ behavior: 'smooth', block: kind === 'section' ? 'start' : 'nearest' });
  };
  // Two frames: one for the store update to render, one for layout.
  window.requestAnimationFrame(() => window.requestAnimationFrame(reveal));
}

function CatalogCard({ item, onAdd }: { item: CatalogItem; onAdd: (item: CatalogItem) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: paletteDragId(item),
    data: {
      source: 'palette',
      itemKind: item.kind,
      catalogId: item.id,
      name: item.name,
      elementType: item.elementType,
    } satisfies PaletteDragData,
  });

  return (
    <div
      ref={setNodeRef}
      role="button"
      tabIndex={0}
      onClick={() => onAdd(item)}
      aria-label={`Add ${item.name}`}
      title={`Drag ${item.name} onto the canvas, or click to add`}
      className={cn(
        'flex cursor-grab flex-col gap-1.5 rounded-lg border border-slate-100 bg-white p-2 text-left hover:shadow-[0_4px_4px_-2px_rgba(8,12,22,0.28)] active:cursor-grabbing',
        isDragging && 'opacity-40'
      )}
      style={{ touchAction: 'none' }}
      {...listeners}
      {...attributes}
      onPointerDown={(event) => {
        listeners?.onPointerDown?.(event);
        event.stopPropagation();
      }}
      onKeyDown={(event) => {
        // WS-010: Enter/Space add the item. This handler sits after {...listeners} so dnd-kit's
        // keyboard sensor no longer turns Enter/Space into a drag that adds nothing.
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          onAdd(item);
          return;
        }
        listeners?.onKeyDown?.(event);
      }}
    >
      <div className="flex w-full min-w-0 items-center gap-1.5">
        <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-md bg-[#0F172A] text-white">
          <item.icon className="h-2.5 w-2.5" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <p className="min-w-0 text-xs font-medium leading-snug text-slate-900 whitespace-normal [overflow-wrap:normal] [word-break:normal]">{item.name}</p>
      </div>
      <p className="text-xs leading-snug text-slate-600">{item.description}</p>
    </div>
  );
}

export function ElementsPanel() {
  const addCanvasElement = useBuilderStore((state) => state.addCanvasElement);
  const addCanvasContainer = useBuilderStore((state) => state.addCanvasContainer);
  const addCanvasSection = useBuilderStore((state) => state.addCanvasSection);
  const updateFooter = useBuilderStore((state) => state.updateFooter);
  const updateNavbar = useBuilderStore((state) => state.updateNavbar);
  const selectNode = useBuilderStore((state) => state.selectNode);
  const getActivePage = useBuilderStore((state) => state.getActivePage);
  const [query, setQuery] = useState('');

  const items = useMemo(() => [...ELEMENT_CATALOG, ...PREBUILT_CATALOG], []);
  const grouped = CATALOG_CATEGORIES.map((category) => ({
    name: category,
    items: items.filter((item) => {
      const matchesCategory = item.category === category;
      const q = query.trim().toLowerCase();
      const matchesQuery = !q || item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    }),
  })).filter((group) => group.items.length > 0);

  const handleAdd = (item: CatalogItem) => {
    if (item.kind === 'element' && item.elementType) {
      revealCanvasNode(addCanvasElement(item.elementType, item.id));
      return;
    }
    if (item.kind === 'container') {
      revealCanvasNode(addCanvasContainer());
      return;
    }
    if (item.kind === 'navbar') {
      const page = getActivePage();
      const preset = item.createNavbar?.() || navbarFromCatalog(item.id);
      updateNavbar({ ...preset, id: page?.navbar?.id || preset.id });
      selectNode('navbar', 'navbar');
      return;
    }
    if (item.kind === 'footer') {
      const page = getActivePage();
      const siteName = useBuilderStore.getState().getActiveWebsite()?.name;
      const preset = footerFromCatalog(item.id, siteName);
      updateFooter({ ...preset, id: page?.footer?.id || preset.id });
      selectNode('footer', 'footer');
      return;
    }
    if (item.createPrebuilt) {
      const addedId = addCanvasSection(item.createPrebuilt());
      if (addedId) {
        revealCanvasNode(addedId, 'section');
        toast({ title: `${item.name} added`, description: 'Scrolled to the new section on the page.' });
      }
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-white">
      <div className="flex h-12 shrink-0 items-center border-b border-slate-100 px-4">
        <h2 className="text-sm font-semibold text-slate-900">Add</h2>
      </div>
      <div className="px-3 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find an element..."
            className="h-9 rounded-lg border-transparent bg-slate-100 pl-9 pr-8 text-xs shadow-none"
          />
          {query && (
            <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2" onClick={() => setQuery('')}>
              <X className="h-3.5 w-3.5 text-slate-400" />
            </button>
          )}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" id="tour-elements-list">
        <div className="space-y-4 px-2 pb-4">
          {grouped.map((group) => (
            <div key={group.name}>
              <h3 className="mb-1 px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-800">
                <span className="border-b-2 border-slate-800 px-1">{group.name}</span>
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {group.items.map((item) => (
                  <CatalogCard key={item.id} item={item} onAdd={handleAdd} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
