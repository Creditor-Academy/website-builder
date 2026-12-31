import React, { useState } from 'react';
import { useBuilder } from '@/contexts/BuilderContext';
import useBuilderStore from '@/store/useBuilderStore';
import { canMovePage } from '@/lib/pageOrder';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core';
import {
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    ChevronDown,
    ChevronUp,
    FileText,
    GripVertical,
    Plus,
    MoreVertical,
    Copy,
    Trash2,
    Settings,
    Search,
    Check,
    Globe,
    Utensils,
    Image as ImageIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

function getPageIcon(page: { name: string; slug: string }) {
    const key = `${page.slug} ${page.name}`.toLowerCase();
    if (page.slug === '/' || page.name.toLowerCase() === 'home') return Globe;
    if (key.includes('menu')) return Utensils;
    if (key.includes('gallery')) return ImageIcon;
    return FileText;
}

/** One row of the page list. The grip on the left drags the row (WS2-FINISH). */
function SortablePageRow({ id, name, disabled, isActive, onClick, children }: {
    id: string;
    name: string;
    disabled: boolean;
    isActive: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            onClick={onClick}
            className={`group flex items-center justify-between px-1 py-2 rounded-lg cursor-pointer ${
                isActive ? 'bg-slate-100' : 'hover:bg-slate-50'
            } ${isDragging ? 'opacity-40 z-50' : ''}`}
        >
            {!disabled && (
                <button
                    type="button"
                    {...attributes}
                    {...listeners}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Drag to reorder ${name}`}
                    className="shrink-0 p-1 rounded-md text-slate-300 group-hover:text-slate-500 cursor-grab active:cursor-grabbing"
                >
                    <GripVertical className="w-3.5 h-3.5" />
                </button>
            )}
            {children}
        </div>
    );
}

const moveButtonClass =
    'h-6 w-6 shrink-0 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 flex items-center justify-center disabled:opacity-30';

export function PageManager() {
    const { state, pages, setActivePage, addPage, duplicatePage, deletePage } = useBuilder();
    const renamePage = useBuilderStore((store) => store.renamePage);
    const setHomePage = useBuilderStore((store) => store.setHomePage);
    const reorderPage = useBuilderStore((store) => store.reorderPage);
    const selectNode = useBuilderStore((store) => store.selectNode);
    const setEditorState = useBuilderStore((store) => store.setEditorState);
    const { page: activePage } = state;
    const [search, setSearch] = useState('');
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [newPageName, setNewPageName] = useState('');
    const [createPageError, setCreatePageError] = useState('');
    const [renameId, setRenameId] = useState<string | null>(null);
    const [renameValue, setRenameValue] = useState('');
    const [moveMessage, setMoveMessage] = useState('');
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const filteredPages = pages.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
    // A filtered list hides neighbours, so moving is only offered on the full list.
    const canReorder = !search && pages.length > 1;

    const handleMovePage = (pageId: string, toIndex: number) => {
        if (!canMovePage(pages, pageId, toIndex)) return;
        const name = pages.find((p) => p.id === pageId)?.name || 'Page';
        reorderPage(pageId, toIndex);
        setMoveMessage(`${name} moved to position ${toIndex + 1} of ${pages.length}`);
    };

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        if (!over || active.id === over.id) return;
        const pageId = String(active.id);
        const target = pages.findIndex((p) => p.id === over.id);
        // The first place belongs to the home page, so a drop there lands just below it.
        handleMovePage(pageId, target === 0 && !canMovePage(pages, pageId, 0) ? 1 : target);
    };

    const handleCreatePage = () => {
        const trimmedName = newPageName.trim();
        if (!trimmedName) {
            setCreatePageError('Page title is required.');
            return;
        }
        const slugPart = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (!slugPart) {
            setCreatePageError('Enter at least one letter or number for the page title.');
            return;
        }
        const nextSlug = `/${slugPart}`;
        if (pages.some((p) => (p.slug || '').toLowerCase() === nextSlug)) {
            setCreatePageError(`A page with URL "${nextSlug}" already exists.`);
            return;
        }
        addPage({
            name: trimmedName,
            slug: nextSlug,
            sections: []
        });
        setNewPageName('');
        setCreatePageError('');
        setIsAddOpen(false);
    };

    return (
        <div className="h-full flex flex-col bg-white">
            <div className="h-12 px-4 border-b border-slate-100 flex items-center justify-between shrink-0">
                <h2 className="text-sm font-semibold text-slate-900">Pages</h2>
                <button
                    type="button"
                    className="h-7 w-7 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center"
                    onClick={() => setIsAddOpen(true)}
                    aria-label="Add page"
                >
                    <Plus className="w-4 h-4" strokeWidth={1.75} />
                </button>
            </div>

            <div className="px-3 py-3">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                    <Input
                        placeholder="Find a page..."
                        className="pl-9 h-9 text-xs bg-slate-100 border-transparent rounded-lg shadow-none focus-visible:ring-1 focus-visible:ring-slate-300"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-0.5">
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={filteredPages.map((p) => p.id)} strategy={verticalListSortingStrategy}>
                {filteredPages.map((p, index) => {
                    const isIndex = p.slug === '/';
                    const isActive = activePage?.id === p.id;
                    const PageIcon = getPageIcon(p);

                    return (
                        <SortablePageRow
                            key={p.id}
                            id={p.id}
                            name={p.name}
                            disabled={!canReorder}
                            isActive={isActive}
                            onClick={() => setActivePage(p.id)}
                        >
                            <div className="flex flex-1 items-center gap-2.5 min-w-0">
                                <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${
                                    isActive ? 'bg-neutral-900 text-white' : 'bg-slate-100 text-slate-600'
                                }`}>
                                    <PageIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-[13px] font-medium truncate text-slate-900">
                                        {p.name}
                                    </p>
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <p className="text-xs text-slate-500 truncate">{p.slug}</p>
                                        {isIndex && (
                                            <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-600 uppercase tracking-wide">
                                                Home
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center">
                                {canReorder && (
                                    <div className="hidden items-center group-hover:flex group-focus-within:flex">
                                        <button
                                            type="button"
                                            className={moveButtonClass}
                                            aria-label={`Move ${p.name} up`}
                                            disabled={!canMovePage(pages, p.id, index - 1)}
                                            onClick={(e) => { e.stopPropagation(); handleMovePage(p.id, index - 1); }}
                                        >
                                            <ChevronUp className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            className={moveButtonClass}
                                            aria-label={`Move ${p.name} down`}
                                            disabled={!canMovePage(pages, p.id, index + 1)}
                                            onClick={(e) => { e.stopPropagation(); handleMovePage(p.id, index + 1); }}
                                        >
                                            <ChevronDown className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md hover:bg-slate-200/70" onClick={(e) => e.stopPropagation()}>
                                            <MoreVertical className="w-4 h-4 text-slate-400" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-48 p-1 rounded-xl shadow-xl border-slate-100">
                                        <DropdownMenuItem className="gap-2 rounded-lg" onClick={(e) => { e.stopPropagation(); setActivePage(p.id); }}>
                                            <Check className="w-4 h-4" /> Set Active
                                        </DropdownMenuItem>
                                        <DropdownMenuItem className="gap-2 rounded-lg" onClick={(e) => { e.stopPropagation(); setHomePage(p.id); }}>
                                            <Globe className="w-4 h-4" /> Set as Home
                                        </DropdownMenuItem>
                                        <DropdownMenuItem className="gap-2 rounded-lg" onClick={(e) => { e.stopPropagation(); setRenameId(p.id); setRenameValue(p.name); }}>
                                            <Settings className="w-4 h-4" /> Rename
                                        </DropdownMenuItem>
                                        <DropdownMenuItem className="gap-2 rounded-lg" onClick={(e) => { e.stopPropagation(); duplicatePage(p.id); }}>
                                            <Copy className="w-4 h-4" /> Duplicate
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator className="bg-slate-50" />
                                        <DropdownMenuItem className="gap-2 rounded-lg" onClick={(e) => {
                                            e.stopPropagation();
                                            setActivePage(p.id);
                                            selectNode(null);
                                            setEditorState({ showRightPanel: true });
                                        }}>
                                            <Settings className="w-4 h-4" /> SEO Settings
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator className="bg-slate-50" />
                                        <DropdownMenuItem disabled={isIndex} className="gap-2 text-destructive focus:text-destructive rounded-lg" onClick={(e) => { e.stopPropagation(); deletePage(p.id); }}>
                                            <Trash2 className="w-4 h-4" /> Delete Page
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </SortablePageRow>
                    );
                })}
                </SortableContext>
                </DndContext>
                <p className="sr-only" role="status">{moveMessage}</p>
                {filteredPages.length === 0 && (
                    <div className="text-center py-12">
                        <FileText className="w-8 h-8 mx-auto mb-3 text-slate-200" />
                        <p className="text-xs text-slate-500">No pages found</p>
                    </div>
                )}
            </div>

            <Dialog
                open={isAddOpen}
                onOpenChange={(open) => {
                    setIsAddOpen(open);
                    if (!open) {
                        setCreatePageError('');
                        setNewPageName('');
                    }
                }}
            >
                <DialogContent className="max-w-sm rounded-2xl p-6">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-semibold tracking-tight">New Page</DialogTitle>
                    </DialogHeader>
                    <div className="py-4 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="new-page-title" className="text-xs font-semibold text-slate-600 uppercase tracking-wider ml-1">Page Title</Label>
                            <Input
                                id="new-page-title"
                                placeholder="e.g., Services, Our Story"
                                value={newPageName}
                                aria-invalid={Boolean(createPageError)}
                                onChange={(e) => {
                                    setNewPageName(e.target.value);
                                    if (createPageError) setCreatePageError('');
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleCreatePage();
                                    }
                                }}
                                className={`h-11 rounded-lg bg-slate-50 ${createPageError ? 'border-rose-400 focus-visible:ring-rose-400' : 'border-slate-200'}`}
                                autoFocus
                            />
                            {createPageError && (
                                <p className="text-xs font-medium text-rose-600" role="alert">
                                    {createPageError}
                                </p>
                            )}
                        </div>
                        <div className="bg-slate-50 p-4 rounded-lg flex gap-3">
                            <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center shrink-0">
                                <Globe className="w-4 h-4 text-slate-500" />
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                                New pages automatically inherit your site's global Navbar and Footer configurations.
                            </p>
                        </div>
                    </div>
                    <DialogFooter className="gap-2">
                        <Button variant="ghost" className="rounded-lg flex-1 text-slate-600" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                        <Button className="rounded-lg flex-1 bg-neutral-900 hover:bg-neutral-800" onClick={handleCreatePage}>Create Page</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={Boolean(renameId)} onOpenChange={(open) => { if (!open) setRenameId(null); }}>
                <DialogContent className="max-w-sm rounded-2xl p-6">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-semibold tracking-tight">Rename Page</DialogTitle>
                    </DialogHeader>
                    <Input
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && renameId) {
                                e.preventDefault();
                                renamePage(renameId, renameValue);
                                setRenameId(null);
                            }
                        }}
                        className="h-11 rounded-lg border-slate-200 bg-slate-50"
                        autoFocus
                    />
                    <DialogFooter className="gap-2">
                        <Button variant="ghost" className="rounded-lg flex-1 text-slate-500" onClick={() => setRenameId(null)}>Cancel</Button>
                        <Button className="rounded-lg flex-1 bg-neutral-900 hover:bg-neutral-800" onClick={() => {
                            if (renameId) renamePage(renameId, renameValue);
                            setRenameId(null);
                        }}>Save</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <div className="px-4 py-3 border-t border-slate-100">
                <p className="text-xs text-slate-500 italic">
                    Tip: Drag pages, or use the arrows, to set the order here and in the site menu. Home stays first, and its slug (/) cannot be changed.
                </p>
            </div>
        </div>
    );
}
