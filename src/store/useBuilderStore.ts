import { create } from 'zustand';
import { isGuidedTourDone } from '@/lib/guidedTour';
import { v4 as uuidv4 } from 'uuid';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
    getBlankPage,
    stampFooterBrand,
    getBusinessPage,
    getPortfolioPage,
    getEcommercePage,
    getConsultantPage,
    getAgenciesPage,
    getCoachPage,
    getRestaurantPage,
    getBlogPage,
    ensureNavLinkedPages,
    fixPlaceholderLinksInPages,
    normalizeInternalSlug,
} from '@/lib/defaultPageData';
import { movePage, orderNavLinksByPages } from '@/lib/pageOrder';
import { builderWebsiteToTemplatePayload, templateToBuilderWebsite } from '@/lib/templateBuilder';
import type { DeviceId, DropTarget, ElementType, FreePosition, NodeKind, SaveStatus } from '@/builder/types';
import { SCHEMA_VERSION } from '@/builder/types';
import type { PaletteDragData } from '@/builder/dnd';
import {
    addContainerToPage,
    addElementToPage,
    addItemAtDropTarget,
    addPrebuiltAtDropTarget,
    addSectionToPage,
    applyDelete,
    applyDeleteMany,
    applyDuplicate,
    applyDuplicateMany,
    applyMove,
    applyNodePatch,
    applyStylePatch,
    applyFreePosition,
    applyManyFreePositions,
    applyResize,
    applyLayerShift,
    copyNodesToClipboard,
    normalizeActiveSections,
    pasteClipboard,
    type CanvasClipboard,
    type LayerShift,
} from '@/builder/documentOps';
import { findNode, getFreePosition, getSelectionAfterDelete, isFreePositioned } from '@/builder/tree';
import {
    applyFXToChrome,
    applyFXToSections,
    applyPaletteToChrome,
    applyPaletteToSections,
    applyTypographyToSections,
    derivePaletteFromGlobalStyles,
    type DesignFX,
    type DesignPalette,
} from '@/builder/designSystem';
import { readNavbarFlowHeight } from '@/builder/canvas/navbarSlot';
import { keepNewElementOffFormControls } from '@/builder/canvas/placeOffForm';
import { nextSelectedIds, resolveNodeKind, selectedIdsOf, selectionCanJoin, type SelectMode } from '@/builder/selection';
import { USE_WEBSITE_API } from '@/lib/localMode';
import {
    getStoredUserId,
    migrateLegacyBuilderStorage,
    pauseBuilderPersist,
    resumeBuilderPersist,
    userScopedBuilderStorage,
} from '@/lib/builderStorage';
import type { AssetVisibilityMeta } from '@/lib/assetVisibility';
import { getAssetUploadSizeError } from '@/lib/assetUpload';
import {
    extractWebsiteFromResponse,
    isRevisionConflict,
    mapWebsiteFromApi,
    mapWebsiteStatus,
    patchWebsiteDocument,
    revisionFromSaveResponse,
    toWebsiteContent,
    toWebsiteSavePayload,
} from '@/builder/websiteDocument';
import { toast } from '@/hooks/use-toast';
import { describeRequestError } from '@/lib/networkErrors';

export { USE_WEBSITE_API };

let _saveTimer: ReturnType<typeof setTimeout> | null = null;
const _inFlightSaves = new Map<string, Promise<void>>();
const _queuedSavePromises = new Map<string, Promise<void>>();
const duplicateWebsiteInFlight = new Map<string, Promise<void>>();
let _lastHistoryGroup: string | null = null;

const SAVE_DEBOUNCE_MS = 800;
const MAX_HISTORY = 50;

function runSerializedSave(websiteId: string, task: () => Promise<void>): Promise<void> {
    const previous = _inFlightSaves.get(websiteId) || Promise.resolve();
    const next = previous
        .catch(() => { })
        .then(task)
        .finally(() => {
            if (_inFlightSaves.get(websiteId) === next) {
                _inFlightSaves.delete(websiteId);
            }
        });
    _inFlightSaves.set(websiteId, next);
    return next;
}

const TEMPLATE_MAP: Record<string, () => any> = {
    blank: getBlankPage,
    business: getBusinessPage,
    portfolio: getPortfolioPage,
    ecommerce: getEcommercePage,
    consultant: getConsultantPage,
    agencies: getAgenciesPage,
    coaching: getCoachPage,
    restaurant: getRestaurantPage,
    blog: getBlogPage,
};

function createLocalWebsite(id: string, name = 'Untitled website', template = 'blank'): Website {
    const templateFn = TEMPLATE_MAP[template] || TEMPLATE_MAP.blank;
    const rawHome = templateFn();
    const homePage: Page = {
        ...rawHome,
        footer: stampFooterBrand(rawHome.footer, name) ?? rawHome.footer,
        meta: {
            ...(rawHome.meta || {}),
            title: rawHome.meta?.title === 'Home' ? name : (rawHome.meta?.title || name),
            description: rawHome.meta?.description?.trim()
                ? rawHome.meta.description
                : `${name} — Built with Athena Web Studio`,
        },
        schemaVersion: SCHEMA_VERSION,
    };
    return {
        id,
        name,
        lastEdited: new Date().toISOString(),
        status: 'Draft',
        pages: [homePage],
        activePageId: homePage.id,
        templateId: template,
        owner_id: getStoredUserId() || undefined,
        revision: 1,
    };
}

export interface Asset {
    id: string;
    name: string;
    type: 'image' | 'video' | 'file';
    url: string;
    filename?: string;
    description?: string;
    tags?: string[] | string;
    size?: string;
    date: string;
    scope?: 'GLOBAL' | 'WEBSITE' | 'USER';
    websiteId?: string;
    isGlobal?: boolean;
    ownerId?: string;
    ownerName?: string;
    meta?: AssetVisibilityMeta;
}

type AssetScope = {
    websiteId?: string;
    scope?: 'GLOBAL' | 'WEBSITE' | 'USER';
};

function normalizeAsset(raw: any, uploadScope: AssetScope = {}): Asset {
    const asset: Asset = {
        id: raw.id,
        name: raw.name,
        type: raw.type,
        url: raw.url,
        filename: raw.filename,
        description: raw.description,
        tags: raw.tags,
        size: raw.size,
        date: raw.date ?? raw.created_at ?? raw.createdAt ?? new Date().toISOString(),
        scope: typeof raw.scope === 'string' ? raw.scope.toUpperCase() : raw.scope,
        websiteId: raw.websiteId ?? raw.website_id,
        isGlobal: raw.isGlobal ?? raw.is_global ?? raw.global,
        ownerId: raw.ownerId ?? raw.owner_id ?? raw.user_id ?? raw.created_by ?? raw.uploaded_by,
        ownerName: raw.ownerName ?? raw.owner_name,
        meta: raw.meta,
    };

    if (uploadScope.scope === 'GLOBAL') {
        return { ...asset, scope: 'GLOBAL', isGlobal: true, websiteId: undefined };
    }

    if (uploadScope.scope === 'USER') {
        return { ...asset, scope: 'USER', isGlobal: false };
    }

    if (uploadScope.websiteId) {
        return { ...asset, scope: 'WEBSITE', websiteId: uploadScope.websiteId, isGlobal: false };
    }

    if (asset.scope === 'USER') {
        return { ...asset, scope: 'USER', isGlobal: false };
    }

    if (asset.scope === 'GLOBAL' || asset.isGlobal) {
        return { ...asset, scope: 'GLOBAL', isGlobal: true };
    }

    return asset;
}

function attachCurrentOwner(asset: Asset): Asset {
    if (asset.ownerId) return asset;
    try {
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        if (user?.id) {
            return { ...asset, ownerId: user.id, ownerName: asset.ownerName ?? user.name };
        }
    } catch {
        /* ignore */
    }
    return asset;
}

export interface PageMeta {
    title: string;
    description: string;
    ogImage?: string;
    canonicalUrl?: string;
    robots?: string;
    includeInSitemap?: boolean;
}

export interface Page {
    id: string;
    name: string;
    slug: string;
    sections: any[];
    meta: PageMeta;
    navbar: any;
    footer: any;
    globalStyles: any;
    schemaVersion?: number;
}

export interface Website {
    id: string;
    name: string;
    lastEdited: string;
    status: 'Draft' | 'Published' | 'DELETED';
    pages: Page[];
    activePageId: string | null;
    templateId?: string;
    publishedUrl?: string;
    customDomain?: string;
    subdomain?: string;
    builderMeta?: any;
    sourceTemplateId?: string;
    institution?: any;
    institution_id?: string;
    owner_id?: string;
    settings?: any;
    revision?: number;
}

export interface EditorState {
    selectedSectionId: string | null;
    selectedComponentId: string | null;
    selectedNodeId: string | null;
    selectedNodeIds: string[];
    selectedKind: NodeKind | null;
    hoveredNodeId: string | null;
    editMode: 'content' | 'style';
    isDragging: boolean;
    zoom: number;
    device: DeviceId;
    showGrid: boolean;
    previewMode: boolean;
    showLeftPanel: boolean;
    leftNavTab: string;
    showRightPanel: boolean;
    saveStatus: SaveStatus;
    dropTarget: DropTarget | null;
    showComponentBar: boolean;
    tour: {
        isActive: boolean;
        step: number;
        isFinished: boolean;
    };
}

export interface TemplateEditorState {
    id: string;
    name: string;
    description: string;
    category: string;
    image?: string | null;
    scope?: 'GLOBAL' | 'INSTITUTION';
}

export interface AiGenerateWebsitePayload {
    name: string;
    industry?: string;
    description: string;
    audience?: string;
    ctaLabel?: string;
    contactEmail?: string;
    template_id?: string;
    institution_id?: string;
}

export interface AiGenerateWebsiteResult {
    id: string;
    meta?: {
        templateId?: string;
        templateName?: string;
        generationMode?: 'llm' | 'fallback';
        provider?: string;
    };
}

