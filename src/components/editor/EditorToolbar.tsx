import React, { useState } from 'react';
import { useBuilder } from '@/contexts/BuilderContext';
import useBuilderStore from '@/store/useBuilderStore';
import {
  Undo2, Redo2, Eye, Download, Play, Sparkles, Home,
  HelpCircle, Palette, MoreVertical, Monitor, Tablet, Smartphone, Minus, Plus, RefreshCw,
} from 'lucide-react';
import { DEVICE_WIDTHS, ZOOM_PRESETS } from '@/builder/types';
import { statusLabel } from '@/builder/api';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { PublishDialog } from './PublishDialog';
import { DraftPreviewShareButton } from './DraftPreviewShareButton';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import logoMark from '@/assets/logo-mark.png';
import { requestDesignSection, type DesignSection } from './designFocus';

const iconBtnClass =
  'h-8 w-8 shrink-0 rounded-lg text-white/70 hover:bg-white/10 hover:text-white sm:h-9 sm:w-9';

export function EditorToolbar({ websiteId = '', onTabChange = (_tab: string) => { }, isCompact = false }: any) {
  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const { state, undo, redo, canUndo, canRedo, setPreviewMode, setLeftPanelVisible } = useBuilder();
  const { editor, page } = state;
  const store = useBuilderStore();
  const { setTourState, templateEditor, setDevice, setZoom, setEditorState } = store;
  const { toast } = useToast();
  const isTemplateEditor = Boolean(templateEditor);
  const activeWebsite = store.getActiveWebsite?.() || store.websites?.find((w: { id: string }) => w.id === (websiteId || store.activeWebsiteId));
  const projectLabel = isTemplateEditor
    ? templateEditor?.name || 'Template'
    : activeWebsite?.name || 'Project';
  const siteIsPublished =
    String(activeWebsite?.status || '').toLowerCase() === 'published' || Boolean(activeWebsite?.publishedUrl);

  const startTour = () => {
    setTourState({ isActive: true, step: 0, isFinished: false });
  };

  const handleExport = () => {
    if (!page) return;
    const json = JSON.stringify(page, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeSite = (projectLabel || 'site').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'site';
    const rawSlug = !page.slug || page.slug === '/' ? 'home' : String(page.slug).replace(/^\/+/, '').replace(/[^a-z0-9]+/gi, '-');
    const filename = `${safeSite}-${rawSlug || 'page'}.json`;
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({
      title: 'Page JSON exported',
      description: `Downloaded ${filename} for ${page.name || 'this page'}.`,
    });
  };

  const openDesignSection = (section: DesignSection) => {
    // Record the request first: if the Design tab is not open yet, the panel reads it on mount.
    requestDesignSection(section);
    if (onTabChange) {
      onTabChange('design');
      setLeftPanelVisible(true);
    }
  };

  const goDashboard = () => {
    window.location.href = isTemplateEditor ? '/dashboard/templates' : '/dashboard';
  };

  return (
    <div className="sticky top-0 z-50 flex h-12 shrink-0 items-center gap-1 border-b border-white/10 bg-[#0F172A] px-2 text-white sm:h-14 sm:gap-2 sm:px-3 md:px-4">
      <TooltipProvider delayDuration={0}>
        <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2">
          <div id="tour-logo" className="flex min-w-0 items-center gap-2">
            <img
              src={logoMark}
              alt=""
              width={36}
              height={36}
              className="h-8 w-8 shrink-0 rounded-lg object-contain sm:h-9 sm:w-9"
            />
            <div className="hidden min-w-0 flex-col sm:flex">
              <span className="text-[13px] font-bold leading-none tracking-tight text-white">Web Studio</span>
              <div className="mt-1 flex items-center gap-1.5">
                <div
                  className={cn(
                    "h-1.5 w-1.5 rounded-full shadow-sm",
                    editor.previewMode
                      ? "bg-sky-400 shadow-sky-400/50"
                      : "bg-emerald-400 shadow-emerald-400/50"
                  )}
                />
                <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
                  {editor.previewMode ? 'Preview Mode' : isTemplateEditor ? 'Template Mode' : 'Editing Mode'}
                </span>
              </div>
            </div>
          </div>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLeftPanelVisible(!editor.showLeftPanel)}
                className={iconBtnClass}
                title="Toggle Sidebar"
                aria-label="Toggle Sidebar"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 3v18" /></svg>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">
              <div className="text-xs font-medium">Toggle Sidebar</div>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  if (isCompact) {
                    const isEditOpen = editor.showLeftPanel && editor.leftNavTab === 'edit';
                    setEditorState({ leftNavTab: 'edit', showLeftPanel: !isEditOpen });
                    return;
                  }
                  setEditorState({ showRightPanel: !editor.showRightPanel });
                }}
                className={iconBtnClass}
                title="Toggle Properties"
                aria-label="Toggle Properties"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M15 3v18" /></svg>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">
              <div className="text-xs font-medium">Toggle Properties</div>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={goDashboard}
                className={iconBtnClass}
                title="Dashboard"
                aria-label="Dashboard"
              >
                <Home className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">
              <div className="text-xs font-medium">Dashboard</div>
            </TooltipContent>
          </Tooltip>

          <div className="hidden min-w-0 max-w-[14rem] flex-col rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 lg:flex xl:max-w-xs">
            <span className="truncate text-xs font-semibold text-white">{projectLabel}</span>
            <span className="truncate text-xs text-white/70">{page?.name || 'Page'}</span>
          </div>

          <div className="hidden items-center gap-1.5 xl:flex">
            <div className={`h-1.5 w-1.5 rounded-full ${editor.saveStatus === 'error' || editor.saveStatus === 'publish-error' ? 'bg-rose-400' : editor.saveStatus === 'saving' || editor.saveStatus === 'publishing' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
            <span className="text-xs font-medium text-white/70">{statusLabel(editor.saveStatus || 'idle')}</span>
          </div>

          {editor.saveStatus === 'error' && !isTemplateEditor && (
            // WS-004: a failed autosave is visible at every width, with a way to try again.
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void store.saveActiveWebsite?.()}
              className="h-7 shrink-0 gap-1 rounded-lg bg-rose-500/15 px-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 hover:text-white"
              title="Your latest changes did not save. Click to try again."
              aria-label="Changes not saved. Retry save"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Retry save</span>
            </Button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <div className="flex items-center rounded-lg bg-white/10 p-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={undo}
                  disabled={!canUndo}
                  className="h-7 w-7 rounded-md text-white/70 hover:bg-white/10 hover:text-white disabled:text-white/25 sm:h-8 sm:w-8"
                  title="Undo"
                  aria-label="Undo"
                >
                  <Undo2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">Undo</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={redo}
                  disabled={!canRedo}
                  className="h-7 w-7 rounded-md text-white/70 hover:bg-white/10 hover:text-white disabled:text-white/25 sm:h-8 sm:w-8"
                  title="Redo"
                  aria-label="Redo"
                >
                  <Redo2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">Redo</TooltipContent>
            </Tooltip>
          </div>

          <div className="hidden items-center rounded-lg bg-white/10 p-0.5 md:flex">
            {([
              ['desktop', Monitor],
              ['tablet', Tablet],
              ['mobile', Smartphone],
            ] as const).map(([device, Icon]) => (
              <Tooltip key={device}>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDevice(device)}
                    title={device.charAt(0).toUpperCase() + device.slice(1)}
                    aria-label={device.charAt(0).toUpperCase() + device.slice(1)}
                    className={cn(
                      'h-7 w-7 rounded-md text-white/70 hover:bg-white/10 hover:text-white sm:h-8 sm:w-8',
                      editor.device === device && 'bg-white/15 text-white',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white capitalize">{device}</TooltipContent>
              </Tooltip>
            ))}
          </div>

          <div className="hidden items-center rounded-lg bg-white/10 p-0.5 lg:flex">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-white/70 hover:bg-white/10 hover:text-white sm:h-8 sm:w-8"
                  title="Zoom out"
                  aria-label="Zoom out"
                  onClick={() => {
                    const current = editor.zoom || 100;
                    const prev = [...ZOOM_PRESETS].reverse().find((value) => value < current) ?? 25;
                    setZoom(prev);
                  }}
                >
                  <Minus className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">Zoom out</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="min-w-[3rem] text-center text-xs font-semibold text-white/80"
                  title="Reset Zoom to 100%"
                  aria-label="Reset Zoom to 100%"
                  onClick={() => setZoom(100)}
                >
                  {Math.round(editor.zoom || 100)}%
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">Reset zoom to 100%</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-white/70 hover:bg-white/10 hover:text-white sm:h-8 sm:w-8"
                  title="Zoom in"
                  aria-label="Zoom in"
                  onClick={() => {
                    const current = editor.zoom || 100;
                    const next = ZOOM_PRESETS.find((value) => value > current) ?? 200;
                    setZoom(next);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">Zoom in</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-white/70 hover:bg-white/10 hover:text-white sm:h-8 sm:w-8"
                  title="Fit to screen"
                  aria-label="Fit to screen"
                  onClick={() => {
                    const fit = document.querySelector<HTMLButtonElement>('[data-canvas-fit]');
                    if (fit) {
                      fit.click();
                      return;
                    }
                    const canvas = document.getElementById('tour-canvas');
                    const width = canvas?.clientWidth || DEVICE_WIDTHS.desktop;
                    const frame = DEVICE_WIDTHS[editor.device] || DEVICE_WIDTHS.desktop;
                    setZoom(Math.max(25, Math.min(100, Math.floor(((width - 64) / frame) * 100))));
                  }}
                >
                  <span className="text-xs font-bold">Fit</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">Fit to screen</TooltipContent>
            </Tooltip>
          </div>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPreviewMode(!editor.previewMode)}
                title="Preview Mode"
                aria-label="Preview Mode"
                className={cn(
                  iconBtnClass,
                  editor.previewMode && 'bg-white/15 text-white',
                )}
              >
                <Eye className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">Preview Mode</TooltipContent>
          </Tooltip>

          {!isTemplateEditor && websiteId && (
            <DraftPreviewShareButton websiteId={websiteId} className="hidden sm:inline-flex" />
          )}

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleExport}
                title="Export JSON"
                aria-label="Export JSON"
                className={cn(iconBtnClass, 'hidden md:inline-flex')}
              >
                <Download className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">Export JSON</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                id="tour-palette"
                onClick={() => openDesignSection('palettes')}
                title="Switch Palette"
                aria-label="Switch Palette"
                className={cn(iconBtnClass, 'hidden md:inline-flex')}
              >
                <Palette className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">Switch Palette: colour palettes and brand colours</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                id="tour-global-fx"
                onClick={() => openDesignSection('fx')}
                title="Global FX & Surfaces"
                aria-label="Global FX"
                className={cn(iconBtnClass, 'hidden lg:inline-flex')}
              >
                <Sparkles className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">Global FX: corners, shadows, glass and animation</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={startTour}
                title="Start Tour"
                aria-label="Start Tour"
                className={cn(iconBtnClass, 'hidden lg:inline-flex')}
              >
                <HelpCircle className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">Start Tour</TooltipContent>
          </Tooltip>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                title="More actions"
                aria-label="More actions"
                className={cn(iconBtnClass, 'lg:hidden')}
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-xl border-white/10 bg-[#0F172A] p-1.5 text-white">
              <DropdownMenuItem className="cursor-pointer gap-2 rounded-lg focus:bg-white/10 focus:text-white sm:hidden" onClick={goDashboard}>
                <Home className="h-4 w-4" /> Dashboard
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer gap-2 rounded-lg focus:bg-white/10 focus:text-white md:hidden" onClick={() => setDevice('desktop')}>
                <Monitor className="h-4 w-4" /> Desktop View
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer gap-2 rounded-lg focus:bg-white/10 focus:text-white md:hidden" onClick={() => setDevice('tablet')}>
                <Tablet className="h-4 w-4" /> Tablet View
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer gap-2 rounded-lg focus:bg-white/10 focus:text-white md:hidden" onClick={() => setDevice('mobile')}>
                <Smartphone className="h-4 w-4" /> Mobile View
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer gap-2 rounded-lg focus:bg-white/10 focus:text-white md:hidden" onClick={handleExport}>
                <Download className="h-4 w-4" /> Export JSON
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer gap-2 rounded-lg focus:bg-white/10 focus:text-white md:hidden" onClick={() => openDesignSection('palettes')}>
                <Palette className="h-4 w-4" /> Color Palettes
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer gap-2 rounded-lg focus:bg-white/10 focus:text-white" onClick={() => openDesignSection('fx')}>
                <Sparkles className="h-4 w-4" /> Global FX
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer gap-2 rounded-lg focus:bg-white/10 focus:text-white" onClick={startTour}>
                <HelpCircle className="h-4 w-4" /> Start Tour
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {!isTemplateEditor && (
            <Button
              id="tour-publish"
              onClick={() => setShowPublishDialog(true)}
              className="ml-0.5 h-8 shrink-0 gap-1.5 rounded-full bg-white px-2.5 text-xs font-semibold text-[#0F172A] shadow-none hover:bg-slate-100 hover:text-[#0F172A] sm:ml-1 sm:h-9 sm:px-4"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span className="hidden sm:inline">{siteIsPublished ? 'Update Site' : 'Publish Site'}</span>
            </Button>
          )}
        </div>
      </TooltipProvider>

      <PublishDialog
        open={showPublishDialog}
        onOpenChange={setShowPublishDialog}
        websiteId={websiteId}
      />
    </div>
  );
}
