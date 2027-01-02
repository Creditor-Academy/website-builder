import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlignCenter, AlignLeft, AlignRight, ArrowLeftRight, Columns, Copy, Download, Lock, Plus, Settings2, Trash2, Unlock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { NavbarSettings } from '@/components/editor/NavbarSettings';
import { FooterSettings } from '@/components/editor/FooterSettings';
import { PropertiesPanel } from '@/components/editor/PropertiesPanel';
import useBuilderStore from '@/store/useBuilderStore';
import { findNode, getFreePosition, isFreePositioned } from '@/builder/tree';
import { normalizePageSections } from '@/builder/adapter';
import { resolveStyles } from '@/builder/styles';
import { estimatedElementHeight, isLayoutSurface } from '@/builder/freeMove';
import { snapNonOverlappingBox } from '@/builder/canvas/guides';
import { DEVICE_WIDTHS, type CanvasContainer, type CanvasElement, type CanvasSection, type CanvasStyles, type DeviceId, type FormField } from '@/builder/types';
import { changeFormFieldType, formFieldTypeOptions } from '@/builder/formFields';
import { isIconUrl, downloadPdfFromUrl } from '@/builder/components/CanvasPrimitives';
import { ALT_TEXT_PROMPT, altTextStatus, cleanAltText } from '@/builder/altText';
import { ENTRANCES, HOVERS, LOOPS, SHOWS, pickMotion } from '@/builder/canvasMotion';

const EMPTY_PAGES: { id: string; name?: string; slug?: string }[] = [];

function styleOffset(value: string | undefined): number {
  const parsed = parseFloat(String(value || '0'));
  return Number.isFinite(parsed) ? parsed : 0;
}

function freeAxis(position: unknown, key: 'x' | 'y', fallback: string | undefined): number {
  const stored = (position as { x?: number; y?: number } | undefined)?.[key];
  return Math.round(stored ?? styleOffset(fallback));
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-[#0F172A]">{label}</Label>
      {children}
    </div>
  );
}

function MotionSelect({ label, options, value, onChange }: { label: string; options: Array<[string, string]>; value: unknown; onChange: (value: string) => void }) {
  return (
    <Field label={label}>
      <Select value={pickMotion(value, options) || 'none'} onValueChange={(next) => onChange(next === 'none' ? '' : next)}>
        <SelectTrigger className="h-8 text-xs" aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="none">None</SelectItem>
          {options.map(([key, text]) => (
            <SelectItem key={key} value={key}>{text}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

function SectionShowFields({ section, onChange }: { section: CanvasSection; onChange: (patch: Record<string, unknown>) => void }) {
  const show = pickMotion(section.properties?.show, SHOWS);
  const anchor = String(section.name || section.type).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  return (
    <>
      <MotionSelect label="Show as" options={SHOWS} value={show} onChange={(next) => onChange({ show: next || undefined })} />
      {show === 'tab' && (
        <>
          <Field label="Tab group">
            <Input className="h-8 text-xs" placeholder="menu" value={String(section.properties?.showGroup || '')} onChange={(event) => onChange({ showGroup: event.target.value })} />
          </Field>
          <Field label="Change by itself every (ms, 0 is never)">
            <Input className="h-8 text-xs" type="number" min={0} step={500} value={Number(section.properties?.showEvery) || 0} onChange={(event) => onChange({ showEvery: Number(event.target.value) || undefined })} />
          </Field>
        </>
      )}
      {show && <p className="text-xs text-slate-500">Open it with a button that links to #{anchor}.</p>}
    </>
  );
}

function Group({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="min-w-0 px-1 pt-1 last:pb-1">
      <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg border border-[#0F172A] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#0F172A] hover:bg-[#0F172A]/5">
        {title}
        <span className="text-[#0F172A]">{open ? '–' : '+'}</span>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-3 px-3 pb-4">{children}</CollapsibleContent>
    </Collapsible>
  );
}

function parseHttpsUrl(raw: string): { normalized: string | null; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) return { normalized: '', error: null };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return { normalized: null, error: 'URL must start with https://' };
    return { normalized: parsed.toString(), error: null };
  } catch {
    return { normalized: null, error: 'Enter a valid https:// URL' };
  }
}

function HttpsSeoUrlField({
  label,
  value,
  placeholder,
  onCommit,
}: {
  label: string;
  value: string;
  placeholder: string;
  onCommit: (next: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    if (parseHttpsUrl(draft).normalized !== value) {
      setDraft(value);
    }
  }, [value]);
  const { error } = parseHttpsUrl(draft);

  return (
    <Field label={label}>
      <Input
        value={draft}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          const { normalized } = parseHttpsUrl(next);
          if (normalized !== null) {
            onCommit(normalized);
          }
        }}
      />
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </Field>
  );
}

function normalizeDimensionInput(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d+(\.\d+)?$/.test(trimmed) && trimmed !== '0') {
    return `${trimmed}px`;
  }
  return trimmed;
}

function storedStyleValue(styleKey: keyof CanvasStyles, fallback: string): string {
  const state = useBuilderStore.getState();
  const page = state.getActivePage();
  if (!page || !state.editor.selectedNodeId) return fallback;
  const found = findNode(normalizePageSections(page.sections, page.id), state.editor.selectedNodeId);
  if (!found) return fallback;
  const device = state.editor.device as DeviceId;
  if (device !== 'desktop') {
    const override = found.node.responsiveStyles?.[device]?.[styleKey];
    if (override !== undefined && override !== null) return String(override);
  }
  return String(found.node.styles?.[styleKey] ?? fallback);
}

function StyleInput({
  styles,
  styleKey,
  onChange,
  placeholder,
  dimension,
}: {
  styles: CanvasStyles;
  styleKey: keyof CanvasStyles;
  onChange: (patch: Partial<CanvasStyles>) => void;
  placeholder?: string;
  dimension?: boolean;
}) {
  const propValue = String(styles[styleKey] ?? '');
  const [draft, setDraft] = useState(propValue);
  const [focused, setFocused] = useState(false);
  const valueOnFocusRef = useRef(propValue);

  useEffect(() => {
    if (!focused) {
      setDraft(propValue);
    }
  }, [propValue, focused]);

  const commit = (raw: string) => {
    const next = dimension ? normalizeDimensionInput(raw) : raw;
    if (next !== draft) setDraft(next);
    const baseline = dimension ? normalizeDimensionInput(valueOnFocusRef.current) : valueOnFocusRef.current;
    const storedRaw = storedStyleValue(styleKey, propValue);
    const stored = dimension ? normalizeDimensionInput(storedRaw) : storedRaw;
    if (next === baseline && next === stored) return;
    valueOnFocusRef.current = next;
    onChange({ [styleKey]: next });
  };

  return (
    <Input
      value={focused ? draft : propValue}
      placeholder={placeholder}
      className="h-8 text-xs"
      onFocus={() => {
        setFocused(true);
        setDraft(propValue);
        valueOnFocusRef.current = propValue;
      }}
      onChange={(event) => {
        const val = event.target.value;
        setDraft(val);
        if (!dimension || val === '' || /^(auto|inherit|initial|unset)$/i.test(val.trim()) || /^\d+(\.\d+)?(px|%|rem|em|vh|vw)$/i.test(val.trim())) {
          onChange({ [styleKey]: val });
        }
      }}
      onBlur={() => {
        setFocused(false);
        commit(draft);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          commit(draft);
          (event.currentTarget as HTMLInputElement).blur();
        }
      }}
    />
  );
}

function PositionGroup({
  node,
  location,
  device,
  styles,
}: {
  node: CanvasSection | CanvasContainer | CanvasElement;
  location: { kind: string; container?: CanvasContainer | null };
  device: DeviceId;
  styles: CanvasStyles;
}) {
  const currentX = freeAxis(node.properties?.freePosition, 'x', styles.left);
  const currentY = freeAxis(node.properties?.freePosition, 'y', styles.top);
  const [draftX, setDraftX] = useState(String(currentX));
  const [draftY, setDraftY] = useState(String(currentY));
  const [overlapAdjusted, setOverlapAdjusted] = useState(false);

  useEffect(() => {
    setDraftX(String(currentX));
    setDraftY(String(currentY));
  }, [node.id, currentX, currentY]);

  const commitPosition = (nextXText: string, nextYText: string) => {
    const parsedX = Number(nextXText);
    const parsedY = Number(nextYText);
    const rawX = Number.isFinite(parsedX) ? Math.max(0, Math.round(parsedX)) : currentX;
    const rawY = Number.isFinite(parsedY) ? Math.max(0, Math.round(parsedY)) : currentY;

    let finalX = rawX;
    let finalY = rawY;
    let adjusted = false;

    if (location.kind === 'element' && location.container) {
      const container = location.container;
      const isSurface = isLayoutSurface(container) || String(container.styles?.width || '') === '100%';
      const parsedCW = parseFloat(String(container.styles?.width || ''));
      const boundsWidth = isSurface || !Number.isFinite(parsedCW) || parsedCW <= 0
        ? (DEVICE_WIDTHS[device] || 1200)
        : parsedCW;

      const pos = getFreePosition(node);
      const movingW = pos.width || styleOffset(styles.width) || 320;
      const movingH = Math.max(
        pos.height || 0,
        styleOffset(styles.height),
        styleOffset(styles.minHeight),
        estimatedElementHeight(node as CanvasElement)
      );

      const siblings = (container.children || [])
        .filter((sibling) => sibling.id !== node.id && isFreePositioned(sibling))
        .map((sibling) => {
          const sp = getFreePosition(sibling);
          return {
            id: sibling.id,
            x: sp.x,
            y: sp.y,
            width: sp.width || styleOffset(sibling.styles?.width) || 320,
            height: Math.max(
              sp.height || 0,
              styleOffset(sibling.styles?.height),
              styleOffset(sibling.styles?.minHeight),
              estimatedElementHeight(sibling)
            ),
          };
        });

      const snapped = snapNonOverlappingBox(
        { id: node.id, x: rawX, y: rawY, width: movingW, height: movingH },
        siblings,
        { id: container.id, x: 0, y: 0, width: boundsWidth, height: 10000 },
        { gap: 12, grid: 1 }
      );
      finalX = Math.round(snapped.x);
      finalY = Math.round(snapped.y);
      adjusted = finalX !== rawX || finalY !== rawY;
    }

    setOverlapAdjusted(adjusted);
    setDraftX(String(finalX));
    setDraftY(String(finalY));
    useBuilderStore.getState().updateFreePosition(node.id, { x: finalX, y: finalY });
  };

  return (
    <Group title="Position">
      <div className="grid grid-cols-2 gap-2">
        <Field label="X">
          <Input
            type="number"
            aria-label="Position X"
            value={draftX}
            disabled={node.locked}
            onChange={(event) => {
              setDraftX(event.target.value);
              setOverlapAdjusted(false);
            }}
            onBlur={() => commitPosition(draftX, draftY)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                commitPosition(draftX, draftY);
              }
            }}
          />
        </Field>
        <Field label="Y">
          <Input
            type="number"
            aria-label="Position Y"
            value={draftY}
            disabled={node.locked}
            onChange={(event) => {
              setDraftY(event.target.value);
              setOverlapAdjusted(false);
            }}
            onBlur={() => commitPosition(draftX, draftY)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                commitPosition(draftX, draftY);
              }
            }}
          />
        </Field>
      </div>
      {overlapAdjusted && (
        <p className="mt-1.5 text-xs text-amber-700" role="status">
          Adjusted position to avoid overlapping another element.
        </p>
      )}
    </Group>
  );
}

