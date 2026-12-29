import React, { useEffect, useMemo, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Search, Image as ImageIcon, Video, Monitor, Link as LinkIcon, Plus, Globe, X, Trash2, Save, Loader2, Eye, Check } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import useBuilderStore from '@/store/useBuilderStore';
import type { Asset } from '@/store/useBuilderStore';
import { useToast } from '@/hooks/use-toast';
import { uploadPercent, uploadProgressLabel, uploadSuccessToast } from '@/lib/uploadFeedback';
import { DuplicateAssetDialog } from '@/components/ui/DuplicateAssetDialog';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ToastAction } from '@/components/ui/toast';
import assetApi from '@/api/assets';
import { isAdminGlobalAsset, isAssetVisibleToUsers, canDeleteAsset } from '@/lib/assetVisibility';
import { PexelsStockBrowser } from '@/components/dashboard/PexelsStockSection';
import { cn } from '@/lib/utils';
import { getAssetUploadSizeError } from '@/lib/assetUpload';
import { findNode } from '@/builder/tree';
import { normalizePageSections } from '@/builder/adapter';
import { assetFitsElement, replacedSourceContent, writeAssetDrag } from '@/builder/assetDrop';
import type { CanvasElement } from '@/builder/types';

// ── Shared card used in every tab grid ─────────────────────────────────────
interface AssetCardProps {
    item: Asset;
    copiedId: string | null;
    activeWebsiteId: string | null;
    canApplyDirect: boolean;
    onCopy: (id: string, url: string) => void;
    onDelete: (id: string) => void;
    onPreview: (item: Asset) => void;
    onApply: (item: Asset) => void;
}

function AssetCard({ item, copiedId, canApplyDirect, onCopy, onDelete, onPreview, onApply }: AssetCardProps) {
    const isGlobal = isAdminGlobalAsset(item);
    const canDelete = canDeleteAsset(item);
    const [imgLoaded, setImgLoaded] = useState(false);

    return (
        <div
            role="button"
            tabIndex={0}
            draggable={item.type === 'image' || item.type === 'video'}
            onDragStart={(e) => {
                // WS-008: drop on an image (or video) element on the canvas to replace its source.
                writeAssetDrag(e.dataTransfer, {
                    id: item.id,
                    name: item.name,
                    url: item.url,
                    type: item.type === 'video' ? 'video' : 'image',
                });
                e.dataTransfer.effectAllowed = 'copy';
            }}
            onClick={() => (canApplyDirect ? onApply(item) : onPreview(item))}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (canApplyDirect) {
                        onApply(item);
                    } else {
                        onPreview(item);
                    }
                }
            }}
            title={canApplyDirect ? `Replace the selected element with ${item.name}, or drag it onto an image` : `Preview ${item.name}, or drag it onto an image on the canvas`}
            className="group relative aspect-square rounded-xl overflow-hidden bg-slate-100 hover:shadow-lg transition-all duration-300 cursor-pointer"
        >
            {item.type === 'image' ? (
                <>
                    {!imgLoaded && (
                        <div className="absolute inset-0 animate-pulse bg-slate-200" aria-hidden="true" />
                    )}
                    <img
                        src={item.url}
                        alt={item.name}
                        draggable={false}
                        loading="lazy"
                        onLoad={() => setImgLoaded(true)}
                        onError={() => setImgLoaded(true)}
                        className={cn('w-full h-full object-cover transition-opacity duration-300', imgLoaded ? 'opacity-100' : 'opacity-0')}
                    />
                </>
            ) : (
                <div className="w-full h-full bg-slate-900 flex items-center justify-center">
                    <Video className="w-6 h-6 text-white/50" />
                </div>
            )}

            {isGlobal && (
                <div className="absolute top-1.5 left-1.5 flex items-center gap-0.5 bg-amber-400/90 text-amber-900 text-xs font-bold px-1.5 py-0.5 rounded-full backdrop-blur-sm">
                    <Globe className="w-2.5 h-2.5" />
                    Global
                </div>
            )}

            <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                    type="button"
                    aria-label="Preview asset"
                    className="w-6 h-6 rounded-md bg-white text-slate-700 flex items-center justify-center shadow-sm hover:bg-slate-50"
                    onClick={(e) => {
                        e.stopPropagation();
                        onPreview(item);
                    }}
                >
                    <Eye className="w-3 h-3" />
                </button>
                {canDelete && (
                    <button
                        type="button"
                        aria-label="Delete asset"
                        className="w-6 h-6 rounded-md bg-white text-red-500 flex items-center justify-center shadow-sm hover:bg-red-50"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(item.id);
                        }}
                    >
                        <Trash2 className="w-3 h-3" />
                    </button>
                )}
            </div>

            <div className="absolute inset-x-0 bottom-0 p-2 pointer-events-none">
                <p className="text-xs text-white truncate font-medium drop-shadow-sm group-hover:opacity-0">{item.name}</p>
            </div>

            <div className="absolute inset-x-0 bottom-0 p-1.5 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                {canApplyDirect && (
                    <Button
                        size="sm"
                        className="h-7 text-xs flex-1 font-medium bg-emerald-600 hover:bg-emerald-700 text-white px-2"
                        onClick={(e) => {
                            e.stopPropagation();
                            onApply(item);
                        }}
                    >
                        Apply
                    </Button>
                )}
                <Button
                    size="sm"
                    className={cn(
                        'h-7 text-xs font-medium bg-[#0F172A] hover:bg-[#0F172A] text-white px-2',
                        canApplyDirect ? 'shrink-0' : 'w-full'
                    )}
                    onClick={(e) => {
                        e.stopPropagation();
                        onCopy(item.id, item.url);
                    }}
                >
                    {copiedId === item.id ? 'Copied!' : canApplyDirect ? 'Copy' : 'Copy Link'}
                </Button>
            </div>
        </div>
    );
}

