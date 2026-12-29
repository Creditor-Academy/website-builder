import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BuilderProvider } from "@/contexts/BuilderContext";
import useBuilderStore from "@/store/useBuilderStore";
import { useIsCompact } from "@/hooks/use-mobile";
import { EditorToolbar } from "./EditorToolbar";
import { PageManager } from "./PageManager";
import { SiteSettings } from "./SiteSettings";
import { BuilderCanvas } from "@/builder/components/Canvas";
import { CanvasDndProvider } from "@/builder/components/CanvasDnd";
import { CanvasProperties } from "@/builder/components/CanvasProperties";
import { LayersPanel } from "@/builder/components/LayersPanel";
import { ElementsPanel } from "@/builder/components/ElementsPanel";
import { TextFormattingToolbar } from "./TextFormattingToolbar";
import { GuidedTour } from "./GuidedTour";
import { AssetLibraryPanel } from "./AssetLibraryPanel";
import { DesignSystemPanel } from "./DesignSystemPanel";
import { VersionHistoryPanel } from "./VersionHistoryPanel";
import Loading from "@/components/Common/LoadingUI";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Button } from "@/components/ui/button";
import {
  Layers,
  FileText,
  Plus,
  Settings,
  Image as ImageIcon,
  Palette,
  History,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { id: "add", icon: Plus, label: "Elements" },
  { id: "layers", icon: Layers, label: "Layers" },
  { id: "pages", icon: FileText, label: "Pages" },
  { id: "assets", icon: ImageIcon, label: "Assets" },
  { id: "design", icon: Palette, label: "Design" },
  { id: "history", icon: History, label: "History" },
];

function EditorSidebarPanels({ leftNavTab }: { leftNavTab: string }) {
  return (
    <div className="flex-1 flex flex-col min-w-0 bg-white overflow-hidden">
      <div className="h-full min-h-0 overflow-hidden">
        {leftNavTab === "add" && <ElementsPanel />}
        {leftNavTab === "layers" && <LayersPanel />}
        {leftNavTab === "assets" && <AssetLibraryPanel />}
        {leftNavTab === "design" && <DesignSystemPanel />}
        {leftNavTab === "pages" && <PageManager />}
        {leftNavTab === "settings" && <SiteSettings />}
        {leftNavTab === "history" && <VersionHistoryPanel />}
        {leftNavTab === "edit" && <CanvasProperties />}
      </div>
    </div>
  );
}

function NavRailButton({
  id,
  icon: Icon,
  label,
  isActive,
  onClick,
}: {
  id?: string;
  icon: LucideIcon;
  label: string;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2 transition-colors",
        isActive
          ? "bg-white/15 font-semibold text-white"
          : "text-slate-300 hover:bg-white/10 hover:text-white",
      )}
    >
      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
      <span className="max-w-full px-0.5 text-center text-[8px] font-medium leading-[1.15] tracking-wide">
        {label}
      </span>
    </button>
  );
}

function EditorLeftSidebar({
  leftNavTab,
  setLeftNavTab,
  onClose,
}: {
  leftNavTab: string;
  setLeftNavTab: (id: string) => void;
  onClose?: () => void;
}) {
  return (
    <div className="flex h-full w-full overflow-hidden bg-white">
      <nav className="flex w-[4.75rem] shrink-0 flex-col items-center border-r border-white/10 bg-[#0F172A] px-1.5 py-3">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
        )}
        <div className="flex w-full min-h-0 flex-1 flex-col items-center gap-0.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <NavRailButton
              key={item.id}
              id={`tour-nav-${item.id}`}
              icon={item.icon}
              label={item.label}
              isActive={leftNavTab === item.id}
              onClick={() => setLeftNavTab(item.id)}
            />
          ))}
        </div>

        <div className="mt-auto w-full border-t border-white/10 pt-2">
          <NavRailButton
            icon={Settings}
            label="Settings"
            isActive={leftNavTab === "settings"}
            onClick={() => setLeftNavTab("settings")}
          />
        </div>
      </nav>

      <EditorSidebarPanels leftNavTab={leftNavTab} />
    </div>
  );
}