export function CanvasProperties() {
  const page = useBuilderStore((state) => state.getActivePage());
  const editor = useBuilderStore((state) => state.editor);
  const updateCanvasNode = useBuilderStore((state) => state.updateCanvasNode);
  const updateCanvasStyles = useBuilderStore((state) => state.updateCanvasStyles);
  const deleteCanvasNode = useBuilderStore((state) => state.deleteCanvasNode);
  const duplicateCanvasNode = useBuilderStore((state) => state.duplicateCanvasNode);
  const addCanvasContainer = useBuilderStore((state) => state.addCanvasContainer);
  const addCanvasElement = useBuilderStore((state) => state.addCanvasElement);
  const updateNavbar = useBuilderStore((state) => state.updateNavbar);
  const updateFooter = useBuilderStore((state) => state.updateFooter);
  const pages = useBuilderStore((state) => state.websites.find((website) => website.id === state.activeWebsiteId)?.pages);
  const updatePageSEO = useBuilderStore((state) => state.updatePageSEO);

  const location = useMemo(() => {
    if (!page || !editor.selectedNodeId) return null;
    if (editor.selectedKind === 'navbar' || editor.selectedKind === 'footer') return null;
    return findNode(normalizePageSections(page.sections, page.id), editor.selectedNodeId);
  }, [page, editor.selectedNodeId, editor.selectedKind]);

  if (!page) return null;

  if ((editor.selectedNodeIds?.length || 0) > 1) {
    return (
      <div className="h-full overflow-y-auto bg-white text-[#0F172A]">
        <div className="border-b border-[#0F172A] px-4 py-3 text-sm font-semibold text-[#0F172A]">
          {editor.selectedNodeIds.length} objects selected
        </div>
        <div className="space-y-3 px-4 py-4">
          <p className="text-xs leading-relaxed text-slate-500">
            Drag to move them together, or use Duplicate and Delete on the canvas toolbar.
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => useBuilderStore.getState().duplicateCanvasNodes(editor.selectedNodeIds)}>
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              Duplicate
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-rose-600 hover:text-rose-700"
              onClick={() => useBuilderStore.getState().deleteCanvasNodes(editor.selectedNodeIds)}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (editor.selectedKind === 'navbar') {
    return (
      <div className="h-full overflow-y-auto bg-white text-[#0F172A]">
        <div className="border-b border-[#0F172A] px-4 py-3 text-sm font-semibold text-[#0F172A]">Header / Logo</div>
        <NavbarSettings navbar={page.navbar} pages={pages ?? EMPTY_PAGES} onUpdate={updateNavbar} isExpanded selectedItemId={editor.selectedNodeId} />
      </div>
    );
  }

  if (editor.selectedKind === 'footer') {
    if (!page.footer) return null;
    return (
      <div className="h-full overflow-y-auto bg-white text-[#0F172A]">
        <div className="flex items-center justify-between border-b border-[#0F172A] px-4 py-3">
          <div className="text-sm font-semibold text-[#0F172A]">Footer</div>
          <button
            type="button"
            title="Remove footer"
            aria-label="Remove footer"
            className="rounded-md p-1.5 text-[#0F172A]/70 hover:bg-rose-50 hover:text-rose-600"
            onClick={() => deleteCanvasNode('footer')}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
        <FooterSettings footer={page.footer} pages={pages ?? EMPTY_PAGES} onUpdate={updateFooter} isExpanded />
      </div>
    );
  }

  if (!location) {
    const meta = page.meta || { title: '', description: '' };
    const titleLength = (meta.title || '').length;
    const descriptionLength = (meta.description || '').length;
    const slugPath = page.slug === '/' || !page.slug ? '/' : page.slug.startsWith('/') ? page.slug : `/${page.slug}`;

    return (
      <div className="h-full overflow-y-auto bg-white text-[#0F172A]">
        <div className="flex items-center gap-2 border-b border-[#0F172A] px-4 py-3">
          <Settings2 className="h-4 w-4 text-[#0F172A]" />
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">Page & SEO</p>
            <p className="text-xs text-[#0F172A]/60">{page.name}</p>
          </div>
        </div>
        <div className="space-y-4 p-4">
          <Group title="Search Appearance">
            <Field label={`Page title (${titleLength}/60)`}>
              <Input
                value={meta.title || ''}
                placeholder={page.name}
                onChange={(event) => updatePageSEO(page.id, { title: event.target.value })}
              />
            </Field>
            <Field label={`Meta description (${descriptionLength}/160)`}>
              <Textarea
                value={meta.description || ''}
                placeholder="Concise summary for search engines and social shares"
                aria-invalid={descriptionLength > 160}
                onChange={(event) => {
                  const next = event.target.value;
                  // WS-013: typing stops at 160. A longer saved description (e.g. from a template)
                  // can still be shortened by deleting, instead of being cut on the first key press.
                  if (next.length > 160 && next.length >= descriptionLength) {
                    if (descriptionLength < 160) updatePageSEO(page.id, { description: next.slice(0, 160) });
                    return;
                  }
                  updatePageSEO(page.id, { description: next });
                }}
              />
              {descriptionLength > 160 ? (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <p className="text-xs text-rose-600" role="alert">
                    {descriptionLength - 160} characters over the 160 limit. Search results cut it off.
                  </p>
                  <button
                    type="button"
                    className="text-xs font-semibold text-[#0F172A] underline underline-offset-2"
                    onClick={() => updatePageSEO(page.id, { description: (meta.description || '').slice(0, 160).trimEnd() })}
                  >
                    Trim to 160
                  </button>
                </div>
              ) : descriptionLength >= 150 ? (
                <p className="mt-1 text-xs text-amber-700">
                  Approaching the 160-character search snippet limit ({160 - descriptionLength} remaining).
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-600">Max 160 characters recommended for search snippets.</p>
              )}
            </Field>
          </Group>

          <Group title="Social & Indexing">
            <HttpsSeoUrlField
              label="Open Graph image URL"
              value={meta.ogImage || ''}
              placeholder="https://example.com/og-image.jpg"
              onCommit={(next) => updatePageSEO(page.id, { ogImage: next })}
            />
            {meta.ogImage && !parseHttpsUrl(meta.ogImage).error ? (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                <img
                  src={meta.ogImage}
                  alt="OG preview"
                  className="h-24 w-full object-cover"
                  onError={(event) => {
                    (event.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            ) : null}
            <HttpsSeoUrlField
              label="Canonical URL"
              value={meta.canonicalUrl || ''}
              placeholder={`https://yourdomain.com${slugPath}`}
              onCommit={(next) => updatePageSEO(page.id, { canonicalUrl: next })}
            />
            <Field label="Robots directive">
              <Select
                value={meta.robots || 'index, follow'}
                onValueChange={(value) =>
                  updatePageSEO(page.id, {
                    robots: value as 'index, follow' | 'noindex, nofollow' | 'index, nofollow' | 'noindex, follow',
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="index, follow">index, follow (Allow search & links)</SelectItem>
                  <SelectItem value="noindex, follow">noindex, follow (Hide page)</SelectItem>
                  <SelectItem value="index, nofollow">index, nofollow</SelectItem>
                  <SelectItem value="noindex, nofollow">noindex, nofollow (Hide all)</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                <p className="text-xs font-medium text-[#0F172A]">Include in sitemap.xml</p>
                <p className="text-xs text-[#0F172A]/60">Expose {slugPath} in generated sitemap</p>
              </div>
              <Switch
                checked={meta.includeInSitemap !== false}
                onCheckedChange={(checked) => updatePageSEO(page.id, { includeInSitemap: checked })}
              />
            </div>
          </Group>
        </div>
      </div>
    );
  }

  const node = location.node;
  const device = editor.device as DeviceId;
  const styles = resolveStyles(node.styles, node.responsiveStyles, device);
  const isPrebuilt = location.kind === 'section' && location.section?.kind === 'prebuilt';
  const element = location.kind === 'element' ? (node as CanvasElement) : null;

  const patchStyle = (patch: Partial<CanvasStyles>) => {
    const finalPatch = { ...patch };
    // If setting a solid background and backgroundGradient wasn't explicitly patched, clear gradient so background color takes effect
    if (finalPatch.backgroundColor && finalPatch.backgroundGradient === undefined && styles.backgroundGradient) {
      finalPatch.backgroundGradient = '';
    }
    if (location.kind === 'section') {
      if (finalPatch.height !== undefined) {
        const rawH = String(finalPatch.height).trim();
        const parsedH = /^\d+(\.\d+)?px$/i.test(rawH) ? parseFloat(rawH) : NaN;
        const curMinH = parseFloat(String(styles.minHeight || '0')) || 0;
        if (Number.isFinite(parsedH) && parsedH > 0) {
          finalPatch.height = `${Math.round(parsedH)}px`;
          if (curMinH > parsedH && finalPatch.minHeight === undefined) {
            finalPatch.minHeight = `${Math.max(80, Math.round(parsedH))}px`;
          }
        }
      }
      if (finalPatch.minHeight !== undefined) {
        const rawMin = String(finalPatch.minHeight).trim();
        const parsedMin = /^\d+(\.\d+)?px$/i.test(rawMin) ? parseFloat(rawMin) : NaN;
        const curH = parseFloat(String(styles.height || '0')) || 0;
        const prevMinH = parseFloat(String(styles.minHeight || '0')) || 0;
        if (Number.isFinite(parsedMin) && parsedMin > 0) {
          const normalizedMin = `${Math.round(parsedMin)}px`;
          finalPatch.minHeight = normalizedMin;
          if (styles.height && styles.height !== 'auto' && curH > 0 && (parsedMin > curH || Math.abs(curH - prevMinH) <= 2)) {
            finalPatch.height = normalizedMin;
          }
        }
      }
    }
    updateCanvasStyles(node.id, finalPatch);
    if (location.kind === 'section' && (patch.fontFamily || patch.color)) {
      const sectionNode = node as CanvasSection;
      (sectionNode.children || []).flatMap((c) => c.children || []).forEach((el) => {
        const childPatch: Partial<CanvasStyles> = {};
        if (patch.fontFamily) childPatch.fontFamily = patch.fontFamily;
        if (patch.color) childPatch.color = patch.color;
        updateCanvasStyles(el.id, childPatch);
      });
    }
  };
  const patchContent = (patch: Record<string, unknown>) =>
    updateCanvasNode(node.id, { content: { ...node.content, ...patch } });

  return (
    <div className="flex h-full flex-col bg-white text-[#0F172A]">
      <div className="flex items-start justify-between gap-2 border-b border-[#0F172A] px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-[#0F172A]">{node.name}</p>
          <p className="text-xs uppercase tracking-wide text-[#0F172A]/70">{location.kind}</p>
        </div>
        <div className="flex gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-[#0F172A] hover:bg-[#0F172A]/5 hover:text-[#0F172A]"
            aria-label={node.locked ? 'Unlock' : 'Lock'}
            title={node.locked ? 'Unlock' : 'Lock'}
            onClick={() => updateCanvasNode(node.id, { locked: !node.locked })}
          >
            {node.locked ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 text-[#0F172A] hover:bg-[#0F172A]/5 hover:text-[#0F172A]" aria-label="Duplicate" title="Duplicate" disabled={node.locked} onClick={() => duplicateCanvasNode(node.id)}>
            <Copy className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 text-rose-500" aria-label="Delete" title="Delete" disabled={node.locked} onClick={() => deleteCanvasNode(node.id)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
        <Group title="Identity">
          <Field label="Name">
            <Input value={node.name} className="h-8 text-xs" disabled={node.locked} onChange={(event) => updateCanvasNode(node.id, { name: event.target.value })} />
          </Field>
          {location.kind === 'section' && (
            <Button type="button" variant="outline" className="h-8 w-full text-xs" disabled={node.locked} onClick={() => addCanvasContainer()}>
              Add Container
            </Button>
          )}
          {location.kind === 'container' && (
            <div className="space-y-1.5 pt-1">
              <div className="text-xs font-semibold text-slate-600">Add inside column / container</div>
              <div className="grid grid-cols-2 gap-1.5">
                <Button type="button" variant="outline" className="h-7 text-xs" disabled={node.locked} onClick={() => addCanvasElement('text', 'text')}>
                  <Plus className="mr-1 h-3 w-3" /> Heading
                </Button>
                <Button type="button" variant="outline" className="h-7 text-xs" disabled={node.locked} onClick={() => addCanvasElement('text', 'paragraph')}>
                  <Plus className="mr-1 h-3 w-3" /> Paragraph
                </Button>
                <Button type="button" variant="outline" className="h-7 text-xs" disabled={node.locked} onClick={() => addCanvasElement('image', 'image')}>
                  <Plus className="mr-1 h-3 w-3" /> Image
                </Button>
                <Button type="button" variant="outline" className="h-7 text-xs" disabled={node.locked} onClick={() => addCanvasElement('button', 'button')}>
                  <Plus className="mr-1 h-3 w-3" /> Button
                </Button>
              </div>
            </div>
          )}
        </Group>

        {location.kind === 'section' &&
          (node as CanvasSection).children?.length === 2 &&
          ((node as CanvasSection).variant === 'two-column' ||
            node.type === 'layout' ||
            (node as CanvasSection).children.every((col) => Boolean(col.properties?.columnRole))) && (() => {
            const sectionNode = node as CanvasSection;
            const sortedCols = [...sectionNode.children].sort((a, b) => styleOffset(a.styles?.left) - styleOffset(b.styles?.left));
            const leftCol = sortedCols[0];
            const rightCol = sortedCols[1];
            const margin = 48;
            const totalContentW = 1184;
            const currentLeftW = parseFloat(String(leftCol.styles?.width || '576')) || 576;
            const currentLeftX = parseFloat(String(leftCol.styles?.left || '48')) || 48;
            const currentRightX = parseFloat(String(rightCol.styles?.left || '656')) || 656;
            const currentGap = Math.max(12, Math.min(96, Math.round(currentRightX - (currentLeftX + currentLeftW)) || 32));
            const currentFraction = currentLeftW / Math.max(1, totalContentW - currentGap);

            const applySplit = (leftFraction: number, nextGap = currentGap) => {
              const available = totalContentW - nextGap;
              const leftW = Math.round(available * leftFraction);
              const rightW = available - leftW;
              const leftX = margin;
              const rightX = margin + leftW + nextGap;

              const resizeColumnChildren = (col: CanvasContainer, newW: number) => {
                const pad = 28;
                let maxBottom = 0;
                (col.children || []).forEach((child) => {
                  const cx = parseFloat(String(child.styles?.left || pad)) || pad;
                  const cy = parseFloat(String(child.styles?.top || pad)) || pad;
                  const maxChildW = Math.max(120, newW - cx - pad);
                  const curChildW = parseFloat(String(child.styles?.width || maxChildW)) || maxChildW;
                  const nextChildW = Math.min(curChildW, maxChildW);
                  let nextChildH = parseFloat(String(child.styles?.height || '0')) || 0;
                  if (child.type === 'text') {
                    const txt = String(child.content?.text || '').replace(/<[^>]+>/g, '');
                    const fs = parseFloat(String(child.styles?.fontSize || '16')) || 16;
                    const lh = parseFloat(String(child.styles?.lineHeight || '1.5')) || 1.5;
                    const chars = Math.max(8, Math.floor(nextChildW / (fs * 0.56)));
                    const lines = Math.max(1, Math.ceil((txt.length || 1) / chars));
                    nextChildH = Math.max(nextChildH, Math.ceil(lines * fs * lh + 16));
                  }
                  maxBottom = Math.max(maxBottom, cy + (nextChildH || 48));
                  if (child.type !== 'button' && (Math.abs(curChildW - nextChildW) > 1 || nextChildH > (parseFloat(String(child.styles?.height || '0')) || 0))) {
                    const freePos = (child.properties?.freePosition || {}) as Record<string, unknown>;
                    updateCanvasNode(child.id, {
                      properties: { ...child.properties, freePosition: { ...freePos, width: nextChildW, ...(nextChildH ? { height: nextChildH } : {}) } },
                    });
                    updateCanvasStyles(child.id, {
                      width: `${nextChildW}px`,
                      ...(nextChildH ? { height: `${nextChildH}px` } : {}),
                    });
                  }
                });
                const curColH = parseFloat(String(col.styles?.height || col.styles?.minHeight || '280')) || 280;
                if (maxBottom + 36 > curColH) {
                  const nextColH = Math.round(maxBottom + 36);
                  updateCanvasStyles(col.id, { height: `${nextColH}px`, minHeight: `${nextColH}px` });
                }
              };

              updateCanvasNode(leftCol.id, {
                properties: {
                  ...leftCol.properties,
                  freePosition: { ...(leftCol.properties?.freePosition as Record<string, unknown>), x: leftX, width: leftW },
                },
              });
              updateCanvasStyles(leftCol.id, { left: `${leftX}px`, width: `${leftW}px` });
              resizeColumnChildren(leftCol, leftW);

              updateCanvasNode(rightCol.id, {
                properties: {
                  ...rightCol.properties,
                  freePosition: { ...(rightCol.properties?.freePosition as Record<string, unknown>), x: rightX, width: rightW },
                },
              });
              updateCanvasStyles(rightCol.id, { left: `${rightX}px`, width: `${rightW}px` });
              resizeColumnChildren(rightCol, rightW);
            };

            const swapColumns = () => {
              const lLeft = leftCol.styles?.left || '48px';
              const rLeft = rightCol.styles?.left || '656px';
              const lWidth = leftCol.styles?.width || '576px';
              const rWidth = rightCol.styles?.width || '576px';
              const lOrder = leftCol.order;
              const rOrder = rightCol.order;
              const lMobileTop = leftCol.responsiveStyles?.mobile?.top || '24px';
              const rMobileTop = rightCol.responsiveStyles?.mobile?.top || '328px';

              updateCanvasNode(leftCol.id, {
                order: rOrder,
                responsiveStyles: { ...leftCol.responsiveStyles, mobile: { ...leftCol.responsiveStyles?.mobile, top: rMobileTop } },
                properties: {
                  ...leftCol.properties,
                  columnRole: 'right',
                  freePosition: { ...(leftCol.properties?.freePosition as Record<string, unknown>), x: parseFloat(String(rLeft)), width: parseFloat(String(rWidth)) },
                },
              });
              updateCanvasStyles(leftCol.id, { left: rLeft, width: rWidth });

              updateCanvasNode(rightCol.id, {
                order: lOrder,
                responsiveStyles: { ...rightCol.responsiveStyles, mobile: { ...rightCol.responsiveStyles?.mobile, top: lMobileTop } },
                properties: {
                  ...rightCol.properties,
                  columnRole: 'left',
                  freePosition: { ...(rightCol.properties?.freePosition as Record<string, unknown>), x: parseFloat(String(lLeft)), width: parseFloat(String(lWidth)) },
                },
              });
              updateCanvasStyles(rightCol.id, { left: lLeft, width: lWidth });
            };

            const addToColumn = (colId: string, type: 'text' | 'image' | 'button', catalogId: string) => {
              const store = useBuilderStore.getState();
              store.selectNode(colId, 'container');
              store.addCanvasElement(type, catalogId);
            };

            return (
              <Group title="Two Column Layout" defaultOpen={true}>
                <div className="space-y-3">
                  <Field label="Column Split">
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { label: '50/50', val: 0.5 },
                        { label: '33/67', val: 0.33 },
                        { label: '67/33', val: 0.67 },
                        { label: '40/60', val: 0.4 },
                        { label: '60/40', val: 0.6 },
                      ].map((ratio) => {
                        const active = Math.abs(currentFraction - ratio.val) < 0.04;
                        return (
                          <button
                            key={ratio.label}
                            type="button"
                            disabled={node.locked}
                            onClick={() => applySplit(ratio.val)}
                            className={`h-7 rounded border text-xs font-medium transition-colors ${
                              active ? 'border-[#0F172A] bg-[#0F172A] text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {ratio.label}
                          </button>
                        );
                      })}
                    </div>
                  </Field>

                  <Field label="Column Gap">
                    <div className="grid grid-cols-4 gap-1">
                      {[16, 32, 48, 64].map((gapPx) => (
                        <button
                          key={gapPx}
                          type="button"
                          disabled={node.locked}
                          onClick={() => applySplit(currentFraction, gapPx)}
                          className={`h-7 rounded border text-xs font-medium transition-colors ${
                            Math.abs(currentGap - gapPx) <= 4
                              ? 'border-[#0F172A] bg-[#0F172A] text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {gapPx}px
                        </button>
                      ))}
                    </div>
                  </Field>

                  <Button
                    type="button"
                    variant="outline"
                    className="h-8 w-full text-xs"
                    disabled={node.locked}
                    onClick={swapColumns}
                  >
                    <ArrowLeftRight className="mr-1.5 h-3.5 w-3.5" />
                    Swap Left ↔ Right Columns
                  </Button>

                  <div className="space-y-2 border-t border-slate-100 pt-2">
                    {[
                      { label: 'Left Column', col: leftCol },
                      { label: 'Right Column', col: rightCol },
                    ].map(({ label, col }) => (
                      <div key={col.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                        <div className="mb-1.5 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => useBuilderStore.getState().selectNode(col.id, 'container')}
                            className="flex items-center gap-1 text-xs font-semibold text-slate-800 hover:text-sky-600"
                          >
                            <Columns className="h-3 w-3" />
                            <span>{col.name || label}</span>
                          </button>
                          <span className="text-xs text-slate-500">{col.children?.length || 0} items</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          <Button type="button" variant="outline" className="h-6 bg-white px-1.5 text-xs" disabled={node.locked} onClick={() => addToColumn(col.id, 'text', 'paragraph')}>
                            + Text
                          </Button>
                          <Button type="button" variant="outline" className="h-6 bg-white px-1.5 text-xs" disabled={node.locked} onClick={() => addToColumn(col.id, 'image', 'image')}>
                            + Image
                          </Button>
                          <Button type="button" variant="outline" className="h-6 bg-white px-1.5 text-xs" disabled={node.locked} onClick={() => addToColumn(col.id, 'button', 'button')}>
                            + Button
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Group>
            );
          })()}

        {location.kind === 'section' && (node.type === 'stats' || node.name?.toLowerCase().includes('stats') || (node.properties as any)?.explodedFrom === 'stats') && (
          <Group title="Stats Styling" defaultOpen={true}>
            <div className="space-y-3">
              <Field label="Section Background">
                <div className="flex gap-2 items-center">
                  <Input
                    type="color"
                    value={
                      (styles.backgroundColor && !styles.backgroundColor.startsWith('linear') && !styles.backgroundColor.startsWith('radial'))
                        ? styles.backgroundColor
                        : '#0f172a'
                    }
                    onChange={(event) => patchStyle({ backgroundColor: event.target.value, backgroundGradient: '' })}
                    className="h-8 w-10 p-1 cursor-pointer shrink-0"
                  />
                  <Input
                    value={String(styles.backgroundColor || '')}
                    placeholder="#ffffff"
                    onChange={(event) => patchStyle({ backgroundColor: event.target.value, backgroundGradient: '' })}
                    className="h-8 flex-1 text-xs font-mono"
                  />
                  {Boolean(styles.backgroundGradient) && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-50 shrink-0 font-medium"
                      onClick={() => patchStyle({ backgroundGradient: '' })}
                      title="Clear dark gradient"
                    >
                      Clear Gradient
                    </Button>
                  )}
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Number Color">
                  <div className="flex gap-1.5 items-center">
                    <Input
                      type="color"
                      value={String(styles.color || '#ffffff')}
                      onChange={(event) => {
                        const newColor = event.target.value;
                        patchStyle({ color: newColor });
                        const sectionNode = node as CanvasSection;
                        (sectionNode.children || []).flatMap((c) => c.children || []).forEach((el) => {
                          if (el.content?.tag === 'h2' || el.name?.toLowerCase().includes('heading') || el.type === 'text') {
                            updateCanvasStyles(el.id, { color: newColor });
                          }
                        });
                      }}
                      className="h-8 w-8 p-1 cursor-pointer shrink-0"
                    />
                    <Input
                      value={String(styles.color || '')}
                      placeholder="#ffffff"
                      onChange={(event) => {
                        const newColor = event.target.value;
                        patchStyle({ color: newColor });
                        const sectionNode = node as CanvasSection;
                        (sectionNode.children || []).flatMap((c) => c.children || []).forEach((el) => {
                          if (el.content?.tag === 'h2' || el.name?.toLowerCase().includes('heading') || el.type === 'text') {
                            updateCanvasStyles(el.id, { color: newColor });
                          }
                        });
                      }}
                      className="h-8 flex-1 text-xs font-mono px-1.5"
                    />
                  </div>
                </Field>
                <Field label="Label Color">
                  <div className="flex gap-1.5 items-center">
                    <Input
                      type="color"
                      value={String(styles.paragraphColor || '#94a3b8')}
                      onChange={(event) => {
                        const newColor = event.target.value;
                        patchStyle({ paragraphColor: newColor });
                        const sectionNode = node as CanvasSection;
                        (sectionNode.children || []).flatMap((c) => c.children || []).forEach((el) => {
                          if (el.content?.tag === 'p' || el.name?.toLowerCase().includes('paragraph')) {
                            updateCanvasStyles(el.id, { color: newColor });
                          }
                        });
                      }}
                      className="h-8 w-8 p-1 cursor-pointer shrink-0"
                    />
                    <Input
                      value={String(styles.paragraphColor || '')}
                      placeholder="#94a3b8"
                      onChange={(event) => {
                        const newColor = event.target.value;
                        patchStyle({ paragraphColor: newColor });
                        const sectionNode = node as CanvasSection;
                        (sectionNode.children || []).flatMap((c) => c.children || []).forEach((el) => {
                          if (el.content?.tag === 'p' || el.name?.toLowerCase().includes('paragraph')) {
                            updateCanvasStyles(el.id, { color: newColor });
                          }
                        });
                      }}
                      className="h-8 flex-1 text-xs font-mono px-1.5"
                    />
                  </div>
                </Field>
              </div>
              <Field label="Typography (Font)">
                <Select
                  value={String(styles.fontFamily || 'Inter')}
                  onValueChange={(val) => {
                    patchStyle({ fontFamily: val });
                    const sectionNode = node as CanvasSection;
                    (sectionNode.children || []).flatMap((c) => c.children || []).forEach((el) => {
                      updateCanvasStyles(el.id, { fontFamily: val });
                    });
                  }}
                >
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Select font" /></SelectTrigger>
                  <SelectContent>
                    {['Inter', 'Poppins', 'Playfair Display', 'Montserrat', 'Outfit', 'Plus Jakarta Sans', 'Geist', 'Roboto', 'Georgia', 'Lora', 'Sora'].map((f) => (
                      <SelectItem key={f} value={f}>{f}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Border Width">
                  <StyleInput
                    styles={styles}
                    styleKey="borderWidth"
                    onChange={(p) => {
                      if (p.borderWidth && (!styles.borderStyle || styles.borderStyle === 'none')) {
                        patchStyle({ ...p, borderStyle: 'solid' });
                      } else {
                        patchStyle(p);
                      }
                    }}
                    placeholder="1px"
                  />
                </Field>
                <Field label="Border Radius">
                  <StyleInput styles={styles} styleKey="borderRadius" onChange={patchStyle} placeholder="16px" />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Border Color">
                  <div className="flex gap-1.5 items-center">
                    <Input
                      type="color"
                      value={String(styles.borderColor || '#e2e8f0')}
                      onChange={(e) => {
                        const updates: Partial<CanvasStyles> = { borderColor: e.target.value };
                        if (!styles.borderStyle || styles.borderStyle === 'none') updates.borderStyle = 'solid';
                        if (!styles.borderWidth) updates.borderWidth = '1px';
                        patchStyle(updates);
                      }}
                      className="h-8 w-8 p-1 cursor-pointer shrink-0"
                    />
                    <Input
                      value={String(styles.borderColor || '')}
                      placeholder="#e2e8f0"
                      onChange={(e) => {
                        const updates: Partial<CanvasStyles> = { borderColor: e.target.value };
                        if (!styles.borderStyle || styles.borderStyle === 'none') updates.borderStyle = 'solid';
                        if (!styles.borderWidth) updates.borderWidth = '1px';
                        patchStyle(updates);
                      }}
                      className="h-8 flex-1 text-xs font-mono px-1.5"
                    />
                  </div>
                </Field>
                <Field label="Border Style">
                  <Select
                    value={String(styles.borderStyle || 'none')}
                    onValueChange={(val) => patchStyle({ borderStyle: val })}
                  >
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="solid">Solid</SelectItem>
                      <SelectItem value="dashed">Dashed</SelectItem>
                      <SelectItem value="dotted">Dotted</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            </div>
          </Group>
        )}

        {element?.type === 'text' && (
          <Group title="Content">
            <Field label="Text">
              <Textarea value={String(element.content.text || '')} disabled={node.locked} onChange={(event) => patchContent({ text: event.target.value })} />
            </Field>
            <Field label="Tag">
              <Select value={String(element.content.tag || 'p')} onValueChange={(value) => patchContent({ tag: value })} disabled={node.locked}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="h1">Heading 1</SelectItem>
                  <SelectItem value="h2">Heading 2</SelectItem>
                  <SelectItem value="h3">Heading 3</SelectItem>
                  <SelectItem value="p">Paragraph</SelectItem>
                  <SelectItem value="span">Span</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </Group>
        )}
        {element?.type === 'image' && (
          <Group title="Content">
            <Field label="Image URL">
              <Input value={String(element.content.src || '')} onChange={(event) => patchContent({ src: event.target.value })} />
            </Field>
            <Field label="Alt text">
              <Input
                value={element.content.decorative === true ? '' : cleanAltText(element.content.alt)}
                placeholder={element.content.decorative === true ? 'Decorative image, no description needed' : 'Describe what this image shows'}
                aria-describedby="image-alt-help"
                disabled={node.locked || element.content.decorative === true}
                onChange={(event) => patchContent({ alt: event.target.value })}
              />
              <label className="mt-2 flex items-center gap-2 text-xs text-slate-700">
                <Switch
                  checked={element.content.decorative === true}
                  disabled={node.locked}
                  aria-label="Decorative image"
                  onCheckedChange={(checked) => patchContent(checked ? { decorative: true, alt: '' } : { decorative: false })}
                />
                Decorative image (screen readers skip it)
              </label>
              {altTextStatus(element.content) === 'missing' ? (
                <p id="image-alt-help" role="status" className="mt-1 text-xs leading-snug text-amber-700">
                  {ALT_TEXT_PROMPT}
                </p>
              ) : (
                <p id="image-alt-help" className="mt-1 text-xs leading-snug text-slate-600">
                  Read by screen readers and shown if the image fails to load.
                </p>
              )}
            </Field>
            <Field label="Object fit">
              <Select value={String(styles.objectFit || 'cover')} onValueChange={(value) => patchStyle({ objectFit: value })} disabled={node.locked}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cover">Cover</SelectItem>
                  <SelectItem value="contain">Contain</SelectItem>
                  <SelectItem value="fill">Fill</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </Group>
        )}
        {element?.type === 'button' && (
          <Group title="Content">
            <Field label="Label">
              <Input value={String(element.content.label || '')} onChange={(event) => patchContent({ label: event.target.value })} />
            </Field>
            <Field label="Link">
              <Input value={String(element.content.href || '')} disabled={node.locked} onChange={(event) => patchContent({ href: event.target.value })} />
            </Field>
            <Field label="Target">
              <Select value={String(element.content.target || '_self')} onValueChange={(value) => patchContent({ target: value })} disabled={node.locked}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_self">Same tab</SelectItem>
                  <SelectItem value="_blank">New tab</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </Group>
        )}
        {element?.type === 'icon' && (
          <Group title="Icon Content">
            <Field label="Icon Source">
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-0.5 text-xs">
                <button
                  type="button"
                  className={`rounded-md py-1 font-medium transition-colors ${
                    isIconUrl(element.content.url || element.content.icon)
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  onClick={() => {
                    const currentUrl = typeof element.content.url === 'string' ? element.content.url : '';
                    if (!currentUrl) {
                      patchContent({ url: 'https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/sparkles.svg' });
                    }
                  }}
                >
                  Custom URL
                </button>
                <button
                  type="button"
                  className={`rounded-md py-1 font-medium transition-colors ${
                    !isIconUrl(element.content.url || element.content.icon)
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  onClick={() => {
                    patchContent({ url: '', icon: isIconUrl(element.content.icon) ? 'Sparkles' : element.content.icon || 'Sparkles' });
                  }}
                >
                  Lucide Preset
                </button>
              </div>
            </Field>

            <Field label="Icon URL (SVG / Image)">
              <Input
                data-testid="icon-url-input"
                value={String(element.content.url || (isIconUrl(element.content.icon) ? element.content.icon : ''))}
                placeholder="https://... (SVG, PNG, WebP or data:)"
                disabled={node.locked}
                onChange={(event) => patchContent({ url: event.target.value })}
              />
              <p className="text-xs text-slate-500">Supports public SVG, PNG, WebP or data URLs</p>
            </Field>

            <Field label="Lucide Icon Name">
              <Input
                data-testid="icon-name-input"
                value={String(isIconUrl(element.content.icon) ? '' : (element.content.icon || 'Sparkles'))}
                placeholder="Sparkles, Star, Heart, Check, Search..."
                disabled={node.locked}
                onChange={(event) => patchContent({ icon: event.target.value })}
              />
            </Field>

            <Field label="Common Presets">
              <div className="flex flex-wrap gap-1">
                {['Sparkles', 'Star', 'Heart', 'Check', 'Search', 'ArrowRight', 'Mail', 'Phone', 'Shield', 'Globe'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    onClick={() => patchContent({ icon: preset, url: '' })}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Size">
              <div className="flex items-center gap-2">
                <Input
                  data-testid="icon-size-input"
                  type="number"
                  min={12}
                  max={256}
                  value={Number(element.content.size || 28)}
                  disabled={node.locked}
                  onChange={(event) => {
                    const size = Number(event.target.value) || 28;
                    patchContent({ size });
                    patchStyle({ width: `${size}px`, height: `${size}px` });
                  }}
                  className="h-8 text-xs"
                />
                <span className="text-xs text-slate-500">px</span>
              </div>
            </Field>

            <Field label="Alt text">
              <Input
                value={String(element.content.alt || '')}
                placeholder="Icon description"
                disabled={node.locked}
                onChange={(event) => patchContent({ alt: event.target.value })}
                className="h-8 text-xs"
              />
            </Field>
          </Group>
        )}
        {element?.type === 'video' && (
          <Group title="Content">
            <Field label="Video URL">
              <Input value={String(element.content.url || '')} disabled={node.locked} onChange={(event) => patchContent({ url: event.target.value })} />
            </Field>
            <Field label="Provider">
              <Select value={String(element.content.provider || 'youtube')} onValueChange={(value) => patchContent({ provider: value })} disabled={node.locked}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="youtube">YouTube</SelectItem>
                  <SelectItem value="file">File</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </Group>
        )}
        {element?.type === 'pdf' && (
          <Group title="PDF Resource">
            <Field label="Title">
              <Input
                data-testid="pdf-title-input"
                value={String(element.content.title || '')}
                placeholder="e.g. Course Syllabus, Product Catalog"
                disabled={node.locked}
                onChange={(event) => patchContent({ title: event.target.value })}
              />
            </Field>

            <Field label="PDF URL">
              <Input
                data-testid="pdf-url-input"
                value={String(element.content.url || '')}
                placeholder="https://example.com/document.pdf or /files/doc.pdf"
                disabled={node.locked}
                onChange={(event) => patchContent({ url: event.target.value })}
              />
              <p className="text-xs text-slate-500">Direct link to a hosted PDF file or data URL</p>
            </Field>

            <Field label="Description">
              <Input
                data-testid="pdf-description-input"
                value={String(element.content.description || '')}
                placeholder="e.g. 5 MB • PDF Document"
                disabled={node.locked}
                onChange={(event) => patchContent({ description: event.target.value })}
              />
            </Field>

            <Field label="Download Filename (Optional)">
              <Input
                data-testid="pdf-filename-input"
                value={String(element.content.filename || '')}
                placeholder="e.g. document.pdf"
                disabled={node.locked}
                onChange={(event) => patchContent({ filename: event.target.value })}
              />
            </Field>

            <div className="pt-1">
              <Button
                type="button"
                data-testid="pdf-test-download"
                variant="outline"
                size="sm"
                disabled={!element.content.url}
                onClick={() => {
                  const url = String(element.content.url || '');
                  const filename = String(element.content.filename || element.content.title || 'document.pdf');
                  downloadPdfFromUrl(url, filename);
                }}
                className="w-full gap-2 text-xs h-8 border-slate-200 hover:bg-slate-50 text-slate-700"
              >
                <Download className="h-3.5 w-3.5 text-slate-600" />
                <span>Download / Test PDF URL</span>
              </Button>
            </div>
          </Group>
        )}
        {element?.type === 'form' && (
          <Group title="Form fields">
            <Field label="Title">
              <Input value={String(element.content.title || '')} disabled={node.locked} onChange={(event) => patchContent({ title: event.target.value })} />
            </Field>
            <Field label="Submit label">
              <Input value={String(element.content.submitLabel || '')} disabled={node.locked} onChange={(event) => patchContent({ submitLabel: event.target.value })} />
            </Field>
            {((element.content.fields as FormField[]) || []).map((field, fieldIndex) => (
              <div key={field.id} className="space-y-2 rounded-lg border border-[#0F172A] p-2">
                <Input
                  value={field.label}
                  disabled={node.locked}
                  className="h-8 text-xs"
                  onChange={(event) => {
                    const fields = [...((element.content.fields as FormField[]) || [])];
                    fields[fieldIndex] = { ...field, label: event.target.value };
                    patchContent({ fields });
                  }}
                />
                <div className="flex items-center justify-between gap-2">
                  <Select
                    value={field.type}
                    disabled={node.locked}
                    onValueChange={(type) => {
                      const fields = [...((element.content.fields as FormField[]) || [])];
                      fields[fieldIndex] = changeFormFieldType(field, type as FormField['type']);
                      patchContent({ fields });
                    }}
                  >
                    <SelectTrigger className="h-8 min-w-0 flex-1 text-xs" aria-label={`Field type for ${field.label}`}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {formFieldTypeOptions(field.type).map((option) => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <label className="flex items-center gap-2 text-xs text-[#0F172A]">
                    Required
                    <Switch
                      checked={Boolean(field.required)}
                      disabled={node.locked}
                      onCheckedChange={(checked) => {
                        const fields = [...((element.content.fields as FormField[]) || [])];
                        fields[fieldIndex] = { ...field, required: checked };
                        patchContent({ fields });
                      }}
                    />
                  </label>
                </div>
              </div>
            ))}
          </Group>
        )}

        {element?.type === 'html' && (
          <Group title="Content">
            <Field label="HTML">
              <Textarea value={String(element.content.html || '')} disabled={node.locked} onChange={(event) => patchContent({ html: event.target.value })} />
            </Field>
          </Group>
        )}
        {element?.type === 'gallery' && (
          <Group title="Content">
            <Field label="Image URLs (one per line)">
              <Textarea
                value={((element.content.images as Array<{ src?: string } | string>) || []).map((image) => (typeof image === 'string' ? image : image.src || '')).join('\n')}
                disabled={node.locked}
                onChange={(event) => patchContent({ images: event.target.value.split('\n').filter(Boolean).map((src) => ({ src, alt: '' })) })}
              />
            </Field>
          </Group>
        )}
        {element?.type === 'social' && (
          <Group title="Content">
            <Field label="Links (Name|URL)">
              <Textarea
                value={((element.content.links as Array<{ network?: string; url?: string }>) || []).map((link) => `${link.network || ''}|${link.url || ''}`).join('\n')}
                disabled={node.locked}
                onChange={(event) => patchContent({
                  links: event.target.value.split('\n').filter(Boolean).map((line) => {
                    const [network, url] = line.split('|');
                    return { network: network?.trim() || 'Link', url: url?.trim() || '#' };
                  }),
                })}
              />
            </Field>
          </Group>
        )}

        {(location.kind === 'element' || location.kind === 'container') && (
          <PositionGroup
            node={node}
            location={location}
            device={device}
            styles={styles}
          />
        )}

        {location.kind !== 'element' && (
          <Group title="Layout">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Width"><StyleInput styles={styles} styleKey="width" onChange={patchStyle} placeholder="100%" dimension /></Field>
              <Field label="Height"><StyleInput styles={styles} styleKey="height" onChange={patchStyle} placeholder="auto" dimension /></Field>
              <Field label="Max width"><StyleInput styles={styles} styleKey="maxWidth" onChange={patchStyle} placeholder="1120px" dimension /></Field>
              <Field label="Min height"><StyleInput styles={styles} styleKey="minHeight" onChange={patchStyle} dimension /></Field>
            </div>
            <Field label="Direction">
              <Select value={String(styles.flexDirection || 'column')} onValueChange={(value) => patchStyle({ display: 'flex', flexDirection: value })}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="column">Vertical</SelectItem>
                  <SelectItem value="row">Horizontal</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Gap"><StyleInput styles={styles} styleKey="gap" onChange={patchStyle} placeholder="16px" /></Field>
            <Field label="Justify">
              <Select value={String(styles.justifyContent || 'flex-start')} onValueChange={(value) => patchStyle({ display: 'flex', justifyContent: value })}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="flex-start">Start</SelectItem>
                  <SelectItem value="center">Center</SelectItem>
                  <SelectItem value="flex-end">End</SelectItem>
                  <SelectItem value="space-between">Space between</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Alignment">
              <div className="flex gap-1">
                {[
                  ['flex-start', AlignLeft],
                  ['center', AlignCenter],
                  ['flex-end', AlignRight],
                ].map(([value, Icon]) => (
                  <button
                    key={value as string}
                    type="button"
                    onClick={() => patchStyle({ alignItems: value as string })}
                    className={`rounded-md border p-1.5 text-[#0F172A] ${styles.alignItems === value ? 'border-[#0F172A]' : 'border-[#0F172A]/25'}`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </Field>
          </Group>
        )}

        <Group title="Spacing">
          <Field label="Padding"><StyleInput styles={styles} styleKey="padding" onChange={patchStyle} placeholder="24px" /></Field>
          <Field label="Margin"><StyleInput styles={styles} styleKey="margin" onChange={patchStyle} placeholder="0px" /></Field>
        </Group>

        <Group title="Typography">
          <Field label="Font">
            <Select value={String(styles.fontFamily || 'Inter')} onValueChange={(value) => patchStyle({ fontFamily: value })}>
              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {['Inter', 'Poppins', 'Playfair Display', 'Montserrat', 'Georgia'].map((font) => (
                  <SelectItem key={font} value={font}>{font}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Size"><StyleInput styles={styles} styleKey="fontSize" onChange={patchStyle} placeholder="16px" /></Field>
            <Field label="Weight"><StyleInput styles={styles} styleKey="fontWeight" onChange={patchStyle} placeholder="400" /></Field>
            <Field label="Line height"><StyleInput styles={styles} styleKey="lineHeight" onChange={patchStyle} placeholder="1.5" /></Field>
            <Field label="Letter spacing"><StyleInput styles={styles} styleKey="letterSpacing" onChange={patchStyle} placeholder="0px" /></Field>
          </div>
          <Field label="Text align">
            <Select value={String(styles.textAlign || 'left')} onValueChange={(value) => patchStyle({ textAlign: value })}>
              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="left">Left</SelectItem>
                <SelectItem value="center">Center</SelectItem>
                <SelectItem value="right">Right</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </Group>

        <Group title="Colors">
          <Field label="Text color">
            <div className="flex gap-2 items-center">
              <Input
                type="color"
                value={String(styles.color || '#0f172a')}
                onChange={(event) => patchStyle({ color: event.target.value })}
                className="h-8 w-10 p-1 cursor-pointer"
              />
              <Input
                value={String(styles.color || '')}
                placeholder="#0f172a"
                onChange={(event) => patchStyle({ color: event.target.value })}
                className="h-8 flex-1 text-xs font-mono"
              />
            </div>
          </Field>
          <Field label="Background">
            <div className="flex gap-2 items-center">
              <Input
                type="color"
                value={
                  (styles.backgroundColor && !styles.backgroundColor.startsWith('linear') && !styles.backgroundColor.startsWith('radial'))
                    ? styles.backgroundColor
                    : '#ffffff'
                }
                onChange={(event) => patchStyle({ backgroundColor: event.target.value, backgroundGradient: '' })}
                className="h-8 w-10 p-1 cursor-pointer"
              />
              <Input
                value={String(styles.backgroundColor || '')}
                placeholder="#ffffff"
                onChange={(event) => patchStyle({ backgroundColor: event.target.value, backgroundGradient: '' })}
                className="h-8 flex-1 text-xs font-mono"
              />
            </div>
          </Field>
          <Field label="Background image">
            <Input value={String(styles.backgroundImage || '')} placeholder="https://..." onChange={(event) => patchStyle({ backgroundImage: event.target.value })} />
          </Field>
          <Field label="Gradient">
            <div className="flex gap-1.5 items-center">
              <Input
                value={String(styles.backgroundGradient || '')}
                placeholder="linear-gradient(...)"
                onChange={(event) => patchStyle({ backgroundGradient: event.target.value })}
                className="h-8 flex-1 text-xs font-mono"
              />
              {Boolean(styles.backgroundGradient) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-50 shrink-0 font-medium"
                  onClick={() => patchStyle({ backgroundGradient: '' })}
                >
                  Clear
                </Button>
              )}
            </div>
          </Field>
          <Field label="Opacity">
            <Input
              type="number"
              min={0}
              max={1}
              step={0.05}
              value={styles.opacity ?? 1}
              onChange={(event) => patchStyle({ opacity: Number(event.target.value) })}
            />
          </Field>
        </Group>

        <Group title="Border">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Width">
              <StyleInput
                styles={styles}
                styleKey="borderWidth"
                onChange={(p) => {
                  if (p.borderWidth && (!styles.borderStyle || styles.borderStyle === 'none')) {
                    patchStyle({ ...p, borderStyle: 'solid' });
                  } else {
                    patchStyle(p);
                  }
                }}
                placeholder="1px"
              />
            </Field>
            <Field label="Radius"><StyleInput styles={styles} styleKey="borderRadius" onChange={patchStyle} placeholder="8px" /></Field>
          </div>
          <Field label="Style">
            <Select value={String(styles.borderStyle || 'none')} onValueChange={(value) => patchStyle({ borderStyle: value })}>
              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                <SelectItem value="solid">Solid</SelectItem>
                <SelectItem value="dashed">Dashed</SelectItem>
                <SelectItem value="dotted">Dotted</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Color">
            <div className="flex gap-2 items-center">
              <Input
                type="color"
                value={String(styles.borderColor || '#e2e8f0')}
                onChange={(event) => {
                  const updates: Partial<CanvasStyles> = { borderColor: event.target.value };
                  if (!styles.borderStyle || styles.borderStyle === 'none') updates.borderStyle = 'solid';
                  if (!styles.borderWidth) updates.borderWidth = '1px';
                  patchStyle(updates);
                }}
                className="h-8 w-10 p-1 cursor-pointer"
              />
              <Input
                value={String(styles.borderColor || '')}
                placeholder="#e2e8f0"
                onChange={(event) => {
                  const updates: Partial<CanvasStyles> = { borderColor: event.target.value };
                  if (!styles.borderStyle || styles.borderStyle === 'none') updates.borderStyle = 'solid';
                  if (!styles.borderWidth) updates.borderWidth = '1px';
                  patchStyle(updates);
                }}
                className="h-8 flex-1 text-xs font-mono"
              />
            </div>
          </Field>
        </Group>

        <Group title="Shadow">
          <Field label="Box shadow">
            <Input value={String(styles.boxShadow || '')} placeholder="0 8px 24px rgba(0,0,0,.12)" onChange={(event) => patchStyle({ boxShadow: event.target.value })} />
          </Field>
        </Group>

        <Group title="Visibility">
          {(['desktop', 'tablet', 'mobile'] as DeviceId[]).map((item) => (
            <div key={item} className="flex items-center justify-between">
              <span className="text-xs capitalize text-[#0F172A]">{item}</span>
              <Switch
                checked={node.visibility?.[item] !== false}
                onCheckedChange={(checked) => updateCanvasNode(node.id, { visibility: { ...node.visibility, [item]: checked } })}
              />
            </div>
          ))}
        </Group>

        {(location.kind === 'element' || location.kind === 'section') && (
          <Group title={location.kind === 'section' ? 'Click to open' : 'Animation'} defaultOpen={false}>
            {location.kind === 'section' ? (
              <SectionShowFields
                section={node as CanvasSection}
                onChange={(patch) => updateCanvasNode(node.id, { properties: { ...node.properties, ...patch } })}
              />
            ) : (
              <>
                <MotionSelect label="Entrance" options={ENTRANCES} value={node.animation?.entrance} onChange={(entrance) => updateCanvasNode(node.id, { animation: { ...node.animation, entrance } })} />
                <Field label="Entrance time (ms)">
                  <Input type="number" min={0} max={5000} step={100} value={node.animation?.duration || 700} onChange={(event) => updateCanvasNode(node.id, { animation: { ...node.animation, duration: Number(event.target.value) } })} />
                </Field>
                <MotionSelect label="Hover" options={HOVERS} value={node.animation?.hover} onChange={(hover) => updateCanvasNode(node.id, { animation: { ...node.animation, hover } })} />
                <MotionSelect label="Keeps moving" options={LOOPS} value={node.animation?.scroll} onChange={(scroll) => updateCanvasNode(node.id, { animation: { ...node.animation, scroll } })} />
                <p className="text-xs text-slate-500">Plays in Preview and on the published page.</p>
              </>
            )}
          </Group>
        )}

        {isPrebuilt && (
          <div className="border-t border-[#0F172A]">
            <div className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#0F172A]">Section content</div>
            <PropertiesPanel />
          </div>
        )}
      </div>
    </div>
  );
}