const INITIAL_EDITOR: EditorState = {
    selectedSectionId: null,
    selectedComponentId: null,
    selectedNodeId: null,
    selectedNodeIds: [],
    selectedKind: null,
    hoveredNodeId: null,
    editMode: 'content',
    isDragging: false,
    zoom: 100,
    device: 'desktop',
    showGrid: false,
    previewMode: false,
    showLeftPanel: true,
    leftNavTab: 'add',
    showRightPanel: true,
    saveStatus: 'idle',
    dropTarget: null,
    showComponentBar: false,
    tour: {
        isActive: false,
        step: 0,
        isFinished: false,
    },
};

export function websitesForCurrentUser(websites: Website[], userId?: string | null): Website[] {
    if (!userId) return [];
    return websites.filter((site) => !site.owner_id || site.owner_id === userId);
}

export interface BuilderStore {
    websites: Website[];
    activeWebsiteId: string | null;
    activePageId: string | null;
    editor: EditorState;
    globalAssets: Asset[];
    websiteAssetsByWebsiteId: Record<string, Asset[]>;
    history: Page[][];
    historyIndex: number;
    templateEditor: TemplateEditorState | null;
    clipboard: CanvasClipboard | null;

    resetWorkspace: () => void;
    setWebsites: (websites: Website[]) => void;
    startTemplateEditing: (template: any) => void;
    stopTemplateEditing: () => void;
    /** WS-004: last dashboard load failure (null when the last load worked). */
    websitesLoadError: string | null;
    fetchWebsites: (institutionId?: string, isAdmin?: boolean) => Promise<void>;
    fetchAssets: (scope?: AssetScope) => Promise<void>;
    createWebsite: (name: string, template?: string, institutionId?: string) => Promise<string>;
    generateAiWebsite: (payload: AiGenerateWebsitePayload) => Promise<AiGenerateWebsiteResult>;
    updateWebsite: (id: string, updates: Partial<Website>) => Promise<void>;
    selectWebsite: (id: string) => Promise<void>;
    deleteWebsite: (id: string) => Promise<void>;
    duplicateWebsite: (id: string) => Promise<void>;
    restoreWebsite: (id: string) => Promise<void>;
    setActivePage: (pageId: string) => void;
    addPage: (pageData: Partial<Page>) => void;
    renamePage: (pageId: string, name: string) => void;
    setHomePage: (pageId: string) => void;
    reorderPage: (pageId: string, toIndex: number) => void;
    duplicatePage: (pageId: string) => void;
    deletePage: (pageId: string) => void;
    saveActiveWebsite: () => Promise<void>;
    flushSaveActiveWebsite: () => Promise<void>;
    ensureWebsiteNavPages: () => void;
    fixWebsitePlaceholderLinks: () => void;
    updatePageSEO: (pageId: string, seoUpdates: Partial<PageMeta>) => void;
    updateWebsitePages: (newPages: Page[], options?: { recordHistory?: boolean; historyGroup?: string }) => void;
    addSection: (section: any, index?: number) => void;
    updateSection: (sectionId: string, updates: any, options?: { recordHistory?: boolean; historyGroup?: string }) => void;
    deleteSection: (sectionId: string) => void;
    reorderSections: (ids: string[]) => void;
    addComponent: (sectionId: string, component: any) => string | null;
    updateComponent: (sectionId: string, componentId: string, updates: any, options?: { persist?: boolean }) => void;
    deleteComponent: (sectionId: string, componentId: string) => void;
    moveComponent: (fromSectionId: string, toSectionId: string, componentId: string, position?: { x: number; y: number }) => void;
    addAsset: (asset: Omit<Asset, 'id' | 'date'>) => void;
    uploadAsset: (file: File, scope?: AssetScope, options?: { onProgress?: (loaded: number, total: number | null) => void }) => Promise<Asset>;
    importAssetFromUrl: (name: string, url: string, scope?: AssetScope) => Promise<Asset>;
    importStockAsset: (item: { name: string; url: string; media?: 'image' | 'video'; provider?: string; providerId?: string | number }, scope?: AssetScope) => Promise<Asset>;
    deleteAsset: (id: string, scope?: AssetScope) => Promise<void>;
    getScopedAssets: (websiteId?: string) => Asset[];
    getActiveWebsite: () => Website | undefined;
    getActivePage: () => Page | null;
    updateCurrentPage: (updates: Partial<Page>, options?: { recordHistory?: boolean; historyGroup?: string }) => void;
    updateAllPagesGlobalStyles: (globalStyles: Record<string, any>) => void;
    applyPaletteToAllPages: (palette: DesignPalette | { primary: string; secondary: string; accent: string; background: string; text: string; alternate: string; alternateText: string; name: string; mutedText?: string; surface?: string; border?: string }) => void;
    applyTypographyToAllPages: (typography: { headingFont?: string; bodyFont?: string; fontPairId?: string }) => void;
    applyFXToAllPages: (fx: { radius: string; shadow: string; animation?: string | boolean; glass?: boolean }) => void;
    applyGlobalDesignToAllPages: (globalStyles: Record<string, any>) => void;
    updateNavbar: (updates: any) => void;
    updateFooter: (updates: any) => void;
    setEditorState: (updates: Partial<EditorState>) => void;
    setTourState: (updates: Partial<EditorState['tour']>) => void;
    selectSection: (id: string | null) => void;
    selectComponent: (id: string | null) => void;
    selectNode: (id: string | null, kind?: NodeKind | null, mode?: SelectMode) => void;
    selectNodes: (ids: string[]) => void;
    setDevice: (device: DeviceId) => void;
    setZoom: (zoom: number) => void;
    setSaveStatus: (status: SaveStatus) => void;
    setDropTarget: (target: DropTarget | null) => void;
    addCanvasElement: (type: ElementType, catalogId?: string) => string | null;
    addCanvasContainer: () => string | null;
    addCanvasSection: (section?: Record<string, unknown>) => string | null;
    updateCanvasNode: (id: string, patch: Record<string, unknown>, options?: { recordHistory?: boolean; historyGroup?: string }) => void;
    updateCanvasStyles: (id: string, patch: Record<string, unknown>) => void;
    resizeCanvasNode: (id: string, patch: Record<string, unknown>) => void;
    updateFreePosition: (id: string, position: FreePosition) => void;
    updateFreePositions: (items: Array<{ id: string; position: FreePosition }>) => void;
    deleteCanvasNode: (id: string) => void;
    deleteCanvasNodes: (ids: string[]) => void;
    duplicateCanvasNode: (id: string) => string | null;
    duplicateCanvasNodes: (ids: string[]) => string[];
    moveCanvasNode: (id: string, target: DropTarget) => void;
    addPaletteItem: (item: PaletteDragData, target: DropTarget | null, prebuilt?: Record<string, unknown>, at?: { x: number; y: number }) => string | null;
    copyCanvasNode: (id?: string | null) => void;
    pasteCanvasNode: () => string | null;
    shiftCanvasLayer: (id: string, action: LayerShift) => void;
    undo: () => void;
    redo: () => void;
}

/** WS-QA-15: lets a newly added element be moved off a form field it lands on. */
function newElementPlacement(get: () => BuilderStore) {
    return {
        zoom: get().editor.zoom || 100,
        readPosition: (nodeId: string) => {
            const page = get().getActivePage();
            if (!page) return null;
            const found = findNode(normalizeActiveSections(page), nodeId);
            if (!found || found.kind !== 'element' || found.node.locked || !isFreePositioned(found.node)) return null;
            return getFreePosition(found.node);
        },
        writePosition: (nodeId: string, position: FreePosition) => get().updateFreePosition(nodeId, position),
    };
}

migrateLegacyBuilderStorage();