export function AssetLibraryPanel() {
    const {
        activeWebsiteId,
        deleteAsset,
        fetchAssets,
        getScopedAssets,
        uploadAsset,
        importAssetFromUrl,
        importStockAsset,
        editor,
        getActivePage,
        updateCanvasNode,
        addCanvasElement,
    } = useBuilderStore();
    const { toast } = useToast();
    const [search, setSearch] = useState('');
    const [libraryTab, setLibraryTab] = useState('all');
    const [pexelsOpen, setPexelsOpen] = useState(false);
    const [pexelsQuery, setPexelsQuery] = useState('');
    const [importingStockId, setImportingStockId] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<{ name: string; percent: number | null } | null>(null);
    const [isUrlDialogOpen, setIsUrlDialogOpen] = useState(false);
    const [urlInput, setUrlInput] = useState('');
    const [urlName, setUrlName] = useState('');
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    // duplicate-name conflict state
    const [dupFile, setDupFile] = useState<File | null>(null);
    const [dupConflictName, setDupConflictName] = useState('');
    const [previewAsset, setPreviewAsset] = useState<Asset | null>(null);

    const activePage = getActivePage();
    const selectedElement = useMemo(() => {
        if (!activePage || !editor.selectedNodeId) return null;
        const found = findNode(normalizePageSections(activePage.sections, activePage.id), editor.selectedNodeId);
        if (found?.kind === 'element') {
            return found.node as CanvasElement;
        }
        return null;
    }, [activePage, editor.selectedNodeId]);

    const canApplyAssetToSelection = (item: Asset) => {
        if (!selectedElement) return false;
        return assetFitsElement(item.type, selectedElement.type);
    };

    const handleApplyAsset = (item: Asset) => {
        if (selectedElement && canApplyAssetToSelection(item)) {
            updateCanvasNode(selectedElement.id, {
                content: replacedSourceContent(selectedElement.content, item),
            });
            toast({
                title: item.type === 'video' ? 'Video applied' : 'Image applied',
                description: `Updated "${selectedElement.name}" with ${item.name}.`,
            });
            return;
        }

        const insertedId = addCanvasElement(item.type === 'video' ? 'video' : 'image');
        if (insertedId) {
            updateCanvasNode(insertedId, {
                content: item.type === 'video'
                    ? { src: item.url, autoplay: false, controls: true, loop: false, muted: false }
                    : { src: item.url, alt: '' },
            });
            toast({
                title: item.type === 'video' ? 'Video added to canvas' : 'Image added to canvas',
                description: `Inserted ${item.name} onto the active page.`,
            });
        }
    };

    useEffect(() => {
        if (!activeWebsiteId) {
            return;
        }
        // Fetch both website-scoped assets AND global (dashboard) assets in parallel
        void fetchAssets({ websiteId: activeWebsiteId });
        void fetchAssets();
        void fetchAssets({ scope: 'GLOBAL' });
    }, [activeWebsiteId, fetchAssets]);

    const assets = activeWebsiteId ? getScopedAssets(activeWebsiteId) : [];
    const user = (() => {
        try {
            return JSON.parse(localStorage.getItem('user') || 'null');
        } catch {
            return null;
        }
    })();
    const isAdminUser = ['ADMIN', 'SUPER_ADMIN', 'INSTITUTION_ADMIN'].includes(user?.role);
    const visibleAssets = isAdminUser
        ? assets
        : assets.filter((item) => item.websiteId === activeWebsiteId || item.scope === 'WEBSITE' || isAdminGlobalAsset(item) || isAssetVisibleToUsers(item.id, item));

    // WS-NEW-22: deleting asks first, and the toast that follows can bring the asset back.
    const [assetToDelete, setAssetToDelete] = useState<any>(null);

    const handleDeleteLibraryAsset = (id: string) => {
        const item = assets.find((asset) => asset.id === id);
        if (!activeWebsiteId || !item || !canDeleteAsset(item)) return;
        setAssetToDelete(item);
    };

    const restoreLibraryAsset = async (id: string, websiteId: string) => {
        try {
            await assetApi.restoreAsset(id, { websiteId });
            await fetchAssets({ websiteId });
            toast({ title: 'Asset restored', description: 'It is back in your library.' });
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Could not restore the asset',
                description: error?.response?.data?.message || error?.response?.data?.error || 'Please try again.',
            });
        }
    };

    const confirmDeleteLibraryAsset = async () => {
        const item = assetToDelete;
        const websiteId = activeWebsiteId;
        setAssetToDelete(null);
        if (!item || !websiteId) return;
        try {
            await deleteAsset(item.id, { websiteId });
            toast({
                title: 'Asset deleted',
                description: 'The asset has been removed.',
                action: (
                    <ToastAction altText="Undo delete" onClick={() => void restoreLibraryAsset(item.id, websiteId)}>Undo</ToastAction>
                ),
            });
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Could not delete the asset',
                description: error?.response?.data?.message || error?.response?.data?.error || 'Please try again.',
            });
        }
    };

    const filteredMedia = visibleAssets.filter(item =>
        item.name.toLowerCase().includes(search.toLowerCase())
    );

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !activeWebsiteId) return;

        if (e.target) e.target.value = '';

        const sizeError = getAssetUploadSizeError(file);
        if (sizeError) {
            toast({
                variant: "destructive",
                title: "File too large",
                description: sizeError,
            });
            return;
        }

        // Duplicate name check
        const incomingBase = file.name.replace(/\.[^/.]+$/, '').toLowerCase();
        const conflict = assets.find(a => a.name.replace(/\.[^/.]+$/, '').toLowerCase() === incomingBase);
        if (conflict) {
            setDupConflictName(conflict.name);
            setDupFile(file);
            return;
        }

        await doUpload(file);
    };

    const doUpload = async (file: File) => {
        if (!activeWebsiteId) return;
        setIsUploading(true);
        setUploadProgress({ name: file.name, percent: 0 });
        try {
            const uploaded = await uploadAsset(file, { websiteId: activeWebsiteId }, {
                onProgress: (loaded, total) => setUploadProgress({ name: file.name, percent: uploadPercent(loaded, total) }),
            });
            toast(uploadSuccessToast(file, uploaded));
        } catch (error: any) {
            toast({
                variant: "destructive",
                title: "Upload Failed",
                description: error.response?.data?.message || error.response?.data?.error || "Failed to upload asset.",
            });
        } finally {
            setIsUploading(false);
            setUploadProgress(null);
        }
    };

    const handleDupReplace = async (file: File) => {
        setDupFile(null);
        await doUpload(file);
    };

    const handleDupRename = async (file: File, newName: string) => {
        setDupFile(null);
        await doUpload(new File([file], newName, { type: file.type }));
    };

    const handleDupCancel = () => setDupFile(null);

    const handleUrlUpload = async () => {
        if (urlInput && activeWebsiteId) {
            await importAssetFromUrl(urlName || 'Imported Asset', urlInput, { websiteId: activeWebsiteId });
            setUrlInput('');
            setUrlName('');
            setIsUrlDialogOpen(false);
        }
    };

    const handleAddStockMedia = async (item: { name: string; url: string; media: 'image' | 'video'; provider?: string; providerId?: string | number }) => {
        if (!activeWebsiteId) return;
        setImportingStockId(item.url);
        try {
            await importStockAsset(item, { websiteId: activeWebsiteId });
            setPexelsOpen(false);
            setPexelsQuery('');
            toast({
                title: 'Added to assets',
                description: item.media === 'video'
                    ? 'This stock video is now in this website’s library.'
                    : 'This stock photo is now in this website’s library.',
            });
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: item.media === 'video' ? 'Could not add video' : 'Could not add photo',
                description: error.response?.data?.message || error.response?.data?.error || error.message || 'Failed to import stock media.',
            });
        } finally {
            setImportingStockId(null);
        }
    };

    const handleSaveToPersonal = async (item: { name: string; url: string; media?: 'image' | 'video' }) => {
        setImportingStockId(item.url);
        try {
            await importAssetFromUrl(item.name, item.url, { scope: 'USER' });
            toast({
                title: 'Saved to your assets',
                description: 'This file is now in your personal library.',
            });
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Could not save asset',
                description: error.response?.data?.message || error.response?.data?.error || error.message || 'Failed to save to your personal library.',
            });
        } finally {
            setImportingStockId(null);
        }
    };

    const copyToClipboard = (url: string) => {
        navigator.clipboard.writeText(url);
        // Could add a toast notification here
    };

    const handleCopy = (id: string, url: string) => {
        copyToClipboard(url);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    useEffect(() => {
        if (!previewAsset && !pexelsOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            if (previewAsset) {
                setPreviewAsset(null);
                return;
            }
            setPexelsOpen(false);
            setPexelsQuery('');
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [previewAsset, pexelsOpen]);

    return (
        <div className="h-full flex flex-col overflow-hidden bg-white animate-in slide-in-from-left duration-300">
            <div className="p-4 flex items-center justify-between bg-slate-50/50">
                <div>
                    <h2 className="text-sm font-bold text-slate-900 tracking-tight">Asset Library</h2>
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-0.5">Website + global · Auto-WebP</p>
                </div>
                <div className="flex items-center gap-2">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                size="icon"
                                variant="ghost"
                                disabled={isUploading}
                                aria-label="Upload asset"
                                className="h-8 w-8 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 shadow-sm transition-all"
                            >
                                {isUploading ? <Loader2 className="w-4 h-4 animate-spin text-primary" /> : <Plus className="w-4 h-4 text-primary" />}
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuItem className="cursor-pointer gap-2" onSelect={() => fileInputRef.current?.click()}>
                                <Monitor className="w-4 h-4" />
                                <div className="flex flex-col">
                                    <span>From Disk</span>
                                    <span className="text-xs text-slate-500">Images auto-optimize to WebP</span>
                                </div>
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer gap-2" onSelect={() => setIsUrlDialogOpen(true)}>
                                <LinkIcon className="w-4 h-4" /> From URL
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <input
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        onChange={handleUpload}
                        accept="image/*,video/*"
                    />
                </div>
            </div>

            <div className="p-3 bg-white">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <Input
                        placeholder="Search assets..."
                        className="pl-9 h-9 text-xs bg-slate-50 border-slate-100 focus:bg-white transition-all rounded-xl"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                {isUploading && (
                    <div className="mt-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700" role="status" aria-live="polite">
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#0F172A]" />
                        <div className="min-w-0 flex-1">
                            <span className="block truncate">{uploadProgressLabel(uploadProgress?.name || 'asset', uploadProgress?.percent ?? null)}</span>
                            {uploadProgress?.percent !== null && uploadProgress?.percent !== undefined && (
                                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadProgress.percent}>
                                    <div className="h-full bg-[#0F172A] transition-[width]" style={{ width: `${uploadProgress.percent}%` }} />
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <Tabs
                value={libraryTab}
                onValueChange={setLibraryTab}
                className="flex-1 flex flex-col min-h-0"
            >
                <div className="flex items-center gap-4 bg-white px-3">
                    <TabsList className="h-10 min-w-0 justify-start gap-4 overflow-x-auto bg-transparent [scrollbar-width:none]">
                        <TabsTrigger value="all" className="text-xs font-bold data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-[#0F172A] data-[state=active]:border-b-2 data-[state=active]:border-[#0F172A] rounded-none px-0">All</TabsTrigger>
                        <TabsTrigger value="images" className="text-xs font-bold data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-[#0F172A] data-[state=active]:border-b-2 data-[state=active]:border-[#0F172A] rounded-none px-0">Images</TabsTrigger>
                        <TabsTrigger value="videos" className="text-xs font-bold data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-[#0F172A] data-[state=active]:border-b-2 data-[state=active]:border-[#0F172A] rounded-none px-0">Videos</TabsTrigger>
                    </TabsList>
                    <button
                        type="button"
                        onClick={() => setPexelsOpen(true)}
                        className={cn(
                            'mb-px h-10 shrink-0 border-b-2 px-0 text-xs font-bold transition-colors',
                            pexelsOpen
                                ? 'border-[#0F172A] text-[#0F172A]'
                                : 'border-transparent text-muted-foreground hover:text-[#0F172A]'
                        )}
                    >
                        Pexels
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    <div className="p-4">
                        <TabsContent value="all" className="mt-0 outline-none">
                            {filteredMedia.length === 0 ? (
                                <div className="h-64 flex flex-col items-center justify-center text-slate-300 gap-3">
                                    <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center">
                                        <ImageIcon className="w-6 h-6 opacity-20" />
                                    </div>
                                    <p className="text-xs font-medium italic">No assets found</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-3">
                                    {filteredMedia.map((item) => (
                                        <AssetCard
                                            key={item.id}
                                            item={item}
                                            copiedId={copiedId}
                                            activeWebsiteId={activeWebsiteId}
                                            canApplyDirect={canApplyAssetToSelection(item)}
                                            onCopy={handleCopy}
                                            onDelete={handleDeleteLibraryAsset}
                                            onPreview={setPreviewAsset}
                                            onApply={handleApplyAsset}
                                        />
                                    ))}
                                </div>
                            )}
                        </TabsContent>
                        <TabsContent value="images" className="mt-0 outline-none">
                            {filteredMedia.filter(item => item.type === 'image').length === 0 ? (
                                <div className="h-64 flex flex-col items-center justify-center text-slate-300 gap-3">
                                    <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center">
                                        <ImageIcon className="w-6 h-6 opacity-20" />
                                    </div>
                                    <p className="text-xs font-medium italic">No images found</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-3">
                                    {filteredMedia.filter(item => item.type === 'image').map((item) => (
                                        <AssetCard
                                            key={item.id}
                                            item={item}
                                            copiedId={copiedId}
                                            activeWebsiteId={activeWebsiteId}
                                            canApplyDirect={canApplyAssetToSelection(item)}
                                            onCopy={handleCopy}
                                            onDelete={handleDeleteLibraryAsset}
                                            onPreview={setPreviewAsset}
                                            onApply={handleApplyAsset}
                                        />
                                    ))}
                                </div>
                            )}
                        </TabsContent>

                        <TabsContent value="videos" className="mt-0 outline-none">
                            {filteredMedia.filter(item => item.type === 'video').length === 0 ? (
                                <div className="h-64 flex flex-col items-center justify-center text-slate-300 gap-3">
                                    <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center">
                                        <Video className="w-6 h-6 opacity-20" />
                                    </div>
                                    <p className="text-xs font-medium italic">No videos found</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-3">
                                    {filteredMedia.filter(item => item.type === 'video').map((item) => (
                                        <AssetCard
                                            key={item.id}
                                            item={item}
                                            copiedId={copiedId}
                                            activeWebsiteId={activeWebsiteId}
                                            canApplyDirect={canApplyAssetToSelection(item)}
                                            onCopy={handleCopy}
                                            onDelete={handleDeleteLibraryAsset}
                                            onPreview={setPreviewAsset}
                                            onApply={handleApplyAsset}
                                        />
                                    ))}
                                </div>
                            )}
                        </TabsContent>
                    </div>
                </div>
            </Tabs>

            {pexelsOpen && createPortal(
                <div
                    className="fixed inset-0 z-[220] flex items-center justify-center bg-black/50 p-3 sm:p-6"
                    onClick={() => {
                        setPexelsOpen(false);
                        setPexelsQuery('');
                    }}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Pexels"
                >
                    <div
                        className="flex h-[min(92dvh,56rem)] w-full max-w-[80rem] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <PexelsStockBrowser
                            query={pexelsQuery}
                            onQueryChange={setPexelsQuery}
                            importingId={importingStockId}
                            onCopy={handleCopy}
                            onAddToLibrary={(item) => void handleAddStockMedia(item)}
                            onSaveToLibrary={(item) => void handleSaveToPersonal(item)}
                            onClose={() => {
                                setPexelsOpen(false);
                                setPexelsQuery('');
                            }}
                        />
                    </div>
                </div>,
                document.body
            )}

            {/* URL Upload Dialog */}
            <Dialog open={isUrlDialogOpen} onOpenChange={setIsUrlDialogOpen}>
                <DialogContent className="sm:max-w-md rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold">Import via URL</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-6 py-4">
                        <div className="grid gap-3">
                            <Label htmlFor="url-name" className="text-xs font-bold text-slate-600 uppercase tracking-wider">Asset Name</Label>
                            <Input
                                id="url-name"
                                placeholder="E.g. Logo, Banner Image..."
                                value={urlName}
                                onChange={(e) => setUrlName(e.target.value)}
                                className="h-11 rounded-xl bg-slate-50 border-slate-100 focus:bg-white text-sm"
                            />
                        </div>
                        <div className="grid gap-3">
                            <Label htmlFor="url" className="text-xs font-bold text-slate-600 uppercase tracking-wider">Image or Video URL</Label>
                            <Input
                                id="url"
                                placeholder="https://example.com/image.png"
                                value={urlInput}
                                onChange={(e) => setUrlInput(e.target.value)}
                                className="h-11 rounded-xl bg-slate-50 border-slate-100 focus:bg-white text-sm"
                            />
                        </div>
                    </div>
                    <DialogFooter className="gap-2">
                        <Button variant="ghost" onClick={() => setIsUrlDialogOpen(false)} className="rounded-xl font-bold">Cancel</Button>
                        <Button onClick={handleUrlUpload} disabled={!urlInput} className="rounded-xl font-bold shadow-lg shadow-primary/20">Import Asset</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Duplicate name conflict dialog */}
            <DuplicateAssetDialog
                file={dupFile}
                conflictingName={dupConflictName}
                onReplace={handleDupReplace}
                onRename={handleDupRename}
                onCancel={handleDupCancel}
            />

            {previewAsset && createPortal(
                <div
                    className="fixed inset-0 z-[200] bg-[#0F172A]/85"
                    onClick={() => setPreviewAsset(null)}
                    role="dialog"
                    aria-modal="true"
                    aria-label={previewAsset.name}
                >
                    <button
                        type="button"
                        aria-label="Close preview"
                        onClick={() => setPreviewAsset(null)}
                        className="absolute top-4 right-4 z-[201] w-9 h-9 rounded-lg bg-white text-[#0F172A] flex items-center justify-center shadow-md"
                    >
                        <X className="w-4 h-4" strokeWidth={2} />
                    </button>
                    <div className="absolute inset-0 flex items-center justify-center p-6 sm:p-10 pointer-events-none">
                        {previewAsset.type === 'video' ? (
                            <video
                                src={previewAsset.url}
                                controls
                                autoPlay
                                onClick={(e) => e.stopPropagation()}
                                className="pointer-events-auto max-w-full max-h-full w-auto h-auto object-contain rounded-lg bg-black"
                            />
                        ) : (
                            <img
                                src={previewAsset.url}
                                alt={previewAsset.name}
                                onClick={(e) => e.stopPropagation()}
                                className="pointer-events-auto max-w-full max-h-full w-auto h-auto object-contain rounded-lg"
                            />
                        )}
                    </div>
                    <div className="absolute bottom-5 left-1/2 z-[201] flex w-[min(90vw,28rem)] -translate-x-1/2 flex-col items-center gap-2">
                        <p className="max-w-full truncate px-4 text-center text-xs font-medium text-white/80">
                            {previewAsset.name}
                        </p>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    handleApplyAsset(previewAsset);
                                    setPreviewAsset(null);
                                }}
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                                <Check className="h-3.5 w-3.5" />
                                {canApplyAssetToSelection(previewAsset) ? 'Use on selected' : 'Use on canvas'}
                            </button>
                            <button
                                type="button"
                                disabled={Boolean(importingStockId)}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    void handleSaveToPersonal({
                                        name: previewAsset.name,
                                        url: previewAsset.url,
                                        media: previewAsset.type === 'video' ? 'video' : 'image',
                                    });
                                }}
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 disabled:opacity-60"
                            >
                                {importingStockId === previewAsset.url
                                    ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    : <Save className="h-3.5 w-3.5" />}
                                Save
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
            <ConfirmDialog
                open={Boolean(assetToDelete)}
                onOpenChange={(open) => { if (!open) setAssetToDelete(null); }}
                title="Delete this asset?"
                description={`"${assetToDelete?.filename || assetToDelete?.name || 'This asset'}" will be removed from your library. Pages that already use it keep showing it, and you can undo this right after.`}
                confirmLabel="Delete"
                onConfirm={() => void confirmDeleteLibraryAsset()}
            />
        </div>
    );
}

