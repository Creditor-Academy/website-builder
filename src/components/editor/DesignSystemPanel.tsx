import React, { useEffect, useRef, useState } from 'react';
import useBuilderStore from '@/store/useBuilderStore';
import { Palette, Check, Sparkles, Type, ChevronLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DESIGN_FONTS,
  DESIGN_PALETTES,
  FX_PRESETS,
  TYPOGRAPHY_PAIRINGS,
  derivePaletteFromGlobalStyles,
} from '@/builder/designSystem';
import {
  DESIGN_FOCUS_EVENT,
  clearPendingDesignSection,
  peekPendingDesignSection,
  type DesignSection,
} from './designFocus';

const DEFAULTS = {
  primaryColor: '#2563eb',
  secondaryColor: '#7c3aed',
  accentColor: '#06b6d4',
  backgroundColor: '#ffffff',
  textColor: '#0f172a',
  headingFont: 'Inter',
  bodyFont: 'Inter',
  borderRadius: '12px',
  glassmorphism: false,
  animations: true,
  shadows: 'subtle',
};

export function DesignSystemPanel() {
  const page = useBuilderStore((state) => state.getActivePage());
  const applyPaletteToAllPages = useBuilderStore((state) => state.applyPaletteToAllPages);
  const applyTypographyToAllPages = useBuilderStore((state) => state.applyTypographyToAllPages);
  const applyFXToAllPages = useBuilderStore((state) => state.applyFXToAllPages);
  const applyGlobalDesignToAllPages = useBuilderStore((state) => state.applyGlobalDesignToAllPages);
  const { toast } = useToast();
  const [appliedConfirmation, setAppliedConfirmation] = useState(false);
  // WS-023: Switch Palette and Global FX each open their own part of this panel.
  const [view, setView] = useState<'all' | DesignSection>(() => peekPendingDesignSection() ?? 'all');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    clearPendingDesignSection();
    const onFocusSection = (event: Event) => {
      const target = (event as CustomEvent<DesignSection>).detail;
      clearPendingDesignSection();
      setView(target === 'fx' ? 'fx' : 'palettes');
    };
    window.addEventListener(DESIGN_FOCUS_EVENT, onFocusSection);
    return () => window.removeEventListener(DESIGN_FOCUS_EVENT, onFocusSection);
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [view]);

  const showPalettes = view !== 'fx';
  const showTypography = view === 'all';
  const showFx = view !== 'palettes';
  const panelTitle = view === 'palettes' ? 'Switch Palette' : view === 'fx' ? 'Global FX & Surfaces' : 'Design System';

  const globalStyles = { ...DEFAULTS, ...(page?.globalStyles || {}) };

  const handleCustomColorChange = (key: string, value: string) => {
    const next = { ...globalStyles, [key]: value, selectedPalette: 'Custom' };
    const derived = derivePaletteFromGlobalStyles(next);
    applyPaletteToAllPages(derived);
  };

  const handleFXChange = (updates: Partial<{ radius: string; shadow: string; glass: boolean; animation: boolean }>) => {
    applyFXToAllPages({
      radius: updates.radius ?? String(globalStyles.borderRadius || '12px'),
      shadow: updates.shadow ?? String(globalStyles.shadows || 'subtle'),
      glass: updates.glass ?? Boolean(globalStyles.glassmorphism),
      animation: updates.animation ?? Boolean(globalStyles.animations),
    });
  };

  return (
    <div className="h-full w-full min-w-0 flex flex-col overflow-hidden bg-white">
      <div className="h-12 px-4 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0 min-w-0">
        <h2 className="text-sm font-semibold text-slate-900 truncate" data-testid="design-panel-title">{panelTitle}</h2>
        {globalStyles.selectedPalette && (
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            {String(globalStyles.selectedPalette)}
          </span>
        )}
      </div>

      {view !== 'all' && (
        <div className="px-3 pt-2 shrink-0">
          <button
            type="button"
            onClick={() => setView('all')}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All design settings
          </button>
        </div>
      )}

      <div ref={scrollRef} className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
        <div className="w-full min-w-0 p-3 space-y-6">
          {showPalettes && (<>
          {/* Color Palettes */}
          <div id="design-section-palettes">
            <h3 className="px-2 pb-1.5 text-xs font-semibold text-slate-800 uppercase tracking-wider">
              <span className="border-b-2 border-[#0F172A] pb-0.5">Color Palettes</span>
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {DESIGN_PALETTES.map((palette) => {
                const isSelected = globalStyles.selectedPalette === palette.name;
                return (
                  <button
                    key={palette.name}
                    type="button"
                    data-testid={`palette-${palette.name.toLowerCase().replace(/\s+/g, '-')}`}
                    onClick={() => applyPaletteToAllPages(palette)}
                    className={`relative flex flex-col gap-1.5 p-2.5 rounded-lg border bg-white text-left transition-shadow ${
                      isSelected
                        ? 'border-[#0F172A] shadow-[0_6px_14px_-4px_rgba(15,23,42,0.22)]'
                        : 'border-slate-100 shadow-[0_6px_14px_-4px_rgba(15,23,42,0.12)] hover:shadow-[0_8px_18px_-4px_rgba(15,23,42,0.22)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-md bg-[#0F172A] text-white flex items-center justify-center shrink-0">
                        <Palette className="w-3 h-3" strokeWidth={1.75} />
                      </div>
                      <p className="text-xs font-medium text-slate-800 leading-tight break-words">{palette.name}</p>
                    </div>
                    <div className="flex h-1.5 rounded overflow-hidden w-full border border-slate-100">
                      <div className="flex-1" style={{ background: palette.primary }} />
                      <div className="flex-1" style={{ background: palette.secondary }} />
                      <div className="flex-1" style={{ background: palette.accent }} />
                      <div className="flex-1" style={{ background: palette.background }} />
                    </div>
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-4 h-4 bg-[#0F172A] text-white rounded-md flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Brand Colors */}
          <div>
            <h3 className="px-2 pb-1.5 text-xs font-semibold text-slate-800 uppercase tracking-wider">
              <span className="border-b-2 border-[#0F172A] pb-0.5">Brand Colors</span>
            </h3>
            <div className="space-y-2.5 p-3 rounded-lg border border-slate-100 bg-white shadow-[0_6px_14px_-4px_rgba(15,23,42,0.12)]">
              {[
                { key: 'primaryColor', label: 'Primary / CTA', fallback: '#2563eb' },
                { key: 'backgroundColor', label: 'Canvas Background', fallback: '#ffffff' },
                { key: 'textColor', label: 'Heading & Text', fallback: '#0f172a' },
                { key: 'accentColor', label: 'Accent', fallback: '#06b6d4' },
              ].map((token) => {
                const value = String((globalStyles as Record<string, unknown>)[token.key] || token.fallback);
                return (
                    <div key={token.key} className="flex items-center justify-between gap-1.5 min-w-0">
                    <Label className="text-xs font-medium text-slate-700 leading-tight break-words min-w-0">{token.label}</Label>
                    <div className="flex items-center gap-1 shrink-0">
                      <Input
                        type="color"
                        aria-label={token.label}
                        value={value}
                        onChange={(e) => handleCustomColorChange(token.key, e.target.value)}
                        className="h-7 w-7 p-0.5 cursor-pointer rounded border border-slate-200 shrink-0"
                      />
                      <Input
                        value={value}
                        onChange={(e) => handleCustomColorChange(token.key, e.target.value)}
                        className="h-7 w-[4.25rem] px-1.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          </>)}

          {showTypography && (
          /* Typography System */
          <div>
            <h3 className="px-2 pb-1.5 text-xs font-semibold text-slate-800 uppercase tracking-wider">
              <span className="border-b-2 border-[#0F172A] pb-0.5">Typography</span>
            </h3>
            <div className="space-y-3 p-3 rounded-lg border border-slate-100 bg-white shadow-[0_6px_14px_-4px_rgba(15,23,42,0.12)]">
              <div className="grid grid-cols-2 gap-1.5">
                {TYPOGRAPHY_PAIRINGS.map((pair) => {
                  const active =
                    globalStyles.headingFont === pair.headingFont && globalStyles.bodyFont === pair.bodyFont;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      data-testid={`font-pair-${pair.id}`}
                      onClick={() =>
                        applyTypographyToAllPages({
                          headingFont: pair.headingFont,
                          bodyFont: pair.bodyFont,
                          fontPairId: pair.id,
                        })
                      }
                      className={`p-2 rounded-md border text-left transition-colors ${
                        active
                          ? 'border-[#0F172A] bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold" style={{ fontFamily: pair.headingFont }}>
                          Aa
                        </span>
                        <Type className="h-3 w-3 opacity-60" />
                      </div>
                      <p className="mt-1 text-xs font-medium leading-tight break-words">{pair.name}</p>
                      <p className={`truncate text-xs ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                        {pair.headingFont} / {pair.bodyFont}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-700">Heading Font</Label>
                  <Select
                    value={String(globalStyles.headingFont || 'Inter')}
                    onValueChange={(value) => applyTypographyToAllPages({ headingFont: value })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DESIGN_FONTS.map((font) => (
                        <SelectItem key={font} value={font}>
                          {font}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-700">Body Font</Label>
                  <Select
                    value={String(globalStyles.bodyFont || 'Inter')}
                    onValueChange={(value) => applyTypographyToAllPages({ bodyFont: value })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DESIGN_FONTS.map((font) => (
                        <SelectItem key={font} value={font}>
                          {font}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          )}

          {showFx && (<>
          {/* Global FX Controls */}
          <div id="design-section-fx">
            <h3 className="px-2 pb-1.5 text-xs font-semibold text-slate-800 uppercase tracking-wider">
              <span className="border-b-2 border-[#0F172A] pb-0.5">Surface &amp; FX Controls</span>
            </h3>
            <div className="space-y-4 p-3 rounded-lg border border-slate-100 bg-white shadow-[0_6px_14px_-4px_rgba(15,23,42,0.12)]">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label className="text-xs font-medium text-slate-800">Border Radius</Label>
                  <span className="text-xs font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                    {globalStyles.borderRadius || '12px'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {['0px', '8px', '16px', '9999px'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleFXChange({ radius: r })}
                      className={`h-9 rounded-md border text-xs font-medium ${
                        globalStyles.borderRadius === r
                          ? 'bg-[#0F172A] border-[#0F172A] text-white'
                          : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                      }`}
                    >
                      {r === '0px' ? 'Sharp' : r === '9999px' ? 'Pill' : r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium text-slate-800">Shadow Depth</Label>
                <div className="grid grid-cols-3 gap-1.5">
                  {['none', 'subtle', 'pronounced'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleFXChange({ shadow: s })}
                      className={`h-9 rounded-md border capitalize text-xs font-medium ${
                        globalStyles.shadows === s
                          ? 'bg-[#0F172A] border-[#0F172A] text-white'
                          : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-medium text-slate-800">Glassmorphism</p>
                    <p className="text-xs text-slate-500">Frosted glass cards &amp; forms</p>
                  </div>
                  <Switch
                    checked={Boolean(globalStyles.glassmorphism)}
                    onCheckedChange={(val) => handleFXChange({ glass: val })}
                    className="data-[state=checked]:bg-[#0F172A]"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-medium text-slate-800">Smooth Animations</p>
                    <p className="text-xs text-slate-500">Enable micro-interactions</p>
                  </div>
                  <Switch
                    checked={globalStyles.animations !== false}
                    onCheckedChange={(val) => handleFXChange({ animation: val })}
                    className="data-[state=checked]:bg-[#0F172A]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* FX Presets */}
          <div>
            <h3 className="px-2 pb-1.5 text-xs font-semibold text-slate-800 uppercase tracking-wider">
              <span className="border-b-2 border-[#0F172A] pb-0.5">FX Presets</span>
            </h3>
            <div className="space-y-1.5">
              {FX_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyFXToAllPages(preset)}
                  className="w-full p-2.5 bg-white border border-slate-100 rounded-lg text-left flex items-center justify-between group shadow-[0_6px_14px_-4px_rgba(15,23,42,0.12)] hover:shadow-[0_8px_18px_-4px_rgba(15,23,42,0.22)] transition-shadow"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-md bg-[#0F172A] text-white flex items-center justify-center shrink-0">
                      <Sparkles className="w-3 h-3" strokeWidth={1.75} />
                    </div>
                    <span className="text-xs font-medium text-slate-800 truncate">{preset.name}</span>
                  </div>
                  <span className="text-xs font-medium text-slate-500 opacity-0 group-hover:opacity-100">Apply</span>
                </button>
              ))}
            </div>
          </div>
          </>)}
        </div>
      </div>

      <div className="px-3 py-3 border-t border-slate-100 shrink-0">
        <Button
          type="button"
          onClick={() => {
            applyGlobalDesignToAllPages(globalStyles);
            setAppliedConfirmation(true);
            window.setTimeout(() => setAppliedConfirmation(false), 1800);
            toast({
              title: 'Global styles applied',
              description: 'Colors, typography, and surface FX have been synced across all pages.',
            });
          }}
          className="w-full h-10 rounded-lg font-medium bg-[#0F172A] text-white hover:bg-[#1e293b] gap-1.5"
        >
          {appliedConfirmation ? (
            <>
              <Check className="w-4 h-4 text-emerald-400" />
              Global Styles Applied
            </>
          ) : (
            'Apply Global Styles'
          )}
        </Button>
      </div>
    </div>
  );
}