function EditorContent({
  previewOnly = false,
  onUseTemplate,
  isUsingTemplate = false,
}: {
  previewOnly?: boolean;
  onUseTemplate?: () => void;
  isUsingTemplate?: boolean;
}) {
  const store = useBuilderStore();
  const { editor, setTourState, activeWebsiteId, setEditorState } = store;
  const leftNavTab = editor.leftNavTab || "add";
  const setLeftNavTab = (id: string) => setEditorState({ leftNavTab: id, showLeftPanel: true });
  const { id } = useParams();
  const navigate = useNavigate();
  const isCompact = useIsCompact();

  useEffect(() => {
    if (previewOnly) {
      setEditorState({
        previewMode: true,
        showLeftPanel: false,
        showRightPanel: false,
      });
      return;
    }
    setEditorState({ showLeftPanel: !isCompact, showRightPanel: !isCompact });
  }, [isCompact, previewOnly, setEditorState]);

  useEffect(() => {
    if (!previewOnly && isCompact && editor.selectedNodeId && editor.leftNavTab !== "assets") {
      setEditorState({ leftNavTab: "edit", showLeftPanel: true });
    }
  }, [editor.leftNavTab, editor.selectedNodeId, isCompact, previewOnly, setEditorState]);

  useEffect(() => {
    if (previewOnly) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !isCompact) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable='true']")) return;
      setEditorState({ showLeftPanel: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isCompact, previewOnly, setEditorState]);

  const showSidebar = !editor.previewMode && editor.showLeftPanel;
  const showRight = !editor.previewMode && editor.showRightPanel && !isCompact;
  const closeSidebar = () => setEditorState({ showLeftPanel: false });

  if (previewOnly) {
    return (
      <div className="flex h-screen flex-col overflow-hidden bg-white font-sans">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('/dashboard/templates')}
            className="text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            Back to templates
          </button>
          <span className="truncate px-3 text-sm font-semibold text-slate-900">
            {store.templateEditor?.name || 'Template preview'}
          </span>
          <Button type="button" onClick={onUseTemplate} disabled={!onUseTemplate || isUsingTemplate}>
            {isUsingTemplate ? 'Creating site…' : 'Use Template'}
          </Button>
        </header>
        <div className="relative min-h-0 flex-1 overflow-hidden bg-slate-100">
          <CanvasDndProvider>
            <BuilderCanvas />
          </CanvasDndProvider>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-white overflow-hidden font-sans">
      <EditorToolbar
        websiteId={activeWebsiteId || id}
        onTabChange={setLeftNavTab}
        isCompact={isCompact}
      />
      <TextFormattingToolbar />
      <GuidedTour />

      <div className={`relative z-0 flex-1 min-h-0 isolate ${editor.tour.isActive ? "pointer-events-none opacity-90" : ""}`}>
        <CanvasDndProvider>
        <ResizablePanelGroup direction="horizontal" className="h-full relative z-0">
          {!isCompact && showSidebar && (
            <>
              <ResizablePanel
                defaultSize={20}
                minSize={16}
                maxSize={32}
                className="min-w-[16rem] bg-white border-r border-slate-200 flex overflow-hidden"
              >
                <EditorLeftSidebar
                  leftNavTab={leftNavTab}
                  setLeftNavTab={setLeftNavTab}
                />
              </ResizablePanel>
              <ResizableHandle className="w-1 bg-slate-100 hover:bg-[#0F172A]/20 transition-all border-r border-slate-200" />
            </>
          )}
          <ResizablePanel
            defaultSize={editor.previewMode || isCompact ? 100 : showRight ? 56 : 80}
            className="bg-slate-100/30 overflow-hidden flex flex-col relative z-0 isolate min-w-0"
          >
            <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:20px_20px] opacity-40 pointer-events-none"></div>
            <ErrorBoundary
              fallback={
                <div className="flex h-full flex-col items-center justify-center gap-3 bg-white text-slate-600">
                  <p className="text-sm font-semibold text-slate-900">The canvas failed to load</p>
                  <p className="max-w-sm text-center text-xs text-slate-500">Reload the editor or try selecting another page.</p>
                  <button
                    type="button"
                    className="rounded-full bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white"
                    onClick={() => window.location.reload()}
                  >
                    Reload editor
                  </button>
                </div>
              }
            >
              <BuilderCanvas />
            </ErrorBoundary>
            {!editor.previewMode && !editor.tour.isActive && (
              <button
                type="button"
                aria-label="Start product tour"
                title="Start product tour"
                onClick={() => setTourState({ isActive: true, step: 0, isFinished: false })}
                className="absolute bottom-4 right-4 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-[#0F172A] text-sm font-bold text-white shadow-lg transition-colors hover:bg-slate-800"
              >
                ?
              </button>
            )}
          </ResizablePanel>
          {showRight && (
            <>
              <ResizableHandle className="w-1 bg-slate-100 hover:bg-[#0F172A]/20 transition-all border-l border-slate-200" />
              <ResizablePanel
                defaultSize={24}
                minSize={18}
                maxSize={36}
                className="min-w-[18rem] bg-white border-l border-slate-200 overflow-hidden"
              >
                <CanvasProperties />
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>

        {isCompact && showSidebar && (
          <>
            <button
              type="button"
              aria-label="Close sidebar"
              className="absolute inset-0 z-40 bg-slate-900/40"
              onClick={closeSidebar}
            />
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Editor sidebar"
              className="absolute z-50 inset-y-0 left-0 w-[min(22.5rem,calc(100vw-2.5rem))] max-w-full bg-white border-r border-slate-200 shadow-[8px_0_24px_-8px_rgba(15,23,42,0.28)] flex overflow-hidden"
            >
              <EditorLeftSidebar
                leftNavTab={leftNavTab}
                setLeftNavTab={setLeftNavTab}
                onClose={closeSidebar}
              />
            </aside>
          </>
        )}
        </CanvasDndProvider>
      </div>
    </div>
  );
}

export function WebsiteEditor({
  initialPage,
  previewOnly = false,
  onUseTemplate,
  isUsingTemplate = false,
}: {
  initialPage?: any;
  previewOnly?: boolean;
  onUseTemplate?: () => void;
  isUsingTemplate?: boolean;
}) {
  const { id } = useParams();
  const activeWebsiteId = useBuilderStore((state) => state.activeWebsiteId);
  const templateEditorId = useBuilderStore((state) => state.templateEditor?.id);
  const [hydrated, setHydrated] = useState(() => useBuilderStore.persist.hasHydrated());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    document.documentElement.classList.remove("dark");
    document.body.style.backgroundColor = "";
    return () => {
      try {
        const saved = localStorage.getItem("webstudio-theme") || localStorage.getItem("buildora-theme");
        if (saved === "dark") document.documentElement.classList.add("dark");
      } catch {
        // theme restore is best-effort
      }
    };
  }, []);

  useEffect(() => {
    const finish = () => setHydrated(true);
    const unsub = useBuilderStore.persist.onFinishHydration(finish);
    if (useBuilderStore.persist.hasHydrated()) finish();
    return unsub;
  }, []);

  useEffect(() => {
    if (!hydrated || !id) return;
    if (templateEditorId === id) {
      setReady(true);
      return;
    }
    let cancelled = false;
    setReady(false);
    useBuilderStore.getState().selectWebsite(id).finally(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [id, hydrated, templateEditorId]);

  if (!hydrated || !ready || (id && activeWebsiteId !== id)) {
    return <Loading fullScreen label="Loading your project" />;
  }

  return (
    <BuilderProvider initialPage={initialPage}>
      <EditorContent
        previewOnly={previewOnly}
        onUseTemplate={onUseTemplate}
        isUsingTemplate={isUsingTemplate}
      />
    </BuilderProvider>
  );
}

export default WebsiteEditor;