const useBuilderStore = create<BuilderStore>()(
    persist(
        (set, get) => ({
            // State
            websites: [],
            activeWebsiteId: null,
            activePageId: null,
            editor: { ...INITIAL_EDITOR },
            globalAssets: [],
            websiteAssetsByWebsiteId: {},
            history: [],
            historyIndex: -1,
            templateEditor: null,
            clipboard: null,
            websitesLoadError: null,

            resetWorkspace: () => {
                _lastHistoryGroup = null;
                set({
                    websites: [],
                    activeWebsiteId: null,
                    activePageId: null,
                    editor: { ...INITIAL_EDITOR },
                    globalAssets: [],
                    websiteAssetsByWebsiteId: {},
                    history: [],
                    historyIndex: -1,
                    templateEditor: null,
                    clipboard: null,
                    websitesLoadError: null,
                });
            },

            // Actions
            setWebsites: (websites) => set({ websites }),

            startTemplateEditing: (template) => {
                _lastHistoryGroup = null;
                const templateWebsite = templateToBuilderWebsite(template);
                set((state) => ({
                    websites: [
                        ...state.websites.filter((website) => website.id !== templateWebsite.id),
                        templateWebsite,
                    ],
                    activeWebsiteId: templateWebsite.id,
                    activePageId: templateWebsite.activePageId,
                    history: [templateWebsite.pages],
                    historyIndex: 0,
                    templateEditor: {
                        id: template.id,
                        name: template.name,
                        description: template.description || '',
                        category: template.category || 'General',
                        image: template.image || null,
                        scope: template.scope,
                    },
                    editor: {
                        ...state.editor,
                        selectedSectionId: null,
                        selectedComponentId: null,
                        selectedNodeId: null,
                        selectedNodeIds: [],
                        selectedKind: null,
                        showLeftPanel: true,
                        showRightPanel: true,
                        previewMode: false,
                        saveStatus: 'idle',
                        device: 'desktop',
                        zoom: 100,
                        showComponentBar: false,
                    }
                }));
            },

            stopTemplateEditing: () => set({ templateEditor: null }),

            fetchAssets: async (scope = {}) => {
                try {
                    const { default: assetApi } = await import('../api/assets');
                    const response = await assetApi.listAssets(scope);
                    const assets = (response.data.assets || []).map((raw: any) => normalizeAsset(raw, scope));

                    if (scope.websiteId) {
                        set((state) => ({
                            websiteAssetsByWebsiteId: {
                                ...state.websiteAssetsByWebsiteId,
                                [scope.websiteId as string]: assets,
                            }
                        }));
                        return;
                    }

                    set((state) => {
                        const byId = new Map(state.globalAssets.map((asset) => [asset.id, asset]));
                        assets.forEach((asset: Asset) => {
                            const prev = byId.get(asset.id);
                            if (prev && (prev.scope === 'USER' || (!prev.isGlobal && prev.ownerId))) {
                                byId.set(asset.id, {
                                    ...asset,
                                    scope: 'USER',
                                    isGlobal: false,
                                    ownerId: prev.ownerId ?? asset.ownerId,
                                    ownerName: prev.ownerName ?? asset.ownerName,
                                });
                                return;
                            }
                            byId.set(asset.id, asset);
                        });
                        return { globalAssets: Array.from(byId.values()) };
                    });
                } catch (error) {
                    console.error('Failed to fetch assets from backend:', error);
                }
            },

            fetchWebsites: async (institutionId?: string, isAdmin = false) => {
                if (!USE_WEBSITE_API) return;

                try {
                    const { default: websiteApi } = await import('../api/website');
                    let response;

                    if (isAdmin) {
                        response = await websiteApi.getWebsitesAll(institutionId ? { institution_id: institutionId } : undefined);
                    } else {
                        response = await websiteApi.getWebsites(institutionId ? { institution_id: institutionId } : undefined);
                    }

                    const rawWebsites = (response.data && response.data.websites) || [];
                    const websitesFromBackend = Array.isArray(rawWebsites) ? rawWebsites : (rawWebsites.websites || []);

                    const existingById = new Map(get().websites.map((site) => [site.id, site]));
                    const editingId = get().activeWebsiteId;
                    const saving = get().editor.saveStatus === 'saving' || get().editor.saveStatus === 'error';
                    const mapWebsite = (w: any): Website => {
                        const existing = existingById.get(w.id);
                        const mapped = mapWebsiteFromApi(w, existing);
                        const hasInFlightSave = _inFlightSaves.has(w.id) || (editingId === w.id && saving);
                        if (existing && hasInFlightSave) {
                            return {
                                ...mapped,
                                ...(existing.pages?.length ? { pages: existing.pages } : {}),
                                activePageId: existing.activePageId || mapped.activePageId,
                                templateId: existing.templateId || mapped.templateId,
                                builderMeta: existing.builderMeta || mapped.builderMeta,
                                revision: Math.max(existing.revision ?? 1, mapped.revision ?? 1),
                            };
                        }
                        return mapped;
                    };

                    const activeWebsites = websitesFromBackend.map(mapWebsite);

                    // Also fetch deleted websites so the Deleted tab stays populated
                    let deletedWebsites: Website[] = [];
                    try {
                        const deletedResponse = await websiteApi.getWebsites(
                            Object.assign(
                                institutionId ? { institution_id: institutionId } : {},
                                { status: 'DELETED' }
                            )
                        );
                        const rawDeleted = (deletedResponse.data && deletedResponse.data.websites) || [];
                        const deletedFromBackend = Array.isArray(rawDeleted) ? rawDeleted : (rawDeleted.websites || []);
                        deletedWebsites = deletedFromBackend.map(mapWebsite);
                    } catch {
                        // If the backend doesn't support status filter, just continue without deleted
                    }

                    // Merge: active + deleted, deduplicated by id
                    const deletedIds = new Set(deletedWebsites.map((w) => w.id));
                    const merged = [
                        ...activeWebsites.filter((w) => !deletedIds.has(w.id)),
                        ...deletedWebsites,
                    ];

                    set({ websites: merged, websitesLoadError: null });
                } catch (error) {
                    console.error("Failed to fetch websites from backend:", error);
                    set({
                        websitesLoadError:
                            describeRequestError(error, 'load your websites') ??
                            "Couldn't load your websites. Please retry.",
                    });
                }
            },

            createWebsite: async (name, template = 'blank', institutionId?: string) => {
                if (!USE_WEBSITE_API) {
                    const newWebsite = createLocalWebsite(uuidv4(), name, template);
                    set((state) => ({
                        websites: [...state.websites, newWebsite],
                        activeWebsiteId: newWebsite.id,
                        activePageId: newWebsite.activePageId,
                        history: [newWebsite.pages],
                        historyIndex: 0,
                        editor: {
                            ...state.editor,
                            tour: isGuidedTourDone()
                                ? { isActive: false, step: 0, isFinished: true }
                                : { isActive: true, step: 0, isFinished: false }
                        }
                    }));
                    return newWebsite.id;
                }

                const isLocalTemplate = Boolean(TEMPLATE_MAP[template]);
                const templateFn = TEMPLATE_MAP[template] || TEMPLATE_MAP.blank;
                const rawHome = templateFn();
                const homePage = {
                    ...rawHome,
                    footer: stampFooterBrand(rawHome.footer, name) ?? rawHome.footer,
                    meta: {
                        ...(rawHome.meta || {}),
                        title: rawHome.meta?.title === 'Home' ? name : (rawHome.meta?.title || name),
                        description: rawHome.meta?.description?.trim()
                            ? rawHome.meta.description
                            : `${name} — Built with Athena Web Studio`,
                    },
                    schemaVersion: SCHEMA_VERSION,
                };
                const initialContent = toWebsiteContent({
                    pages: [homePage],
                    activePageId: homePage.id,
                    templateId: template,
                });
                const createPayload: Record<string, unknown> = {
                    name,
                    ...(institutionId ? { institution_id: institutionId } : {})
                };

                if (isLocalTemplate) {
                    createPayload.content = initialContent;
                } else {
                    createPayload.template_id = template;
                }

                try {
                    const { default: websiteApi } = await import('../api/website');
                    const response = await websiteApi.createWebsite(createPayload);

                    const w = response.data.website;
                    const newWebsite = mapWebsiteFromApi(w, {
                        id: w.id,
                        name,
                        lastEdited: w.updated_at || w.created_at || new Date().toISOString(),
                        status: 'Draft',
                        pages: initialContent.pages as Page[],
                        activePageId: homePage.id,
                        templateId: template,
                        revision: 1,
                    });

                    set((state) => ({
                        websites: [...state.websites, newWebsite],
                        activeWebsiteId: w.id,
                        activePageId: newWebsite.activePageId,
                        history: [newWebsite.pages],
                        historyIndex: 0,
                        editor: {
                            ...state.editor,
                            tour: isGuidedTourDone()
                                ? { isActive: false, step: 0, isFinished: true }
                                : { isActive: true, step: 0, isFinished: false }
                        }
                    }));
                    return w.id;
                } catch (error) {
                    console.error("Failed to create website on backend:", error);
                    throw error;
                }
            },

            generateAiWebsite: async (payload) => {
                if (!USE_WEBSITE_API) {
                    const localTemplate = payload.template_id && TEMPLATE_MAP[payload.template_id]
                        ? payload.template_id
                        : 'business';
                    const newWebsite = createLocalWebsite(uuidv4(), payload.name.trim(), localTemplate);
                    const home = newWebsite.pages[0];
                    if (home) {
                        const sections = (home.sections || []).map((section: any) => {
                            if (section.type === 'hero' && section.content) {
                                return {
                                    ...section,
                                    content: {
                                        ...section.content,
                                        headline: `${payload.name.trim()}${payload.industry ? ` — ${payload.industry.trim()}` : ''}`,
                                        subheadline: payload.description.trim(),
                                        ...(payload.ctaLabel?.trim() ? { ctaText: payload.ctaLabel.trim() } : {}),
                                    },
                                };
                            }
                            return section;
                        });
                        newWebsite.pages[0] = {
                            ...home,
                            sections,
                            footer: stampFooterBrand(home.footer, payload.name.trim()) ?? home.footer,
                        };
                    }
                    set((state) => ({
                        websites: [...state.websites, newWebsite],
                        activeWebsiteId: newWebsite.id,
                        activePageId: newWebsite.activePageId,
                        history: [newWebsite.pages],
                        historyIndex: 0,
                        editor: {
                            ...state.editor,
                            tour: isGuidedTourDone()
                                ? { isActive: false, step: 0, isFinished: true }
                                : { isActive: true, step: 0, isFinished: false },
                        },
                    }));
                    return { id: newWebsite.id, meta: { generationMode: 'fallback', provider: 'local' } };
                }

                try {
                    const { default: websiteApi } = await import('../api/website');
                    const response = await websiteApi.aiGenerateWebsite(payload);
                    const w = response.data.website;
                    const meta = response.data.meta;
                    const newWebsite = mapWebsiteFromApi(w, {
                        id: w.id,
                        name: payload.name.trim(),
                        lastEdited: w.updated_at || w.created_at || new Date().toISOString(),
                        status: 'Draft',
                        pages: [],
                        activePageId: null,
                        templateId: meta?.templateId || payload.template_id || 'business',
                        revision: w.revision ?? 1,
                    });

                    set((state) => ({
                        websites: [...state.websites, newWebsite],
                        activeWebsiteId: w.id,
                        activePageId: newWebsite.activePageId,
                        history: [newWebsite.pages],
                        historyIndex: 0,
                        editor: {
                            ...state.editor,
                            tour: isGuidedTourDone()
                                ? { isActive: false, step: 0, isFinished: true }
                                : { isActive: true, step: 0, isFinished: false },
                        },
                    }));

                    return { id: w.id, meta };
                } catch (error) {
                    console.error('Failed to generate AI website on backend:', error);
                    throw error;
                }
            },

            updateWebsite: async (id, updates) => {
                const nextUpdates = updates.status
                    ? { ...updates, status: mapWebsiteStatus(updates.status) }
                    : updates;
                set((state) => ({
                    websites: state.websites.map(w => w.id === id ? { ...w, ...nextUpdates } : w)
                }));

                if (!USE_WEBSITE_API) return;

                if (nextUpdates.pages || nextUpdates.activePageId || nextUpdates.name || nextUpdates.status || nextUpdates.builderMeta) {
                    const includeContent = Boolean(nextUpdates.pages || nextUpdates.activePageId || nextUpdates.builderMeta);
                    await runSerializedSave(id, async () => {
                        const website = get().websites.find(w => w.id === id);
                        if (!website) return;
                        try {
                            const response = await patchWebsiteDocument(id, toWebsiteSavePayload(website, { includeContent }), {
                                expectedOwnRevision: () => get().websites.find((item) => item.id === id)?.revision,
                            });
                            const nextRevision = revisionFromSaveResponse(response, website.revision);
                            if (typeof nextRevision === 'number') {
                                set((state) => ({
                                    websites: state.websites.map((item) =>
                                        item.id === id ? { ...item, revision: nextRevision } : item
                                    ),
                                }));
                            }
                        } catch (error) {
                            console.error("Failed to update website on backend:", error);
                            throw error;
                        }
                    });
                }
            },

            flushSaveActiveWebsite: async () => {
                if (_saveTimer) {
                    clearTimeout(_saveTimer);
                    _saveTimer = null;
                }
                const activeId = get().activeWebsiteId;
                if (!activeId) return;

                const performSave = async () => {
                    const state = get();
                    const website = state.websites.find(w => w.id === activeId);
                    if (!website) return;

                    if (!USE_WEBSITE_API) {
                        set((current) => ({
                            websites: current.websites.map((w) =>
                                w.id === activeId ? { ...w, lastEdited: new Date().toISOString() } : w
                            ),
                            editor: { ...current.editor, saveStatus: 'saved' },
                        }));
                        return;
                    }

                    try {
                        if (state.templateEditor && state.templateEditor.id === activeId) {
                            const { default: templateApi } = await import('../api/templates');
                            await templateApi.updateWebsiteTemplate(
                                state.templateEditor.id,
                                builderWebsiteToTemplatePayload(website, state.templateEditor)
                            );
                            set((current) => ({ editor: { ...current.editor, saveStatus: 'saved' } }));
                            return;
                        }

                        const response = await patchWebsiteDocument(activeId, toWebsiteSavePayload(website), {
                            expectedOwnRevision: () => get().websites.find((item) => item.id === activeId)?.revision,
                        });
                        const nextRevision = revisionFromSaveResponse(response, website.revision);
                        set((current) => ({
                            websites: current.websites.map((item) =>
                                item.id === activeId
                                    ? {
                                        ...item,
                                        lastEdited: new Date().toISOString(),
                                        ...(typeof nextRevision === 'number' ? { revision: nextRevision } : {}),
                                    }
                                    : item
                            ),
                            editor: { ...current.editor, saveStatus: 'saved' },
                        }));
                    } catch (error) {
                        console.error("Auto-save failed:", error);
                        const wasAlreadyFailing = get().editor.saveStatus === 'error';
                        set((current) => ({ editor: { ...current.editor, saveStatus: 'error' } }));
                        const networkMessage = describeRequestError(error, 'save your latest changes');
                        if (networkMessage && !wasAlreadyFailing) {
                            // WS-004: never fail silently; the toolbar keeps a Retry save button.
                            toast({
                                title: 'Changes not saved',
                                description: `${networkMessage} Your edits stay in this tab until they save.`,
                                variant: 'destructive',
                            });
                        }
                        if (isRevisionConflict(error)) {
                            toast({
                                title: 'Changed elsewhere',
                                description: 'This site was modified in another tab or by another user. Reload before saving to avoid overwriting changes.',
                                variant: 'destructive',
                            });
                        }
                    }
                };

                if (_inFlightSaves.has(activeId)) {
                    const existingQueued = _queuedSavePromises.get(activeId);
                    if (existingQueued) {
                        await existingQueued;
                        return;
                    }
                    const queuedPromise = runSerializedSave(activeId, async () => {
                        _queuedSavePromises.delete(activeId);
                        await performSave();
                    });
                    _queuedSavePromises.set(activeId, queuedPromise);
                    await queuedPromise;
                    return;
                }

                await runSerializedSave(activeId, async () => {
                    await performSave();
                });
            },

            saveActiveWebsite: async () => {
                if (_saveTimer) clearTimeout(_saveTimer);
                set((state) => ({ editor: { ...state.editor, saveStatus: 'saving' } }));
                _saveTimer = setTimeout(() => {
                    _saveTimer = null;
                    void get().flushSaveActiveWebsite();
                }, SAVE_DEBOUNCE_MS);
            },

            ensureWebsiteNavPages: () => {
                const website = get().getActiveWebsite();
                if (!website) return;
                const nextPages = ensureNavLinkedPages(website.pages);
                if (nextPages.length !== website.pages.length) {
                    get().updateWebsitePages(nextPages);
                }
            },

            fixWebsitePlaceholderLinks: () => {
                const website = get().getActiveWebsite();
                if (!website) return;
                const nextPages = fixPlaceholderLinksInPages(website.pages);
                get().updateWebsitePages(nextPages);
            },

            selectWebsite: async (id) => {
                let website = get().websites.find(w => w.id === id);

                if (USE_WEBSITE_API) {
                    try {
                        const { default: websiteApi } = await import('../api/website');
                        const response = await websiteApi.getWebsiteById(id);
                        const raw = extractWebsiteFromResponse(response.data);
                        if (raw?.id) {
                            const existing = get().websites.find((item) => item.id === id);
                            const keepLocal = get().activeWebsiteId === id && (get().editor.saveStatus === 'saving' || get().editor.saveStatus === 'error');
                            website = mapWebsiteFromApi(raw, keepLocal ? existing : undefined);
                            if (keepLocal && existing?.pages?.length) {
                                website = {
                                    ...website,
                                    pages: existing.pages,
                                    activePageId: existing.activePageId || website.activePageId,
                                };
                            }
                            set((state) => ({
                                websites: state.websites.some((item) => item.id === id)
                                    ? state.websites.map((item) => (item.id === id ? website! : item))
                                    : [...state.websites, website!],
                            }));
                        }
                    } catch (error) {
                        console.error("Failed to fetch website:", error);
                        website = get().websites.find((item) => item.id === id);
                    }
                } else if (!website) {
                    website = createLocalWebsite(id);
                    set((state) => ({ websites: [...state.websites, website!] }));
                }

                if (website) {
                    _lastHistoryGroup = null;
                    const nextPageId = website.activePageId || website.pages[0]?.id;
                    set({
                        activeWebsiteId: id,
                        activePageId: nextPageId,
                        history: [website.pages],
                        historyIndex: 0
                    });
                } else {
                    _lastHistoryGroup = null;
                    set({ templateEditor: null });
                }
            },

            deleteWebsite: async (id: string) => {
                if (USE_WEBSITE_API) {
                    try {
                        const { default: websiteApi } = await import('../api/website');
                        await websiteApi.deleteWebsite(id);
                    } catch (error) {
                        console.error("Failed to delete website from backend:", error);
                        return;
                    }
                }

                set((state) => {
                    const website = state.websites.find(w => w.id === id);
                    if (website && website.status !== 'DELETED') {
                        return {
                            websites: state.websites.map(w => w.id === id ? { ...w, status: 'DELETED' } : w),
                            activeWebsiteId: state.activeWebsiteId === id ? null : state.activeWebsiteId
                        };
                    }
                    return {
                        websites: state.websites.filter(w => w.id !== id),
                        activeWebsiteId: state.activeWebsiteId === id ? null : state.activeWebsiteId
                    };
                });
            },

            duplicateWebsite: async (id: string) => {
                if (!USE_WEBSITE_API) return;
                // WS-QA-18 (WS-028): one duplicate request per website at a time, so a repeated
                // call (double click, two buttons) creates exactly one "(Copy)".
                const pending = duplicateWebsiteInFlight.get(id);
                if (pending) return pending;
                const run = (async () => {
                    try {
                        const { default: websiteApi } = await import('../api/website');
                        await websiteApi.duplicateWebsite(id);
                        await get().fetchWebsites();
                    } catch (error) {
                        console.error("Failed to duplicate website:", error);
                        throw error;
                    } finally {
                        duplicateWebsiteInFlight.delete(id);
                    }
                })();
                duplicateWebsiteInFlight.set(id, run);
                return run;
            },

            restoreWebsite: async (id: string) => {
                if (USE_WEBSITE_API) {
                    try {
                        const { default: websiteApi } = await import('../api/website');
                        await websiteApi.restoreWebsite(id);
                    } catch (error) {
                        console.error("Failed to restore website from backend:", error);
                        throw error;
                    }
                }

                set((state) => ({
                    websites: state.websites.map(w => w.id === id ? { ...w, status: 'Draft' } : w),
                }));
            },

            setActivePage: (pageId) => set((state) => ({
                activePageId: pageId,
                editor: {
                    ...state.editor,
                    selectedSectionId: null,
                    selectedComponentId: null,
                    selectedNodeId: null,
                    selectedNodeIds: [],
                    selectedKind: null,
                    hoveredNodeId: null,
                    showComponentBar: false,
                },
            })),

            addPage: (pageData) => {
                const { activeWebsiteId, websites } = get();
                if (!activeWebsiteId) return;

                const website = websites.find(w => w.id === activeWebsiteId);
                if (!website) return;

                const source = website.pages.find((page) => page.id === get().activePageId) || website.pages[0];
                const pageName = pageData.name || 'New Page';
                const pageSlug = pageData.slug || `/${pageName.toLowerCase().replace(/\s+/g, '-')}`;

                const newPage: Page = {
                    id: uuidv4(),
                    name: pageName,
                    slug: pageSlug,
                    sections: pageData.sections || [],
                    meta: {
                        title: pageName,
                        description: ''
                    },
                    navbar: source?.navbar,
                    footer: 'footer' in pageData ? pageData.footer : (source?.footer || null),
                    globalStyles: source?.globalStyles,
                };

                let updatedPages = [...website.pages, newPage];

                // Auto-add new page (and Home if missing) to all navbars
                if (source?.navbar?.links && Array.isArray(source.navbar.links)) {
                    const homePage = website.pages.find((p) => p.slug === '/') || website.pages[0];
                    const hasHomeLink = source.navbar.links.some((l: any) => (l.href || l.url) === '/');
                    const hasLink = source.navbar.links.some((l: any) => (l.href || l.url) === pageSlug);
                    if (!hasLink || !hasHomeLink) {
                        const homeLink = !hasHomeLink && pageSlug !== '/'
                            ? { id: uuidv4(), label: homePage?.name || 'Home', href: '/' }
                            : null;
                        const newLink = !hasLink ? { id: uuidv4(), label: pageName, href: pageSlug } : null;

                        updatedPages = updatedPages.map(p => {
                            if (!p.navbar) return p;
                            const currentLinks = [...(p.navbar.links || [])];
                            if (homeLink && !currentLinks.some((l: any) => (l.href || l.url) === '/')) {
                                currentLinks.unshift(homeLink);
                            }
                            if (newLink && !currentLinks.some((l: any) => (l.href || l.url) === pageSlug)) {
                                const insertIdx = currentLinks.length > 1 && currentLinks[currentLinks.length - 1]?.isButton
                                    ? currentLinks.length - 1
                                    : currentLinks.length;
                                currentLinks.splice(insertIdx, 0, newLink);
                            }
                            return {
                                ...p,
                                navbar: {
                                    ...p.navbar,
                                    links: currentLinks,
                                },
                            };
                        });
                    }
                }

                get().updateWebsitePages(updatedPages);
                set((state) => ({
                    activePageId: newPage.id,
                    editor: { ...state.editor, previewMode: false },
                }));
                get().saveActiveWebsite();
            },

            renamePage: (pageId, name) => {
                const website = get().getActiveWebsite();
                if (!website || !name.trim()) return;
                const slug = `/${name.trim().toLowerCase().replace(/\s+/g, '-')}`;
                const newPages = website.pages.map((page) => {
                    if (page.id !== pageId) return page;
                    return {
                        ...page,
                        name: name.trim(),
                        slug: page.slug === '/' ? '/' : slug,
                        meta: { ...page.meta, title: name.trim() },
                    };
                });
                get().updateWebsitePages(newPages);
                get().saveActiveWebsite();
            },

            setHomePage: (pageId) => {
                const website = get().getActiveWebsite();
                if (!website) return;
                const nextHome = website.pages.find((page) => page.id === pageId);
                if (!nextHome) return;
                const previousHome = website.pages.find((page) => page.slug === '/');
                const newPages = website.pages.map((page) => {
                    if (page.id === pageId) return { ...page, slug: '/' };
                    if (previousHome && page.id === previousHome.id) {
                        const fallback = `/${page.name.toLowerCase().replace(/\s+/g, '-') || 'home'}`;
                        return { ...page, slug: fallback === '/' ? '/home' : fallback };
                    }
                    return page;
                });
                get().updateWebsitePages(newPages);
                get().saveActiveWebsite();
            },

            reorderPage: (pageId, toIndex) => {
                const website = get().getActiveWebsite();
                if (!website) return;
                const moved = movePage(website.pages, pageId, toIndex);
                if (moved === website.pages) return;
                get().updateWebsitePages(orderNavLinksByPages(moved, normalizeInternalSlug));
                get().saveActiveWebsite();
            },

            duplicatePage: (pageId) => {
                const website = get().getActiveWebsite();
                if (!website) return;
                const page = website.pages.find(p => p.id === pageId);
                if (!page) return;

                const newPage = {
                    ...page,
                    id: uuidv4(),
                    name: `${page.name} (Copy)`,
                    slug: `${page.slug}-copy`,
                };

                get().updateWebsitePages([...website.pages, newPage]);
                get().saveActiveWebsite();
            },

            deletePage: (pageId) => {
                const website = get().getActiveWebsite();
                if (!website || website.pages.length <= 1) return;

                const deleted = website.pages.find((p) => p.id === pageId);
                const deletedSlug = deleted ? normalizeInternalSlug(deleted.slug) : null;
                const newPages = website.pages
                    .filter((p) => p.id !== pageId)
                    .map((p) => {
                        if (!deletedSlug) return p;
                        const nextNavbar = Array.isArray(p.navbar?.links)
                            ? {
                                ...p.navbar,
                                links: p.navbar.links.filter(
                                    (l: any) => normalizeInternalSlug(l?.href || l?.url) !== deletedSlug
                                ),
                            }
                            : p.navbar;
                        const nextFooter = Array.isArray(p.footer?.columns)
                            ? {
                                ...p.footer,
                                columns: p.footer.columns.map((col: any) => ({
                                    ...col,
                                    links: Array.isArray(col.links)
                                        ? col.links.filter((l: any) => normalizeInternalSlug(l?.href || l?.url) !== deletedSlug)
                                        : col.links,
                                })),
                            }
                            : p.footer;
                        return {
                            ...p,
                            navbar: nextNavbar,
                            footer: nextFooter,
                        };
                    });
                const nextActiveId = get().activePageId === pageId || website.activePageId === pageId
                    ? newPages[0].id
                    : (get().activePageId || website.activePageId);

                get().updateWebsitePages(newPages);
                set((state) => ({
                    activePageId: nextActiveId,
                    websites: state.websites.map(w =>
                        w.id === state.activeWebsiteId ? { ...w, activePageId: nextActiveId } : w
                    )
                }));
                get().saveActiveWebsite();
            },

            updatePageSEO: (pageId, seoUpdates) => {
                const website = get().getActiveWebsite();
                if (!website) return;
                const newPages = website.pages.map(p =>
                    p.id === pageId ? { ...p, meta: { ...p.meta, ...seoUpdates } } : p
                );
                get().updateWebsitePages(newPages, { historyGroup: `seo:${pageId}` });
                get().saveActiveWebsite();
            },

            updateWebsitePages: (newPages, options) => {
                const { activeWebsiteId, history, historyIndex } = get();
                if (!activeWebsiteId) return;

                const stamped = newPages.map((page) => ({
                    ...page,
                    schemaVersion: page.schemaVersion || SCHEMA_VERSION,
                }));

                if (options?.recordHistory === false) {
                    set((state) => ({
                        websites: state.websites.map(w =>
                            w.id === activeWebsiteId ? { ...w, pages: stamped, lastEdited: new Date().toISOString() } : w
                        ),
                    }));
                    return;
                }

                const group = options?.historyGroup ?? null;
                let newHistory: Page[][];
                if (group && group === _lastHistoryGroup && historyIndex >= 0 && historyIndex < history.length) {
                    newHistory = history.slice(0, historyIndex + 1);
                    newHistory[historyIndex] = stamped;
                } else {
                    newHistory = history.slice(0, historyIndex + 1);
                    newHistory.push(stamped);
                    if (newHistory.length > MAX_HISTORY) {
                        newHistory = newHistory.slice(newHistory.length - MAX_HISTORY);
                    }
                    _lastHistoryGroup = group;
                }

                set((state) => ({
                    websites: state.websites.map(w =>
                        w.id === activeWebsiteId ? { ...w, pages: stamped, lastEdited: new Date().toISOString() } : w
                    ),
                    history: newHistory,
                    historyIndex: newHistory.length - 1
                }));
            },

            addSection: (section, index) => {
                const page = get().getActivePage();
                if (!page) return;

                const newSections = [...page.sections];
                const targetIndex = index ?? newSections.length;
                newSections.splice(targetIndex, 0, section);

                get().updateCurrentPage({ sections: newSections });
                get().saveActiveWebsite();
            },

            updateSection: (sectionId, updates, options) => {
                const page = get().getActivePage();
                if (!page) return;

                const newSections = page.sections.map(s =>
                    s.id === sectionId ? { ...s, ...updates } : s
                );

                get().updateCurrentPage({ sections: newSections }, options);
                get().saveActiveWebsite();
            },

            deleteSection: (sectionId) => {
                const page = get().getActivePage();
                if (!page) return;

                const newSections = page.sections.filter(s => s.id !== sectionId);
                get().updateCurrentPage({ sections: newSections });
                get().saveActiveWebsite();
            },

            reorderSections: (ids) => {
                const page = get().getActivePage();
                if (!page) return;

                const sectionMap = new Map(page.sections.map(s => [s.id, s]));
                const seen = new Set<string>();
                const ordered = ids
                    .map((id) => sectionMap.get(id))
                    .filter((section): section is NonNullable<typeof section> => {
                        if (!section || seen.has(section.id)) return false;
                        seen.add(section.id);
                        return true;
                    });
                const rest = page.sections.filter((section) => !seen.has(section.id));
                const newSections = [...ordered, ...rest].map((section, index) => ({
                    ...section,
                    order: index,
                }));

                get().updateCurrentPage({ sections: newSections });
                get().saveActiveWebsite();
            },

            addComponent: (sectionId, component) => {
                const page = get().getActivePage();
                if (!page) return null;
                const id = component.id || uuidv4();

                const newSections = page.sections.map(s => {
                    if (s.id === sectionId) {
                        return {
                            ...s,
                            components: [...(s.components || []), {
                                ...component,
                                id,
                                position: component.position || { x: 0, y: 0 },
                                style: component.style || {}
                            }]
                        };
                    }
                    return s;
                });

                get().updateCurrentPage({ sections: newSections });
                get().saveActiveWebsite();
                return id;
            },

            updateComponent: (sectionId, componentId, updates, options) => {
                const page = get().getActivePage();
                if (!page) return;

                const newSections = page.sections.map(s => {
                    if (s.id === sectionId) {
                        return {
                            ...s,
                            components: (s.components || []).map(c =>
                                c.id === componentId ? { ...c, ...updates } : c
                            )
                        };
                    }
                    return s;
                });

                get().updateCurrentPage({ sections: newSections });
                if (options?.persist !== false) get().saveActiveWebsite();
            },

            deleteComponent: (sectionId, componentId) => {
                const page = get().getActivePage();
                if (!page) return;

                const newSections = page.sections.map(s => {
                    if (s.id === sectionId) {
                        return {
                            ...s,
                            components: (s.components || []).filter(c => c.id !== componentId)
                        };
                    }
                    return s;
                });

                get().updateCurrentPage({ sections: newSections });
                get().saveActiveWebsite();
            },

            moveComponent: (fromSectionId, toSectionId, componentId, position) => {
                const page = get().getActivePage();
                if (!page) return;
                if (fromSectionId === toSectionId) {
                    if (position) get().updateComponent(fromSectionId, componentId, { position });
                    return;
                }

                let moved: Record<string, unknown> | null = null;
                const stripped = page.sections.map((section) => {
                    if (section.id !== fromSectionId) return section;
                    const components = section.components || [];
                    moved = components.find((component) => component.id === componentId) || null;
                    return { ...section, components: components.filter((component) => component.id !== componentId) };
                });
                if (!moved) return;

                const newSections = stripped.map((section) => {
                    if (section.id !== toSectionId) return section;
                    return {
                        ...section,
                        components: [
                            ...(section.components || []),
                            { ...moved, position: position || moved.position },
                        ],
                    };
                });

                get().updateCurrentPage({ sections: newSections });
                get().saveActiveWebsite();
                get().selectSection(toSectionId);
                get().selectComponent(componentId);
            },

            addAsset: (asset) => set((state) => ({
                globalAssets: [
                    {
                        ...asset,
                        id: uuidv4(),
                        date: new Date().toISOString(),
                        size: asset.size || '0.5 MB'
                    },
                    ...state.globalAssets
                ]
            })),

            uploadAsset: async (file, scope = {}, options = {}) => {
                try {
                    const sizeError = getAssetUploadSizeError(file);
                    if (sizeError) throw new Error(sizeError);

                    const { default: assetApi } = await import('../api/assets');
                    const response = await assetApi.uploadAsset(file, scope, options?.onProgress);
                    const asset = attachCurrentOwner(normalizeAsset(response.data.asset, scope));

                    if (scope.websiteId) {
                        set((state) => ({
                            websiteAssetsByWebsiteId: {
                                ...state.websiteAssetsByWebsiteId,
                                [scope.websiteId as string]: [
                                    asset,
                                    ...(state.websiteAssetsByWebsiteId[scope.websiteId as string] || []),
                                ],
                            }
                        }));
                        return asset;
                    }

                    set((state) => ({ globalAssets: [asset, ...state.globalAssets.filter((item) => item.id !== asset.id)] }));
                    return asset;
                } catch (error) {
                    console.error('Failed to upload asset:', error);
                    throw error;
                }
            },

            importAssetFromUrl: async (name, url, scope = {}) => {
                try {
                    const { default: assetApi } = await import('../api/assets');
                    const response = await assetApi.importAssetFromUrl({ name, url }, scope);
                    const asset = attachCurrentOwner(normalizeAsset(response.data.asset, scope));

                    if (scope.websiteId) {
                        set((state) => ({
                            websiteAssetsByWebsiteId: {
                                ...state.websiteAssetsByWebsiteId,
                                [scope.websiteId as string]: [
                                    asset,
                                    ...(state.websiteAssetsByWebsiteId[scope.websiteId as string] || []),
                                ],
                            }
                        }));
                        return asset;
                    }

                    set((state) => ({ globalAssets: [asset, ...state.globalAssets.filter((item) => item.id !== asset.id)] }));
                    return asset;
                } catch (error) {
                    console.error('Failed to import asset from URL:', error);
                    throw error;
                }
            },

            importStockAsset: async (item, scope = {}) => {
                try {
                    const { default: assetApi, isWebsiteMissingError } = await import('../api/assets');
                    const payload = {
                        name: item.name,
                        url: item.url,
                        media_type: item.media === 'video' ? 'video' : 'photo',
                        type: item.media === 'video' ? 'video' : 'photo',
                        provider: item.provider,
                        provider_id: item.providerId,
                    };

                    const importWithScope = async (nextScope: AssetScope) => {
                        try {
                            return await assetApi.importStock(payload, nextScope);
                        } catch (stockError) {
                            // Older backends may only expose import-url for remote media.
                            return await assetApi.importAssetFromUrl({ name: item.name, url: item.url }, nextScope);
                        }
                    };

                    let usedScope: AssetScope = scope;
                    let response;
                    try {
                        response = await importWithScope(scope);
                    } catch (primaryError) {
                        // Stock import sometimes rejects website scope; personal library still works.
                        if (scope.websiteId && isWebsiteMissingError(primaryError)) {
                            usedScope = { scope: 'USER' };
                            response = await importWithScope(usedScope);
                        } else {
                            throw primaryError;
                        }
                    }

                    const asset = attachCurrentOwner(normalizeAsset(response.data.asset || response.data, usedScope));

                    if (scope.websiteId) {
                        set((state) => ({
                            websiteAssetsByWebsiteId: {
                                ...state.websiteAssetsByWebsiteId,
                                [scope.websiteId as string]: [
                                    asset,
                                    ...(state.websiteAssetsByWebsiteId[scope.websiteId as string] || []).filter((row) => row.id !== asset.id),
                                ],
                            },
                            globalAssets: [asset, ...state.globalAssets.filter((row) => row.id !== asset.id)],
                        }));
                        return asset;
                    }

                    set((state) => ({ globalAssets: [asset, ...state.globalAssets.filter((row) => row.id !== asset.id)] }));
                    return asset;
                } catch (error) {
                    console.error('Failed to import stock asset:', error);
                    throw error;
                }
            },

            deleteAsset: async (id, scope = {}) => {
                try {
                    const { default: assetApi } = await import('../api/assets');
                    await assetApi.deleteAsset(id, scope);

                    if (scope.websiteId) {
                        set((state) => ({
                            websiteAssetsByWebsiteId: {
                                ...state.websiteAssetsByWebsiteId,
                                [scope.websiteId as string]: (state.websiteAssetsByWebsiteId[scope.websiteId as string] || []).filter(a => a.id !== id),
                            }
                        }));
                        return;
                    }

                    set((state) => ({ globalAssets: state.globalAssets.filter(a => a.id !== id) }));
                } catch (error) {
                    console.error('Failed to delete asset:', error);
                    throw error;
                }
            },

            getScopedAssets: (websiteId) => {
                const { globalAssets, websiteAssetsByWebsiteId } = get();
                if (websiteId) {
                    const websiteAssets = websiteAssetsByWebsiteId[websiteId] || [];
                    // Merge global assets in, deduplicating by id (website-scoped take priority)
                    const websiteIds = new Set(websiteAssets.map((a) => a.id));
                    const merged = [...websiteAssets, ...globalAssets.filter((a) => !websiteIds.has(a.id))];
                    return merged;
                }
                return globalAssets;
            },

            getActiveWebsite: () => {
                const { websites, activeWebsiteId } = get();
                return websites.find(w => w.id === activeWebsiteId);
            },

            getActivePage: () => {
                const website = get().getActiveWebsite();
                if (!website) return null;
                return website.pages.find(p => p.id === get().activePageId) || website.pages[0];
            },

            updateCurrentPage: (updates, options) => {
                const website = get().getActiveWebsite();
                const activePageId = get().activePageId;
                if (!website || !activePageId) return;

                const newPages = website.pages.map(p =>
                    p.id === activePageId ? { ...p, ...updates } : p
                );

                get().updateWebsitePages(newPages, options);
            },

            updateAllPagesGlobalStyles: (globalStyles) => {
                const website = get().getActiveWebsite();
                if (!website) return;
                const newPages = website.pages.map(p => ({ ...p, globalStyles: { ...(p.globalStyles || {}), ...globalStyles } }));
                get().updateWebsitePages(newPages);
                get().saveActiveWebsite();
            },

            applyPaletteToAllPages: (paletteInput) => {
                const website = get().getActiveWebsite();
                if (!website) return;
                const palette: DesignPalette = {
                    mutedText: paletteInput.mutedText || (paletteInput.text === '#f8fafc' ? '#94a3b8' : '#475569'),
                    surface: paletteInput.surface || (paletteInput.background === '#020617' ? '#0f172a' : '#f8fafc'),
                    border: paletteInput.border || (paletteInput.background === '#020617' ? '#1e293b' : '#e2e8f0'),
                    ...paletteInput,
                };
                const newPages = website.pages.map(p => {
                    const normalized = normalizeActiveSections(p);
                    const styledSections = applyPaletteToSections(normalized, palette);
                    const chrome = applyPaletteToChrome(
                        p.navbar as Record<string, unknown> | undefined,
                        p.footer as Record<string, unknown> | undefined,
                        palette
                    );
                    return {
                        ...p,
                        globalStyles: {
                            ...(p.globalStyles || {}),
                            primaryColor: palette.primary,
                            secondaryColor: palette.secondary,
                            accentColor: palette.accent,
                            backgroundColor: palette.background,
                            textColor: palette.text,
                            mutedTextColor: palette.mutedText,
                            surfaceColor: palette.surface,
                            borderColor: palette.border,
                            alternateBackground: palette.alternate,
                            alternateTextColor: palette.alternateText,
                            selectedPalette: palette.name
                        },
                        sections: styledSections as unknown as Page['sections'],
                        navbar: (chrome.navbar || p.navbar) as Page['navbar'],
                        footer: (chrome.footer || p.footer) as Page['footer'],
                    };
                });
                get().updateWebsitePages(newPages);
                get().saveActiveWebsite();
            },

            applyTypographyToAllPages: (typography) => {
                const website = get().getActiveWebsite();
                if (!website) return;
                const newPages = website.pages.map(p => {
                    const normalized = normalizeActiveSections(p);
                    const styledSections = applyTypographyToSections(normalized, typography);
                    return {
                        ...p,
                        globalStyles: {
                            ...(p.globalStyles || {}),
                            ...(typography.headingFont ? { headingFont: typography.headingFont } : {}),
                            ...(typography.bodyFont ? { bodyFont: typography.bodyFont } : {}),
                            ...(typography.bodyFont || typography.headingFont
                                ? { fontFamily: typography.bodyFont || typography.headingFont }
                                : {}),
                            ...(typography.fontPairId ? { fontPairId: typography.fontPairId } : {}),
                        },
                        sections: styledSections as unknown as Page['sections'],
                    };
                });
                get().updateWebsitePages(newPages);
                get().saveActiveWebsite();
            },

            applyFXToAllPages: (fx) => {
                const website = get().getActiveWebsite();
                if (!website) return;
                const designFx: DesignFX = {
                    radius: fx.radius,
                    shadow: fx.shadow,
                    animation: fx.animation ?? true,
                    glass: Boolean(fx.glass),
                };
                const newPages = website.pages.map(p => {
                    const normalized = normalizeActiveSections(p);
                    const styledSections = applyFXToSections(normalized, designFx);
                    const nextNavbar = applyFXToChrome(p.navbar as Record<string, unknown> | undefined, designFx);
                    return {
                        ...p,
                        globalStyles: {
                            ...(p.globalStyles || {}),
                            borderRadius: fx.radius,
                            shadows: fx.shadow,
                            animations: fx.animation !== undefined ? fx.animation : true,
                            glassmorphism: Boolean(fx.glass)
                        },
                        sections: styledSections as unknown as Page['sections'],
                        navbar: (nextNavbar || p.navbar) as Page['navbar'],
                    };
                });
                get().updateWebsitePages(newPages);
                get().saveActiveWebsite();
            },

            applyGlobalDesignToAllPages: (globalStyles) => {
                const website = get().getActiveWebsite();
                if (!website) return;
                const palette = derivePaletteFromGlobalStyles(globalStyles);
                const newPages = website.pages.map(p => {
                    const mergedGlobal = { ...(p.globalStyles || {}), ...globalStyles };
                    let sections = applyPaletteToSections(normalizeActiveSections(p), palette);
                    sections = applyTypographyToSections(sections, {
                        headingFont: mergedGlobal.headingFont ? String(mergedGlobal.headingFont) : undefined,
                        bodyFont: mergedGlobal.bodyFont ? String(mergedGlobal.bodyFont) : undefined,
                    });
                    const fxConfig: DesignFX = {
                        radius: String(mergedGlobal.borderRadius || '12px'),
                        shadow: String(mergedGlobal.shadows || 'subtle'),
                        animation: mergedGlobal.animations ?? true,
                        glass: Boolean(mergedGlobal.glassmorphism),
                    };
                    sections = applyFXToSections(sections, fxConfig);
                    const chrome = applyPaletteToChrome(
                        p.navbar as Record<string, unknown> | undefined,
                        p.footer as Record<string, unknown> | undefined,
                        palette
                    );
                    const nextNavbar = applyFXToChrome(chrome.navbar as Record<string, unknown> | undefined, fxConfig);
                    return {
                        ...p,
                        globalStyles: mergedGlobal,
                        sections: sections as unknown as Page['sections'],
                        navbar: (nextNavbar || chrome.navbar || p.navbar) as Page['navbar'],
                        footer: (chrome.footer || p.footer) as Page['footer'],
                    };
                });
                get().updateWebsitePages(newPages);
                get().saveActiveWebsite();
            },

            updateNavbar: (updates) => {
                const website = get().getActiveWebsite();
                if (!website) return;
                const newPages = website.pages.map(p => ({
                    ...p,
                    navbar: { ...(p.navbar || {}), ...updates }
                }));
                get().updateWebsitePages(newPages);
                get().saveActiveWebsite();
            },

            updateFooter: (updates) => {
                const page = get().getActivePage();
                if (!page) return;
                get().updateCurrentPage({
                    footer: updates == null ? null : { ...(page.footer || {}), ...updates },
                });
                get().saveActiveWebsite();
            },

            setEditorState: (updates) => set((state) => ({
                editor: { ...state.editor, ...updates }
            })),

            setTourState: (updates) => set((state) => ({
                editor: {
                    ...state.editor,
                    tour: { ...state.editor.tour, ...updates }
                }
            })),

            selectSection: (id) => set((state) => ({
                editor: {
                    ...state.editor,
                    selectedSectionId: id,
                    selectedComponentId: null,
                    selectedNodeId: id,
                    selectedNodeIds: id ? [id] : [],
                    selectedKind: id ? 'section' : null,
                    showComponentBar: false,
                    showRightPanel: id ? true : state.editor.showRightPanel,
                }
            })),

            selectComponent: (id) => set((state) => ({
                editor: {
                    ...state.editor,
                    selectedComponentId: id,
                    selectedNodeId: id,
                    selectedNodeIds: id ? [id] : [],
                    selectedKind: id ? 'element' : state.editor.selectedKind,
                    showComponentBar: id ? state.editor.showComponentBar : false,
                    showRightPanel: !!id || state.editor.showRightPanel,
                }
            })),

            selectNode: (id, kind = null, mode = 'replace') => set((state) => {
                const page = get().getActivePage();
                const sections = page ? normalizeActiveSections(page) : [];
                const location = findNode(sections, id);
                const resolvedKind = kind || location?.kind || resolveNodeKind(sections, id || '', null);
                const currentIds = selectedIdsOf(state.editor);
                const canJoin = selectionCanJoin(state.editor.selectedKind, resolvedKind, currentIds.length);
                const ids = nextSelectedIds(currentIds, id, mode, canJoin);
                const primaryId = id && ids.includes(id) ? id : ids[ids.length - 1] || null;
                const primaryLocation = primaryId ? findNode(sections, primaryId) : null;
                const primaryKind = primaryId
                    ? (primaryId === id ? resolvedKind : primaryLocation?.kind || resolveNodeKind(sections, primaryId, null))
                    : null;
                const isImageElement = primaryLocation?.kind === 'element' && primaryLocation.element?.type === 'image';
                return {
                    editor: {
                        ...state.editor,
                        selectedNodeId: primaryId,
                        selectedNodeIds: ids,
                        selectedKind: primaryId ? primaryKind : null,
                        selectedSectionId: primaryKind === 'section'
                            ? primaryId
                            : primaryLocation?.section?.id || (primaryKind === 'navbar' || primaryKind === 'footer' ? null : state.editor.selectedSectionId),
                        selectedComponentId: primaryLocation?.isFloating ? primaryId : null,
                        showRightPanel: true,
                        leftNavTab: isImageElement ? 'assets' : state.editor.leftNavTab,
                        showLeftPanel: isImageElement ? true : state.editor.showLeftPanel,
                    }
                };
            }),

            selectNodes: (ids) => set((state) => {
                const unique = [...new Set(ids.filter(Boolean))];
                const page = get().getActivePage();
                const sections = page ? normalizeActiveSections(page) : [];
                const primaryId = unique[unique.length - 1] || null;
                const location = primaryId ? findNode(sections, primaryId) : null;
                const primaryKind = primaryId ? location?.kind || resolveNodeKind(sections, primaryId, null) : null;
                return {
                    editor: {
                        ...state.editor,
                        selectedNodeId: primaryId,
                        selectedNodeIds: unique,
                        selectedKind: primaryKind,
                        selectedSectionId: primaryKind === 'section'
                            ? primaryId
                            : location?.section?.id || (primaryKind === 'navbar' || primaryKind === 'footer' ? null : state.editor.selectedSectionId),
                        selectedComponentId: location?.isFloating ? primaryId : null,
                        showRightPanel: true,
                    }
                };
            }),

            setDevice: (device) => set((state) => ({
                editor: { ...state.editor, device }
            })),

            setZoom: (zoom) => set((state) => ({
                editor: { ...state.editor, zoom: Math.max(15, Math.min(200, zoom)) }
            })),

            setSaveStatus: (status) => set((state) => ({
                editor: { ...state.editor, saveStatus: status }
            })),

            setDropTarget: (target) => set((state) => ({
                editor: { ...state.editor, dropTarget: target }
            })),

            addCanvasElement: (type, catalogId) => {
                const page = get().getActivePage();
                if (!page) return null;
                const result = addElementToPage(page, get().editor.selectedNodeId, type, catalogId);
                get().updateCurrentPage({ sections: result.sections });
                get().saveActiveWebsite();
                get().selectNode(result.selectId, result.selectKind);
                if (result.selectKind === 'element') keepNewElementOffFormControls(result.selectId, newElementPlacement(get));
                return result.selectId;
            },

            addCanvasContainer: () => {
                const page = get().getActivePage();
                if (!page) return null;
                const result = addContainerToPage(page, get().editor.selectedNodeId);
                get().updateCurrentPage({ sections: result.sections });
                get().saveActiveWebsite();
                get().selectNode(result.selectId, result.selectKind);
                return result.selectId;
            },

            addCanvasSection: (section) => {
                const page = get().getActivePage();
                if (!page) return null;
                const result = addSectionToPage(page, get().editor.selectedNodeId, section);
                get().updateCurrentPage({ sections: result.sections });
                get().saveActiveWebsite();
                get().selectNode(result.selectId, result.selectKind);
                return result.selectId;
            },

            updateCanvasNode: (id, patch, options) => {
                const page = get().getActivePage();
                if (!page) return;
                const found = findNode(normalizeActiveSections(page), id);
                if (found?.node.locked && !('locked' in patch) && !('visible' in patch) && !('visibility' in patch)) return;
                get().updateCurrentPage({ sections: applyNodePatch(page, id, patch) }, options);
                get().saveActiveWebsite();
            },

            updateCanvasStyles: (id, patch) => {
                const page = get().getActivePage();
                if (!page) return;
                const found = findNode(normalizeActiveSections(page), id);
                if (found?.node.locked) return;
                get().updateCurrentPage({ sections: applyStylePatch(page, id, get().editor.device, patch) });
                get().saveActiveWebsite();
            },

            resizeCanvasNode: (id, patch) => {
                const page = get().getActivePage();
                if (!page) return;
                const found = findNode(normalizeActiveSections(page), id);
                if (found?.node.locked) return;
                get().updateCurrentPage({ sections: applyResize(page, id, get().editor.device, patch) });
                get().saveActiveWebsite();
            },

            updateFreePosition: (id, position) => {
                const page = get().getActivePage();
                if (!page) return;
                if (id === 'navbar' && page.navbar) {
                    const flowHeight = readNavbarFlowHeight(page.navbar.styles);
                    get().updateCurrentPage({
                        navbar: {
                            ...page.navbar,
                            styles: {
                                ...(page.navbar.styles || {}),
                                position: 'absolute',
                                left: `${Math.round(position.x)}px`,
                                top: `${Math.round(position.y)}px`,
                                ...(position.width != null ? { width: `${Math.round(position.width)}px` } : {}),
                                sticky: false,
                                ...(flowHeight ? { flowHeight } : {}),
                            },
                        },
                    });
                    get().saveActiveWebsite();
                    return;
                }
                const found = findNode(normalizeActiveSections(page), id);
                if (found?.node.locked) return;
                get().updateCurrentPage({ sections: applyFreePosition(page, id, get().editor.device, position) });
                get().saveActiveWebsite();
            },

            updateFreePositions: (items) => {
                const page = get().getActivePage();
                if (!page || !items.length) return;
                const navbarItem = items.find((item) => item.id === 'navbar');
                const others = items.filter((item) => item.id !== 'navbar');
                const patch: { navbar?: typeof page.navbar; sections?: ReturnType<typeof applyManyFreePositions> } = {};
                if (navbarItem && page.navbar) {
                    const flowHeight = readNavbarFlowHeight(page.navbar.styles);
                    patch.navbar = {
                        ...page.navbar,
                        styles: {
                            ...(page.navbar.styles || {}),
                            position: 'absolute',
                            left: `${Math.round(navbarItem.position.x)}px`,
                            top: `${Math.round(navbarItem.position.y)}px`,
                            ...(navbarItem.position.width != null ? { width: `${Math.round(navbarItem.position.width)}px` } : {}),
                            sticky: false,
                            ...(flowHeight ? { flowHeight } : {}),
                        },
                    };
                }
                if (others.length) {
                    patch.sections = applyManyFreePositions(page, get().editor.device, others);
                }
                if (!patch.navbar && !patch.sections) return;
                get().updateCurrentPage(patch);
                get().saveActiveWebsite();
            },

            deleteCanvasNode: (id) => {
                if (id === 'footer') {
                    const page = get().getActivePage();
                    if (!page) return;
                    get().updateCurrentPage({ footer: null });
                    get().saveActiveWebsite();
                    get().selectNode(null);
                    return;
                }
                const page = get().getActivePage();
                if (!page) return;
                if (id === 'navbar' && page.navbar) {
                    get().updateCurrentPage({ navbar: null });
                    get().saveActiveWebsite();
                    get().selectNode(null);
                    return;
                }
                if (id === 'navbar-logo' && page.navbar) {
                    get().updateNavbar({ logo: { text: '', imageUrl: '' } });
                    get().selectNode('navbar', 'navbar');
                    return;
                }
                if (id.startsWith('navbar-link-') && page.navbar) {
                    const linkId = id.slice('navbar-link-'.length);
                    get().updateNavbar({
                        links: (page.navbar.links || []).filter((link: { id: string }) => link.id !== linkId),
                    });
                    get().selectNode('navbar', 'navbar');
                    return;
                }
                const found = findNode(normalizeActiveSections(page), id);
                if (found?.node.locked) return;
                const remaining = selectedIdsOf(get().editor).filter((item) => item !== id);
                const next = applyDelete(page, id);
                if (!next) return;
                get().updateCurrentPage({ sections: next });
                get().saveActiveWebsite();
                if (remaining.length) {
                    get().selectNodes(remaining);
                    return;
                }
                const nextSelection = getSelectionAfterDelete(normalizeActiveSections(page), id);
                if (nextSelection) {
                    get().selectNode(nextSelection.id, nextSelection.kind);
                } else {
                    get().selectNode(null);
                }
            },

            deleteCanvasNodes: (ids) => {
                const unique = [...new Set(ids.filter(Boolean))];
                if (!unique.length) return;
                if (unique.length === 1) {
                    get().deleteCanvasNode(unique[0]);
                    return;
                }
                const page = get().getActivePage();
                if (!page) return;
                get().updateCurrentPage({ sections: applyDeleteMany(page, unique) });
                get().saveActiveWebsite();
                get().selectNode(null);
            },

            duplicateCanvasNode: (id) => {
                const ids = get().duplicateCanvasNodes([id]);
                return ids[0] || null;
            },

            duplicateCanvasNodes: (ids) => {
                const page = get().getActivePage();
                if (!page) return [];
                const unique = [...new Set(ids.filter(Boolean))];
                if (!unique.length) return [];
                if (unique.length === 1) {
                    const found = findNode(normalizeActiveSections(page), unique[0]);
                    if (found?.node.locked) return [];
                    const result = applyDuplicate(page, unique[0], get().editor.device);
                    if (!result) return [];
                    get().updateCurrentPage({ sections: result.sections });
                    get().saveActiveWebsite();
                    get().selectNode(result.newId);
                    return [result.newId];
                }
                const result = applyDuplicateMany(page, unique, get().editor.device);
                if (!result.newIds.length) return [];
                get().updateCurrentPage({ sections: result.sections });
                get().saveActiveWebsite();
                get().selectNodes(result.newIds);
                return result.newIds;
            },

            moveCanvasNode: (id, target) => {
                const page = get().getActivePage();
                if (!page) return;
                const next = applyMove(page, id, target);
                if (!next) return;
                get().updateCurrentPage({ sections: next });
                get().saveActiveWebsite();
            },

            addPaletteItem: (item, target, prebuilt, at) => {
                const page = get().getActivePage();
                if (!page) return null;
                const result = prebuilt
                    ? addPrebuiltAtDropTarget(page, prebuilt, target)
                    : addItemAtDropTarget(page, item, target, at);
                get().updateCurrentPage({ sections: result.sections });
                get().saveActiveWebsite();
                get().selectNode(result.selectId, result.selectKind);
                if (!prebuilt && result.selectKind === 'element') keepNewElementOffFormControls(result.selectId, newElementPlacement(get));
                return result.selectId;
            },

            copyCanvasNode: (id) => {
                const page = get().getActivePage();
                if (!page) return;
                const selected = selectedIdsOf(get().editor);
                const ids = id && !selected.includes(id) ? [id] : (selected.length ? selected : id ? [id] : []);
                const clipboard = copyNodesToClipboard(page, ids);
                if (clipboard) set({ clipboard });
            },

            pasteCanvasNode: () => {
                const page = get().getActivePage();
                const clipboard = get().clipboard;
                if (!page || !clipboard) return null;
                const result = pasteClipboard(page, clipboard, get().editor.selectedNodeId, get().editor.device);
                if (!result) return null;
                get().updateCurrentPage({ sections: result.sections });
                get().saveActiveWebsite();
                if (result.selectIds?.length) get().selectNodes(result.selectIds);
                else get().selectNode(result.selectId, result.selectKind);
                return result.selectId;
            },

            shiftCanvasLayer: (id, action) => {
                const page = get().getActivePage();
                if (!page || !id) return;
                const next = applyLayerShift(page, id, action, get().editor.device);
                if (!next) return;
                get().updateCurrentPage({ sections: next });
                get().saveActiveWebsite();
            },

            undo: () => {
                const { history, historyIndex, activeWebsiteId } = get();
                if (historyIndex <= 0) return;

                _lastHistoryGroup = null;
                const prevPages = history[historyIndex - 1];
                set((state) => ({
                    historyIndex: historyIndex - 1,
                    websites: state.websites.map(w =>
                        w.id === activeWebsiteId ? { ...w, pages: prevPages } : w
                    )
                }));
                get().saveActiveWebsite();
            },

            redo: () => {
                const { history, historyIndex, activeWebsiteId } = get();
                if (historyIndex >= history.length - 1) return;

                _lastHistoryGroup = null;
                const nextPages = history[historyIndex + 1];
                set((state) => ({
                    historyIndex: historyIndex + 1,
                    websites: state.websites.map(w =>
                        w.id === activeWebsiteId ? { ...w, pages: nextPages } : w
                    )
                }));
                get().saveActiveWebsite();
            }
        }),
        {
            name: 'website-builder-storage',
            storage: createJSONStorage(() => userScopedBuilderStorage),
            partialize: (state) => ({
                websites: state.websites,
                activeWebsiteId: state.activeWebsiteId,
                activePageId: state.activePageId,
                globalAssets: state.globalAssets,
                websiteAssetsByWebsiteId: state.websiteAssetsByWebsiteId,
            }),
        }
    )
);

let boundWorkspaceUserId: string | null | undefined = getStoredUserId();

function resetWorkspaceInMemory() {
    pauseBuilderPersist();
    try {
        useBuilderStore.getState().resetWorkspace();
    } finally {
        resumeBuilderPersist();
    }
}

export function resetBuilderWorkspace() {
    resetWorkspaceInMemory();
    boundWorkspaceUserId = getStoredUserId();
}

export async function bindBuilderWorkspace(userId: string | null) {
    if (boundWorkspaceUserId === userId) return;
    resetWorkspaceInMemory();
    boundWorkspaceUserId = userId;
    if (!userId) return;
    await useBuilderStore.persist.rehydrate();
}

export default useBuilderStore;
