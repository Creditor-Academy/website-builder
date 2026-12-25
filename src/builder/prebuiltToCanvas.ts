import { v4 as uuidv4 } from 'uuid';
import { cleanAltText } from '@/builder/altText';
import {
  createButtonElement,
  createFormElement,
  createHeadingElement,
  createIconElement,
  createImageElement,
  createParagraphElement,
  createVideoElement,
} from './defaults';
import { childrenBottom, growSurfacesToFit, MIN_SECTION_HEIGHT, withFreePlacement } from './freeMove';
import { isLightHex } from './designSystem';
import { DEFAULT_VISIBILITY, DEVICE_WIDTHS, type CanvasContainer, type CanvasElement, type CanvasSection } from './types';

function slideContainer(sectionId: string, minHeight: string): CanvasContainer {
  const id = uuidv4();
  return {
    id,
    type: 'container',
    parentId: sectionId,
    name: 'Canvas',
    order: 0,
    content: {},
    styles: {
      position: 'relative',
      width: '100%',
      minHeight,
      padding: '32px',
    },
    responsiveStyles: {},
    properties: { placement: 'flow' },
    visibility: { ...DEFAULT_VISIBILITY },
    children: [],
  };
}

const MARGIN = 48;
/** WS-025: widest box a logo-cloud logo may use, so logos read as one even row. */
const LOGO_BOX_W = 160;
const CONTENT = DEVICE_WIDTHS.desktop - MARGIN * 2;
const T_MARGIN = 32;
const T_CONTENT = DEVICE_WIDTHS.tablet - T_MARGIN * 2;
const T_COL_GAP = 24;
const T_HALF_TEXT_W = Math.floor(T_CONTENT / 2);
const T_HALF_MEDIA_W = T_CONTENT - T_HALF_TEXT_W - T_COL_GAP;
const M_MARGIN = 20;
const M_CONTENT = DEVICE_WIDTHS.mobile - M_MARGIN * 2;

function finish(element: CanvasElement, x: number, y: number, patch?: Partial<CanvasElement['styles']>): CanvasElement {
  const placed = withFreePlacement(element, { x, y });
  const styles = { ...placed.styles, ...patch, position: 'absolute', left: `${Math.round(x)}px`, top: `${Math.round(y)}px` };
  const width = parseFloat(String(styles.width || '')) || undefined;
  const height = parseFloat(String(styles.height || '')) || undefined;
  const stored = (placed.properties?.freePosition || {}) as { x: number; y: number; width?: number; height?: number; zIndex?: number };
  return {
    ...placed,
    styles,
    properties: {
      ...placed.properties,
      placement: 'absolute',
      freePosition: {
        ...stored,
        x: Math.round(x),
        y: Math.round(y),
        ...(width ? { width } : {}),
        ...(height ? { height } : {}),
      },
    },
  };
}

function blockHeight(text: string, width: number, fontSize: number, lineHeight: number): number {
  const charsPerLine = Math.max(8, Math.floor(width / (fontSize * 0.56)));
  const lines = Math.max(1, Math.ceil((text || ' ').length / charsPerLine));
  return Math.ceil(lines * fontSize * lineHeight + 16);
}

function heading(parentId: string, order: number, text: string, x: number, y: number, width = 640, fontSize = '40px'): CanvasElement {
  const size = parseFloat(fontSize) || 40;
  const element = createHeadingElement(parentId, order);
  element.content = { text, tag: 'h2' };
  return finish(element, x, y, {
    width: `${width}px`,
    height: `${blockHeight(text, width, size, 1.25)}px`,
    fontSize,
    fontWeight: '700',
    lineHeight: '1.25',
  });
}

function paragraph(parentId: string, order: number, text: string, x: number, y: number, width = 560, fontSize = '18px'): CanvasElement {
  const size = parseFloat(fontSize) || 18;
  const element = createParagraphElement(parentId, order);
  element.content = { text, tag: 'p' };
  return finish(element, x, y, {
    width: `${width}px`,
    height: `${blockHeight(text, width, size, 1.55)}px`,
    fontSize,
    lineHeight: '1.55',
    color: '#475569',
  });
}

function image(parentId: string, order: number, src: string, x: number, y: number, width = 480, alt = '', height = 300): CanvasElement {
  const element = createImageElement(parentId, order);
  element.content = { src, alt: cleanAltText(alt) };
  return finish(element, x, y, { width: `${width}px`, height: `${height}px`, borderRadius: '16px', objectFit: 'cover' });
}

function buttonWidthFor(label: string, maxW = 320): number {
  return Math.max(168, Math.min(maxW, Math.round(label.length * 9.5 + 48)));
}

const DEFAULT_HEADING_COLOR = '#0f172a';
const DEFAULT_PARAGRAPH_COLOR = '#475569';

/** First hex colour in a plain colour or a gradient; undefined when there is none to judge by. */
function firstHex(value: unknown): string | undefined {
  return textOf(value).match(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/i)?.[0];
}

/**
 * WS-NEW-18 / B4 / B5: new headings and paragraphs start in fixed dark colours, which cannot be read
 * on a dark template section. Give those the section's own colours when they stand out from its
 * background, and light ones on a dark background when they do not. Text that already has a colour of
 * its own is left alone.
 */
function withReadableTextColors(elements: CanvasElement[], styles: Record<string, unknown>): CanvasElement[] {
  // The opened section shows its gradient whenever one is set, so that is judged first.
  const background = firstHex(styles.backgroundGradient) || firstHex(styles.backgroundColor);
  const isDark = Boolean(background) && !isLightHex(background);
  const readable = (value: unknown): string | undefined => {
    const hex = firstHex(value);
    return hex && isLightHex(hex) === isDark ? hex : undefined;
  };
  const headingColor = readable(styles.headingColor) || (isDark ? '#ffffff' : undefined);
  const paragraphColor = readable(styles.paragraphColor) || (isDark ? '#e2e8f0' : undefined);

  return elements.map((element) => {
    if (element.type !== 'text' && element.type !== 'icon') return element;
    const current = String(element.styles.color || '').toLowerCase();
    const next =
      current === DEFAULT_HEADING_COLOR ? headingColor : current === DEFAULT_PARAGRAPH_COLOR ? paragraphColor : undefined;
    return next ? { ...element, styles: { ...element.styles, color: next } } : element;
  });
}

function button(parentId: string, order: number, label: string, x: number, y: number, href?: string): CanvasElement {
  const element = createButtonElement(parentId, order);
  const resolvedHref = href && href.trim() && href.trim() !== '#' ? href.trim() : element.content.href;
  element.content = { ...element.content, label, href: resolvedHref };
  return finish(element, x, y, { width: `${buttonWidthFor(label)}px`, height: '44px' });
}

function icon(parentId: string, order: number, name: string, x: number, y: number): CanvasElement {
  const element = createIconElement(parentId, order);
  element.content = { icon: name || 'Sparkles', size: 28 };
  return finish(element, x, y, { width: '32px', height: '32px' });
}

function asList(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
}

function textOf(value: unknown, fallback = ''): string {
  return value == null ? fallback : String(value);
}

function columnWidth(columns: number, gap = 24): number {
  return Math.floor((CONTENT - gap * (columns - 1)) / columns);
}

function explodeContent(
  type: string,
  content: Record<string, unknown>,
  parentId: string,
  styles?: Record<string, unknown>,
  variant?: unknown
): CanvasElement[] {
  const items: CanvasElement[] = [];
  let order = 0;
  const push = (element: CanvasElement) => {
    items.push({ ...element, order: order++ });
  };

  const title = textOf(content.headline || content.title);
  const sub = textOf(content.subheadline || (type === 'about' ? '' : content.description));

  const placeIntro = (titleWidth: number, subWidth: number, titleSize = '36px') => {
    let y = 40;
    if (title) {
      push(heading(parentId, order, title, MARGIN, y, titleWidth, type === 'hero' ? '48px' : titleSize));
      y += blockHeight(title, titleWidth, type === 'hero' ? 48 : parseFloat(titleSize), 1.25) + 14;
    }
    if (sub) {
      push(paragraph(parentId, order, sub, MARGIN, y, subWidth, '18px'));
      y += blockHeight(sub, subWidth, 18, 1.55) + 20;
    }
    return y;
  };

  if (type === 'hero') {
    const textW = 540;
    const imageX = MARGIN + textW + 48;
    const imageW = CONTENT - textW - 48;
    const tTextW = T_HALF_TEXT_W;
    const tImageX = T_MARGIN + tTextW + T_COL_GAP;
    const tImageW = T_HALF_MEDIA_W;
    const mW = M_CONTENT;

    let y = 40;
    let tY = T_MARGIN;
    let mY = 28;

    const eyebrow = textOf(content.eyebrowText);
    if (eyebrow) {
      const eb = paragraph(parentId, order, eyebrow, MARGIN, y, textW, '13px');
      eb.styles = { ...eb.styles, fontWeight: '600', letterSpacing: '0.04em' };
      const tEbH = blockHeight(eyebrow, tTextW, 13, 1.45);
      const mEbH = blockHeight(eyebrow, mW, 13, 1.45);
      eb.responsiveStyles = {
        tablet: { left: `${T_MARGIN}px`, top: `${tY}px`, width: `${tTextW}px`, height: `${tEbH}px`, fontSize: '13px' },
        mobile: { left: `${M_MARGIN}px`, top: `${mY}px`, width: `${mW}px`, height: `${mEbH}px`, fontSize: '13px' },
      };
      push(eb);
      y += blockHeight(eyebrow, textW, 13, 1.45) + 12;
      tY += tEbH + 10;
      mY += mEbH + 10;
    }

    if (title) {
      const h = heading(parentId, order, title, MARGIN, y, textW, '48px');
      const tH = blockHeight(title, tTextW, 34, 1.2);
      const mH = blockHeight(title, mW, 28, 1.2);
      h.responsiveStyles = {
        tablet: { left: `${T_MARGIN}px`, top: `${tY}px`, width: `${tTextW}px`, height: `${tH}px`, fontSize: '34px', lineHeight: '1.2' },
        mobile: { left: `${M_MARGIN}px`, top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '28px', lineHeight: '1.2' },
      };
      push(h);
      y += blockHeight(title, textW, 48, 1.25) + 14;
      tY += tH + 12;
      mY += mH + 12;
    }
    if (sub) {
      const p = paragraph(parentId, order, sub, MARGIN, y, textW, '18px');
      const tH = blockHeight(sub, tTextW, 16, 1.55);
      const mH = blockHeight(sub, mW, 16, 1.55);
      p.responsiveStyles = {
        tablet: { left: `${T_MARGIN}px`, top: `${tY}px`, width: `${tTextW}px`, height: `${tH}px`, fontSize: '16px' },
        mobile: { left: `${M_MARGIN}px`, top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '16px' },
      };
      push(p);
      y += blockHeight(sub, textW, 18, 1.55) + 20;
      tY += tH + 18;
      mY += mH + 18;
    }

    const cta1Text = textOf(content.ctaText);
    const cta2Text = textOf(content.ctaSecondaryText);
    const cta1W = cta1Text ? buttonWidthFor(cta1Text, 280) : 0;
    const cta2W = cta2Text ? buttonWidthFor(cta2Text, 280) : 0;

    if (cta1Text) {
      const b1 = button(parentId, order, cta1Text, MARGIN, y, textOf(content.primaryRouteUrl) || '#features-section');
      const tBtnW = Math.min(cta1W, tTextW);
      const mBtnW = Math.min(cta1W, mW);
      b1.responsiveStyles = {
        tablet: { left: `${T_MARGIN}px`, top: `${tY}px`, width: `${tBtnW}px`, height: '44px' },
        mobile: { left: `${M_MARGIN}px`, top: `${mY}px`, width: `${mBtnW}px`, height: '44px' },
      };
      push(b1);
    }
    if (cta2Text) {
      const b2X = cta1Text ? MARGIN + cta1W + 16 : MARGIN;
      const b2 = button(parentId, order, cta2Text, b2X, y, textOf(content.secondaryRouteUrl) || '#call-to-action');
      const tFitsSideBySide = cta1Text && cta1W + 12 + cta2W <= tTextW;
      const tBtnTop = tFitsSideBySide ? tY : cta1Text ? tY + 56 : tY;
      const tBtnLeft = tFitsSideBySide ? T_MARGIN + cta1W + 12 : T_MARGIN;
      const mFitsSideBySide = cta1Text && cta1W + 12 + cta2W <= mW;
      const mBtnTop = mFitsSideBySide ? mY : cta1Text ? mY + 56 : mY;
      const mBtnLeft = mFitsSideBySide ? M_MARGIN + cta1W + 12 : M_MARGIN;
      b2.responsiveStyles = {
        tablet: { left: `${tBtnLeft}px`, top: `${tBtnTop}px`, width: `${Math.min(cta2W, tTextW)}px`, height: '44px' },
        mobile: { left: `${mBtnLeft}px`, top: `${mBtnTop}px`, width: `${Math.min(cta2W, mW)}px`, height: '44px' },
      };
      push(b2);
      if (!tFitsSideBySide && cta1Text) tY += 56;
      if (!mFitsSideBySide && cta1Text) mY += 56;
    }
    if (cta1Text || cta2Text) {
      y += 44 + 28;
      tY += 44 + 24;
      mY += 44 + 20;
    }

    const stats = asList(content.stats).slice(0, 3);
    if (stats.length) {
      const statW = Math.floor((textW - (stats.length - 1) * 16) / stats.length);
      const tStatW = Math.floor((tTextW - (stats.length - 1) * 12) / stats.length);
      stats.forEach((stat, idx) => {
        const val = textOf(stat.value);
        const lbl = textOf(stat.label);
        const combined = val && lbl ? `${val}  ${lbl}` : val || lbl;
        if (!combined) return;
        const sx = MARGIN + idx * (statW + 16);
        const tSx = T_MARGIN + idx * (tStatW + 12);
        const statEl = paragraph(parentId, order, combined, sx, y, statW, '14px');
        statEl.styles = { ...statEl.styles, fontWeight: '600' };
        const tStatH = blockHeight(combined, tStatW, 14, 1.45);
        const mStatH = blockHeight(combined, mW, 14, 1.45);
        statEl.responsiveStyles = {
          tablet: { left: `${tSx}px`, top: `${tY}px`, width: `${tStatW}px`, height: `${tStatH}px`, fontSize: '13px' },
          mobile: { left: `${M_MARGIN}px`, top: `${mY}px`, width: `${mW}px`, height: `${mStatH}px`, fontSize: '14px' },
        };
        push(statEl);
        mY += mStatH + 8;
      });
      y += 56;
      tY += 48;
    }

    const mediaH = Math.max(300, y - 40);
    const tMediaH = Math.max(240, tY - T_MARGIN);
    const mMediaTop = mY + 24;
    if (content.imageUrl) {
      const imgEl = image(parentId, order, textOf(content.imageUrl), imageX, 40, imageW, 'Hero image', mediaH);
      imgEl.responsiveStyles = {
        tablet: { left: `${tImageX}px`, top: `${T_MARGIN}px`, width: `${tImageW}px`, height: `${tMediaH}px` },
        mobile: { left: `${M_MARGIN}px`, top: `${mMediaTop}px`, width: `${mW}px`, height: '220px' },
      };
      push(imgEl);
    } else if (content.videoUrl) {
      const video = createVideoElement(parentId, order);
      video.content = { url: textOf(content.videoUrl), provider: 'youtube' };
      const vidEl = finish(video, imageX, 40, { width: `${imageW}px`, height: `${mediaH}px`, minHeight: `${mediaH}px` });
      vidEl.responsiveStyles = {
        tablet: { left: `${tImageX}px`, top: `${T_MARGIN}px`, width: `${tImageW}px`, height: `${tMediaH}px`, minHeight: `${tMediaH}px` },
        mobile: { left: `${M_MARGIN}px`, top: `${mMediaTop}px`, width: `${mW}px`, height: '220px', minHeight: '220px' },
      };
      push(vidEl);
    }
    return items;
  }

  if (type === 'cta') {
    const tW = T_CONTENT;
    const mW = M_CONTENT;
    let y = 40;
    let tY = T_MARGIN;
    let mY = 28;
    if (title) {
      const h = heading(parentId, order, title, MARGIN, y, 760, '36px');
      const tH = blockHeight(title, tW, 30, 1.25);
      const mH = blockHeight(title, mW, 26, 1.25);
      h.responsiveStyles = {
        tablet: { left: `${T_MARGIN}px`, top: `${tY}px`, width: `${tW}px`, height: `${tH}px`, fontSize: '30px' },
        mobile: { left: `${M_MARGIN}px`, top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '26px' },
      };
      push(h);
      y += blockHeight(title, 760, 36, 1.25) + 14;
      tY += tH + 12;
      mY += mH + 12;
    }
    if (sub) {
      const p = paragraph(parentId, order, sub, MARGIN, y, 640, '18px');
      const tH = blockHeight(sub, tW, 16, 1.55);
      const mH = blockHeight(sub, mW, 15, 1.55);
      p.responsiveStyles = {
        tablet: { left: `${T_MARGIN}px`, top: `${tY}px`, width: `${tW}px`, height: `${tH}px`, fontSize: '16px' },
        mobile: { left: `${M_MARGIN}px`, top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '15px' },
      };
      push(p);
      y += blockHeight(sub, 640, 18, 1.55) + 20;
      tY += tH + 18;
      mY += mH + 18;
    }
    const cta1Text = textOf(content.ctaText);
    const cta2Text = textOf(content.ctaSecondaryText);
    const cta1W = cta1Text ? buttonWidthFor(cta1Text, 280) : 0;
    const cta2W = cta2Text ? buttonWidthFor(cta2Text, 280) : 0;
    if (cta1Text) {
      const b1 = button(parentId, order, cta1Text, MARGIN, y);
      b1.responsiveStyles = {
        tablet: { left: `${T_MARGIN}px`, top: `${tY}px`, width: `${Math.min(cta1W, tW)}px`, height: '44px' },
        mobile: { left: `${M_MARGIN}px`, top: `${mY}px`, width: `${Math.min(cta1W, mW)}px`, height: '44px' },
      };
      push(b1);
    }
    if (cta2Text) {
      const b2X = cta1Text ? MARGIN + cta1W + 16 : MARGIN;
      const b2 = button(parentId, order, cta2Text, b2X, y);
      const mFits = cta1Text && cta1W + 12 + cta2W <= mW;
      b2.responsiveStyles = {
        tablet: { left: `${cta1Text ? T_MARGIN + cta1W + 16 : T_MARGIN}px`, top: `${tY}px`, width: `${Math.min(cta2W, tW)}px`, height: '44px' },
        mobile: { left: `${mFits ? M_MARGIN + cta1W + 12 : M_MARGIN}px`, top: `${mFits ? mY : cta1Text ? mY + 56 : mY}px`, width: `${Math.min(cta2W, mW)}px`, height: '44px' },
      };
      push(b2);
    }
    return items;
  }

  if (type === 'about') {
    const textW = 540;
    const imageX = MARGIN + textW + 40;
    const imageW = CONTENT - textW - 40;
    let y = 40;
    let tY = T_MARGIN;
    let mY = 24;
    const tTextW = T_HALF_TEXT_W;
    const tImageX = T_MARGIN + tTextW + T_COL_GAP;
    const tImageW = T_HALF_MEDIA_W;
    const mW = M_CONTENT;

    if (content.badge) {
      const badge = textOf(content.badge);
      const badgeEl = paragraph(parentId, order, badge, MARGIN, y, 320, '13px');
      badgeEl.styles = { ...badgeEl.styles, fontWeight: '600', letterSpacing: '0.04em' };
      const tBadgeH = blockHeight(badge, 240, 13, 1.55);
      const mBadgeH = blockHeight(badge, 240, 13, 1.55);
      badgeEl.responsiveStyles = {
        tablet: { left: '32px', top: `${tY}px`, width: '240px', height: `${tBadgeH}px` },
        mobile: { left: '20px', top: `${mY}px`, width: '240px', height: `${mBadgeH}px` },
      };
      push(badgeEl);
      y += blockHeight(badge, 320, 13, 1.55) + 18;
      tY += tBadgeH + 16;
      mY += mBadgeH + 16;
    }
    if (title) {
      const titleEl = heading(parentId, order, title, MARGIN, y, textW, '36px');
      titleEl.responsiveStyles = {
        tablet: { left: '32px', top: `${tY}px`, width: `${tTextW}px`, height: `${blockHeight(title, tTextW, 30, 1.25)}px`, fontSize: '30px' },
        mobile: { left: '20px', top: `${mY}px`, width: `${mW}px`, height: `${blockHeight(title, mW, 26, 1.25)}px` },
      };
      push(titleEl);
      y += blockHeight(title, textW, 36, 1.25) + 16;
      tY += blockHeight(title, tTextW, 30, 1.25) + 14;
      mY += blockHeight(title, mW, 26, 1.25) + 12;
    }
    const description = textOf(content.description);
    if (description) {
      const descEl = paragraph(parentId, order, description, MARGIN, y, textW, '16px');
      descEl.responsiveStyles = {
        tablet: { left: '32px', top: `${tY}px`, width: `${tTextW}px`, height: `${blockHeight(description, tTextW, 15, 1.55)}px`, fontSize: '15px' },
        mobile: { left: '20px', top: `${mY}px`, width: `${mW}px`, height: `${blockHeight(description, mW, 15, 1.55)}px`, fontSize: '15px' },
      };
      push(descEl);
      y += blockHeight(description, textW, 16, 1.55) + 8;
      tY += blockHeight(description, tTextW, 15, 1.55) + 8;
      mY += blockHeight(description, mW, 15, 1.55) + 20;
    }
    const imageH = Math.max(280, y - 40);
    const tImageH = Math.max(240, tY - 32);
    if (content.imageUrl) {
      const imgEl = image(parentId, order, textOf(content.imageUrl), imageX, 40, imageW, textOf(content.imageAlt, 'About'), imageH);
      imgEl.responsiveStyles = {
        tablet: { left: `${tImageX}px`, top: '32px', width: `${tImageW}px`, height: `${tImageH}px` },
        mobile: { left: '20px', top: `${mY}px`, width: `${mW}px`, height: '210px' },
      };
      push(imgEl);
      mY += 234;
    }
    const values = asList(content.values);
    if (values.length) {
      const cols = 2;
      const gap = 28;
      const cellW = columnWidth(cols, gap);
      const valueStack = (value: Record<string, unknown>) => {
        const titleH = blockHeight(textOf(value.title), cellW - 44, 18, 1.25);
        const bodyTop = Math.max(44, titleH + 10);
        return bodyTop + blockHeight(textOf(value.description), cellW, 15, 1.55);
      };
      const rowHeights = Array.from({ length: Math.ceil(values.length / cols) }, (_, row) =>
        Math.max(...values.slice(row * cols, row * cols + cols).map(valueStack))
      );
      const rowTop = Math.max(y, 40 + imageH) + 36;

      // Tablet 2-column grid layout for values
      const tCols = 2;
      const tGap = T_COL_GAP;
      const tCellW = Math.floor((T_CONTENT - tGap) / tCols);
      const tValueStack = (value: Record<string, unknown>) => {
        const tTitleH = blockHeight(textOf(value.title), tCellW - 44, 17, 1.25);
        return Math.max(42, tTitleH + 10) + blockHeight(textOf(value.description), tCellW, 14, 1.55);
      };
      const tRowHeights = Array.from({ length: Math.ceil(values.length / tCols) }, (_, row) =>
        Math.max(...values.slice(row * tCols, row * tCols + tCols).map(tValueStack))
      );
      const tRowTop = Math.max(tY, 32 + tImageH) + 32;

      values.forEach((value, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const x = MARGIN + col * (cellW + gap);
        const spotY = rowTop + rowHeights.slice(0, row).reduce((sum, height) => sum + height + gap, 0);
        const titleH = blockHeight(textOf(value.title), cellW - 44, 18, 1.25);

        const tX = 32 + col * (tCellW + tGap);
        const tSpotY = tRowTop + tRowHeights.slice(0, row).reduce((sum, height) => sum + height + tGap, 0);
        const tTitleH = blockHeight(textOf(value.title), tCellW - 44, 17, 1.25);
        const tBodyTop = Math.max(42, tTitleH + 10);

        const mSpotY = mY;
        const mTitleText = textOf(value.title);
        const mBodyText = textOf(value.description);
        const mTitleH = blockHeight(mTitleText, mW - 44, 17, 1.25);
        const mBodyH = blockHeight(mBodyText, mW, 14, 1.55);
        const mBodyTop = Math.max(40, mTitleH + 8);
        mY += mBodyTop + mBodyH + 20;

        if (value.icon) {
          const iconEl = icon(parentId, order, textOf(value.icon), x, spotY);
          iconEl.responsiveStyles = {
            tablet: { left: `${tX}px`, top: `${tSpotY}px`, width: '32px', height: '32px' },
            mobile: { left: '20px', top: `${mSpotY}px`, width: '32px', height: '32px' },
          };
          push(iconEl);
        }
        const itemHeading = heading(parentId, order, mTitleText, x + 44, spotY, cellW - 44, '18px');
        itemHeading.responsiveStyles = {
          tablet: { left: `${tX + 44}px`, top: `${tSpotY}px`, width: `${tCellW - 44}px`, height: `${tTitleH}px`, fontSize: '17px' },
          mobile: { left: '64px', top: `${mSpotY}px`, width: `${mW - 44}px`, height: `${mTitleH}px`, fontSize: '17px' },
        };
        push(itemHeading);

        const itemBody = paragraph(parentId, order, mBodyText, x, spotY + Math.max(44, titleH + 10), cellW, '15px');
        itemBody.responsiveStyles = {
          tablet: { left: `${tX}px`, top: `${tSpotY + tBodyTop}px`, width: `${tCellW}px`, height: `${blockHeight(mBodyText, tCellW, 14, 1.55)}px`, fontSize: '14px' },
          mobile: { left: '20px', top: `${mSpotY + mBodyTop}px`, width: `${mW}px`, height: `${mBodyH}px`, fontSize: '14px' },
        };
        push(itemBody);
      });
    }
    return items;
  }

  if (type === 'layout') {
    const leftCol = content.leftColumn as Record<string, unknown> | undefined;
    const rightCol = content.rightColumn as Record<string, unknown> | undefined;

    if (leftCol || rightCol) {
      const columns = [
        { label: '01', data: leftCol },
        { label: '02', data: rightCol },
      ].filter((col) => Boolean(col.data));
      const cols = Math.max(1, columns.length);
      const gap = 48;
      const cellW = columnWidth(cols, gap);
      const introY = placeIntro(Math.min(760, CONTENT), Math.min(680, CONTENT));
      const startY = title || sub ? introY + 12 : 56;
      let mY = 28;
      const tY = T_MARGIN;
      const mW = M_CONTENT;
      const tCols = Math.max(1, columns.length);
      const tCellW = Math.floor((T_CONTENT - T_COL_GAP * (tCols - 1)) / tCols);

      columns.forEach((col, index) => {
        const x = MARGIN + index * (cellW + gap);
        const tX = 32 + index * (tCellW + 24);
        let colY = startY;
        let tColY = tY;
        const eyebrow = paragraph(parentId, order, col.label, x, colY, 80, '12px');
        eyebrow.styles.fontWeight = '700';
        eyebrow.styles.letterSpacing = '0.18em';
        eyebrow.styles.color = '#e11d48';
        eyebrow.responsiveStyles = {
          tablet: { left: `${tX}px`, top: `${tColY}px`, width: '80px' },
          mobile: { left: '20px', top: `${mY}px`, width: '80px' },
        };
        push(eyebrow);
        colY += 32;
        tColY += 28;
        mY += 28;

        const colHeading = textOf(col.data?.heading || col.data?.title);
        if (colHeading) {
          const h = heading(parentId, order, colHeading, x, colY, cellW, '30px');
          const tH = blockHeight(colHeading, tCellW, 24, 1.25);
          const mH = blockHeight(colHeading, mW, 24, 1.25);
          h.responsiveStyles = {
            tablet: { left: `${tX}px`, top: `${tColY}px`, width: `${tCellW}px`, height: `${tH}px`, fontSize: '24px' },
            mobile: { left: '20px', top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '24px' },
          };
          push(h);
          colY += blockHeight(colHeading, cellW, 30, 1.25) + 12;
          tColY += tH + 10;
          mY += mH + 10;
        }

        const colText = textOf(col.data?.text || col.data?.description);
        if (colText) {
          const p = paragraph(parentId, order, colText, x, colY, cellW, '16px');
          const tH = blockHeight(colText, tCellW, 15, 1.55);
          const mH = blockHeight(colText, mW, 15, 1.55);
          p.responsiveStyles = {
            tablet: { left: `${tX}px`, top: `${tColY}px`, width: `${tCellW}px`, height: `${tH}px`, fontSize: '15px' },
            mobile: { left: '20px', top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '15px' },
          };
          push(p);
          colY += blockHeight(colText, cellW, 16, 1.55) + 16;
          tColY += tH + 14;
          mY += mH + 14;
        }

        const colButton = textOf(col.data?.buttonText);
        if (colButton) {
          const b = button(parentId, order, colButton, x, colY);
          b.responsiveStyles = {
            tablet: { left: `${tX}px`, top: `${tColY}px` },
            mobile: { left: '20px', top: `${mY}px` },
          };
          push(b);
          mY += 56;
        }
        mY += 20;
      });
      return items;
    }

    const layoutHeading = textOf(content.heading || content.headline || content.title);
    const layoutText = textOf(content.text || content.description || content.subheadline);
    const hasImage = Boolean(content.imageUrl);
    const textW = hasImage ? 540 : 760;
    const isImageLeft = content.imagePosition === 'left';
    const textX = hasImage && isImageLeft ? MARGIN + (CONTENT - textW - 48) + 48 : MARGIN;
    const imageX = isImageLeft ? MARGIN : MARGIN + textW + 48;
    const imageW = CONTENT - textW - 48;

    const tTextW = hasImage ? T_HALF_TEXT_W : T_CONTENT;
    const tTextX = hasImage && isImageLeft ? T_MARGIN + T_HALF_MEDIA_W + T_COL_GAP : T_MARGIN;
    const tImageX = isImageLeft ? T_MARGIN : T_MARGIN + tTextW + T_COL_GAP;
    const tImageW = T_HALF_MEDIA_W;
    const mW = M_CONTENT;

    let y = 56;
    let tY = 36;
    let mY = 28;
    if (layoutHeading) {
      const h = heading(parentId, order, layoutHeading, textX, y, textW, '36px');
      const tH = blockHeight(layoutHeading, tTextW, 28, 1.25);
      const mH = blockHeight(layoutHeading, mW, 26, 1.25);
      h.responsiveStyles = {
        tablet: { left: `${tTextX}px`, top: `${tY}px`, width: `${tTextW}px`, height: `${tH}px`, fontSize: '28px' },
        mobile: { left: '20px', top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '26px' },
      };
      push(h);
      y += blockHeight(layoutHeading, textW, 36, 1.25) + 14;
      tY += tH + 12;
      mY += mH + 12;
    }
    if (layoutText) {
      const p = paragraph(parentId, order, layoutText, textX, y, textW, '18px');
      const tH = blockHeight(layoutText, tTextW, 16, 1.55);
      const mH = blockHeight(layoutText, mW, 15, 1.55);
      p.responsiveStyles = {
        tablet: { left: `${tTextX}px`, top: `${tY}px`, width: `${tTextW}px`, height: `${tH}px`, fontSize: '16px' },
        mobile: { left: '20px', top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '15px' },
      };
      push(p);
      y += blockHeight(layoutText, textW, 18, 1.55) + 20;
      tY += tH + 16;
      mY += mH + 16;
    }
    if (content.buttonText) {
      const b = button(parentId, order, textOf(content.buttonText), textX, y, textOf(content.buttonHref || content.ctaLink));
      b.responsiveStyles = {
        tablet: { left: `${tTextX}px`, top: `${tY}px` },
        mobile: { left: '20px', top: `${mY}px` },
      };
      push(b);
      tY += 56;
      mY += 56;
    }
    if (hasImage) {
      const mediaH = Math.max(300, y - 56 + 40);
      const tMediaH = Math.max(240, tY - 36 + 20);
      const imgEl = image(parentId, order, textOf(content.imageUrl), imageX, 56, imageW, textOf(content.imageAlt, 'Layout image'), mediaH);
      imgEl.responsiveStyles = {
        tablet: { left: `${tImageX}px`, top: '36px', width: `${tImageW}px`, height: `${tMediaH}px` },
        mobile: { left: '20px', top: `${mY + 8}px`, width: `${mW}px`, height: '210px' },
      };
      push(imgEl);
    }
    return items;
  }

  if (type === 'contact') {
    const tTextW = Math.floor(T_CONTENT * 0.45);
    const tFormX = T_MARGIN + tTextW + T_COL_GAP;
    const tFormW = T_CONTENT - tTextW - T_COL_GAP;
    const mW = M_CONTENT;
    let y = 40;
    let tY = 32;
    let mY = 28;
    if (title) {
      const h = heading(parentId, order, title, MARGIN, y, 500, '36px');
      const tH = blockHeight(title, tTextW, 30, 1.25);
      const mH = blockHeight(title, mW, 28, 1.25);
      h.responsiveStyles = {
        tablet: { left: '32px', top: `${tY}px`, width: `${tTextW}px`, height: `${tH}px`, fontSize: '30px' },
        mobile: { left: '20px', top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '28px' },
      };
      push(h);
      y += blockHeight(title, 500, 36, 1.25) + 14;
      tY += tH + 12;
      mY += mH + 12;
    }
    if (sub) {
      const p = paragraph(parentId, order, sub, MARGIN, y, 480, '18px');
      const tH = blockHeight(sub, tTextW, 16, 1.55);
      const mH = blockHeight(sub, mW, 15, 1.55);
      p.responsiveStyles = {
        tablet: { left: '32px', top: `${tY}px`, width: `${tTextW}px`, height: `${tH}px`, fontSize: '16px' },
        mobile: { left: '20px', top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '15px' },
      };
      push(p);
      y += blockHeight(sub, 480, 18, 1.55) + 20;
      tY += tH + 16;
      mY += mH + 16;
    }
    // WS-NEW-10: a newsletter section is an email sign-up, the same test the published page uses.
    const isNewsletter =
      variant === 'newsletter' || content.variant === 'newsletter' || content.emailOnly === true || content.mode === 'newsletter';
    const details = isNewsletter
      ? []
      : [content.email, content.phone, content.address].map((value) => textOf(value)).filter(Boolean);
    details.forEach((line) => {
      const p = paragraph(parentId, order, line, MARGIN, y, 460, '16px');
      const tH = blockHeight(line, tTextW, 15, 1.55);
      const mH = blockHeight(line, mW, 15, 1.55);
      p.responsiveStyles = {
        tablet: { left: '32px', top: `${tY}px`, width: `${tTextW}px`, height: `${tH}px`, fontSize: '15px' },
        mobile: { left: '20px', top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '15px' },
      };
      push(p);
      y += blockHeight(line, 460, 16, 1.55) + 8;
      tY += tH + 8;
      mY += mH + 8;
    });
    const form = createFormElement(parentId, order);
    if (isNewsletter) {
      form.content = {
        ...form.content,
        title: '',
        submitLabel: textOf(content.buttonText) || 'Subscribe',
        fields: [
          {
            id: uuidv4(),
            type: 'email',
            label: textOf(content.labelEmail) || 'Email Address',
            placeholder: textOf(content.emailPlaceholder) || 'you@example.com',
            required: true,
          },
        ],
      };
    }
    const placedForm = finish(form, MARGIN + 540, 40, {
      width: `${CONTENT - 540}px`,
      height: isNewsletter ? '220px' : '420px',
    });
    placedForm.responsiveStyles = {
      tablet: { left: `${tFormX}px`, top: `${T_MARGIN}px`, width: `${tFormW}px`, height: isNewsletter ? '220px' : '430px' },
      mobile: { left: `${M_MARGIN}px`, top: `${mY + 20}px`, width: `${mW}px`, height: isNewsletter ? '220px' : '440px' },
    };
    push(placedForm);
    return items;
  }

  if (type === 'stats') {
    const stats = asList(content.stats);
    const cols = Math.max(1, Math.min(4, stats.length || 1));
    const gap = 24;
    const cellW = columnWidth(cols, gap);
    const tCols = Math.max(1, Math.min(4, stats.length || 1));
    const tCellW = Math.floor((T_CONTENT - 20 * (tCols - 1)) / tCols);
    const mCols = stats.length >= 2 ? 2 : 1;
    const mCellW = Math.floor((M_CONTENT - 16 * (mCols - 1)) / mCols);
    const isDarkBg = String(styles?.backgroundColor || styles?.backgroundGradient || '').includes('#0f172a') ||
                     String(styles?.backgroundColor || styles?.backgroundGradient || '').includes('#000') ||
                     String(styles?.backgroundColor || styles?.backgroundGradient || '').includes('#1e293b');
    const defaultHeadingColor = isDarkBg ? '#ffffff' : '#0f172a';
    const defaultParagraphColor = isDarkBg ? '#94a3b8' : '#475569';
    const valColor = String(styles?.headingColor || styles?.textColor || styles?.color || defaultHeadingColor);
    const lblColor = String(styles?.paragraphColor || styles?.labelColor || defaultParagraphColor);
    const fontFamily = styles?.fontFamily ? String(styles.fontFamily) : undefined;

    stats.forEach((stat, index) => {
      const x = MARGIN + (index % cols) * (cellW + gap);
      const y = 56 + Math.floor(index / cols) * 140;
      const tX = 32 + (index % tCols) * (tCellW + 20);
      const tY = 40 + Math.floor(index / tCols) * 120;
      const mX = 20 + (index % mCols) * (mCellW + 16);
      const mY = 32 + Math.floor(index / mCols) * 108;
      const value = `${textOf(stat.value)}${textOf(stat.suffix)}`;
      const h = heading(parentId, order, value, x, y, cellW, '40px');
      h.styles.color = valColor;
      if (fontFamily) {
        h.styles.fontFamily = fontFamily;
      }
      const tValH = blockHeight(value, tCellW, 32, 1.2);
      const mValH = blockHeight(value, mCellW, 28, 1.2);
      h.responsiveStyles = {
        tablet: { left: `${tX}px`, top: `${tY}px`, width: `${tCellW}px`, height: `${tValH}px`, fontSize: '32px' },
        mobile: { left: `${mX}px`, top: `${mY}px`, width: `${mCellW}px`, height: `${mValH}px`, fontSize: '28px' },
      };
      push(h);
      const label = textOf(stat.label);
      const p = paragraph(parentId, order, label, x, y + blockHeight(value, cellW, 40, 1.2) + 8, cellW, '16px');
      p.styles.color = lblColor;
      if (fontFamily) {
        p.styles.fontFamily = fontFamily;
      }
      p.responsiveStyles = {
        tablet: { left: `${tX}px`, top: `${tY + tValH + 6}px`, width: `${tCellW}px`, height: `${blockHeight(label, tCellW, 14, 1.4)}px`, fontSize: '14px' },
        mobile: { left: `${mX}px`, top: `${mY + mValH + 6}px`, width: `${mCellW}px`, height: `${blockHeight(label, mCellW, 14, 1.4)}px`, fontSize: '14px' },
      };
      push(p);
    });
    return items;
  }

  const cards =
    asList(content.features).length ? asList(content.features)
      : asList(content.services).length ? asList(content.services)
        : asList(content.testimonials).length ? asList(content.testimonials)
          : asList(content.plans).length ? asList(content.plans)
            : asList(content.faqs).length ? asList(content.faqs)
              : asList(content.members).length ? asList(content.members)
                : asList(content.posts).length ? asList(content.posts)
                  : asList(content.cases).length ? asList(content.cases)
                    : asList(content.images).length ? asList(content.images)
                      : asList(content.logos).length ? asList(content.logos)
                        : [];

  const cols = type === 'faq' ? 1 : type === 'pricing' ? Math.min(3, Math.max(1, cards.length)) : cards.length > 4 ? 3 : Math.max(1, Math.min(3, cards.length || 1));
  const gap = 28;
  const cellW = columnWidth(cols, gap);
  const tCols = type === 'faq' ? 1 : Math.min(2, Math.max(1, cards.length));
  const tGap = T_COL_GAP;
  const tCellW = Math.floor((T_CONTENT - tGap * (tCols - 1)) / tCols);
  const mW = M_CONTENT;
  const mGap = 24;

  let y = 40;
  let tY = T_MARGIN;
  let mY = 28;
  if (title) {
    const titleSize = type === 'hero' ? '48px' : '36px';
    const h = heading(parentId, order, title, MARGIN, y, Math.min(760, CONTENT), titleSize);
    const tH = blockHeight(title, T_CONTENT, 30, 1.25);
    const mH = blockHeight(title, mW, 26, 1.25);
    h.responsiveStyles = {
      tablet: { left: `${T_MARGIN}px`, top: `${tY}px`, width: `${T_CONTENT}px`, height: `${tH}px`, fontSize: '30px' },
      mobile: { left: `${M_MARGIN}px`, top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '26px' },
    };
    push(h);
    y += blockHeight(title, Math.min(760, CONTENT), parseFloat(titleSize), 1.25) + 14;
    tY += tH + 12;
    mY += mH + 12;
  }
  if (sub) {
    const p = paragraph(parentId, order, sub, MARGIN, y, Math.min(680, CONTENT), '18px');
    const tH = blockHeight(sub, T_CONTENT, 16, 1.55);
    const mH = blockHeight(sub, mW, 15, 1.55);
    p.responsiveStyles = {
      tablet: { left: `${T_MARGIN}px`, top: `${tY}px`, width: `${T_CONTENT}px`, height: `${tH}px`, fontSize: '16px' },
      mobile: { left: `${M_MARGIN}px`, top: `${mY}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '15px' },
    };
    push(p);
    y += blockHeight(sub, Math.min(680, CONTENT), 18, 1.55) + 20;
    tY += tH + 16;
    mY += mH + 16;
  }

  const introBottom = y;
  const media = type === 'gallery' || type === 'logocloud' || type === 'team' || type === 'services' || type === 'blog' || type === 'testimonials';
  const avatar = type === 'team' || type === 'testimonials';
  const mediaHeight = avatar ? 96 : type === 'logocloud' ? 56 : 168;

  const cardStack = (card: Record<string, unknown>, w: number) => {
    const src = textOf(card.imageUrl || card.avatar || card.url || card.src);
    const cardTitle = textOf(card.title || card.name || card.question || card.client);
    const cardBody = textOf(card.description || card.quote || card.answer || card.excerpt || card.role || card.result);
    const features = asList(card.features).slice(0, 4).map((feature) => textOf(feature));
    const titleSize = type === 'pricing' ? 24 : 18;
    let height = 0;
    if (src && media) height += mediaHeight + 16;
    if (card.icon && !media) height += 44;
    if (cardTitle) height += blockHeight(cardTitle, w, titleSize, 1.25) + 8;
    if (card.price != null) height += blockHeight(`$${card.price}`, w, 32, 1.2) + 8;
    if (cardBody && type !== 'gallery' && type !== 'logocloud') height += blockHeight(cardBody, w, 15, 1.55) + 8;
    features.forEach((feature) => {
      height += blockHeight(feature, w, 14, 1.45) + 4;
    });
    return { src, cardTitle, cardBody, features, height: Math.max(height, 48) };
  };

  const stacks = cards.map((card) => cardStack(card, cellW));
  const tStacks = cards.map((card) => cardStack(card, tCellW));
  const mStacks = cards.map((card) => cardStack(card, mW));

  // Precompute tablet row tops and mobile sequential tops
  const tRowTops: number[] = [];
  let tCursor = Math.max(tY, 32) + (title || sub ? 12 : 0);
  for (let idx = 0; idx < tStacks.length; idx += tCols) {
    tRowTops.push(tCursor);
    const tRowH = Math.max(...tStacks.slice(idx, idx + tCols).map((entry) => entry.height));
    tCursor += tRowH + tGap;
  }

  const mCardTops: number[] = [];
  let mCursor = Math.max(mY, 28) + (title || sub ? 12 : 0);
  for (let idx = 0; idx < mStacks.length; idx++) {
    mCardTops.push(mCursor);
    mCursor += mStacks[idx].height + mGap;
  }

  let rowTop = Math.max(introBottom, 40) + (title || sub ? 12 : 0);
  for (let index = 0; index < stacks.length; index += cols) {
    const row = stacks.slice(index, index + cols);
    const rowHeight = Math.max(...row.map((entry) => entry.height));
    row.forEach((entry, column) => {
      const cardIndex = index + column;
      const x = MARGIN + column * (cellW + gap);
      let cy = rowTop;

      const tCol = cardIndex % tCols;
      const tRow = Math.floor(cardIndex / tCols);
      const tX = 32 + tCol * (tCellW + tGap);
      let tCy = tRowTops[tRow] ?? 32;

      const mX = 20;
      let mCy = mCardTops[cardIndex] ?? 28;

      if (entry.src && media) {
        const mediaW = avatar ? 96 : cellW;
        const tMediaW = avatar ? 96 : tCellW;
        const mMediaW = avatar ? 96 : mW;
        const imgEl = image(parentId, order, entry.src, x, cy, mediaW, entry.cardTitle || '', mediaHeight);
        imgEl.responsiveStyles = {
          tablet: { left: `${tX}px`, top: `${tCy}px`, width: `${tMediaW}px`, height: `${mediaHeight}px` },
          mobile: { left: `${mX}px`, top: `${mCy}px`, width: `${mMediaW}px`, height: `${mediaHeight}px` },
        };
        if (type === 'logocloud') {
          // WS-025: every logo gets the same box (logo height x LOGO_BOX_W), centred in its
          // cell, so a wide wordmark no longer fills a whole column while a square mark stays tiny.
          const logoH = Math.min(mediaHeight, Math.max(24, parseFloat(String(styles?.logoHeight || '')) || 40));
          const box = (cell: number) => Math.min(cell, LOGO_BOX_W);
          const boxTop = (top: number) => top + Math.round((mediaHeight - logoH) / 2);
          const boxLeft = (left: number, cell: number) => left + Math.round((cell - box(cell)) / 2);
          imgEl.styles = {
            ...imgEl.styles,
            left: `${boxLeft(x, mediaW)}px`,
            top: `${boxTop(cy)}px`,
            width: `${box(mediaW)}px`,
            height: `${logoH}px`,
            objectFit: 'contain',
            borderRadius: '0px',
            backgroundColor: 'transparent',
          };
          imgEl.properties = {
            ...(imgEl.properties || {}),
            freePosition: {
              ...((imgEl.properties?.freePosition as Record<string, unknown>) || {}),
              x: boxLeft(x, mediaW),
              y: boxTop(cy),
              width: box(mediaW),
              height: logoH,
            },
          };
          imgEl.responsiveStyles = {
            tablet: { left: `${boxLeft(tX, tMediaW)}px`, top: `${boxTop(tCy)}px`, width: `${box(tMediaW)}px`, height: `${logoH}px` },
            mobile: { left: `${boxLeft(mX, mMediaW)}px`, top: `${boxTop(mCy)}px`, width: `${box(mMediaW)}px`, height: `${logoH}px` },
          };
        }
        push(imgEl);
        cy += mediaHeight + 16;
        tCy += mediaHeight + 16;
        mCy += mediaHeight + 16;
      }
      if (!media && cards[cardIndex]?.icon) {
        const iconEl = icon(parentId, order, textOf(cards[cardIndex].icon), x, cy);
        iconEl.responsiveStyles = {
          tablet: { left: `${tX}px`, top: `${tCy}px`, width: '32px', height: '32px' },
          mobile: { left: `${mX}px`, top: `${mCy}px`, width: '32px', height: '32px' },
        };
        push(iconEl);
        cy += 44;
        tCy += 44;
        mCy += 44;
      }
      if (entry.cardTitle) {
        const size = type === 'pricing' ? 24 : 18;
        const h = heading(parentId, order, entry.cardTitle, x, cy, cellW, `${size}px`);
        const tH = blockHeight(entry.cardTitle, tCellW, size, 1.25);
        const mH = blockHeight(entry.cardTitle, mW, size, 1.25);
        h.responsiveStyles = {
          tablet: { left: `${tX}px`, top: `${tCy}px`, width: `${tCellW}px`, height: `${tH}px`, fontSize: `${size}px` },
          mobile: { left: `${mX}px`, top: `${mCy}px`, width: `${mW}px`, height: `${mH}px`, fontSize: `${size}px` },
        };
        push(h);
        cy += blockHeight(entry.cardTitle, cellW, size, 1.25) + 8;
        tCy += tH + 8;
        mCy += mH + 8;
      }
      if (cards[cardIndex]?.price != null) {
        const price = `$${cards[cardIndex].price}`;
        const h = heading(parentId, order, price, x, cy, cellW, '32px');
        const tH = blockHeight(price, tCellW, 32, 1.2);
        const mH = blockHeight(price, mW, 32, 1.2);
        h.responsiveStyles = {
          tablet: { left: `${tX}px`, top: `${tCy}px`, width: `${tCellW}px`, height: `${tH}px`, fontSize: '32px' },
          mobile: { left: `${mX}px`, top: `${mCy}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '32px' },
        };
        push(h);
        cy += blockHeight(price, cellW, 32, 1.2) + 8;
        tCy += tH + 8;
        mCy += mH + 8;
      }
      if (entry.cardBody && !(type === 'gallery' || type === 'logocloud')) {
        const p = paragraph(parentId, order, entry.cardBody, x, cy, cellW, '15px');
        const tH = blockHeight(entry.cardBody, tCellW, 15, 1.55);
        const mH = blockHeight(entry.cardBody, mW, 15, 1.55);
        p.responsiveStyles = {
          tablet: { left: `${tX}px`, top: `${tCy}px`, width: `${tCellW}px`, height: `${tH}px`, fontSize: '15px' },
          mobile: { left: `${mX}px`, top: `${mCy}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '15px' },
        };
        push(p);
        cy += blockHeight(entry.cardBody, cellW, 15, 1.55) + 8;
        tCy += tH + 8;
        mCy += mH + 8;
      }
      entry.features.forEach((feature) => {
        const p = paragraph(parentId, order, feature, x, cy, cellW, '14px');
        const tH = blockHeight(feature, tCellW, 14, 1.45);
        const mH = blockHeight(feature, mW, 14, 1.45);
        p.responsiveStyles = {
          tablet: { left: `${tX}px`, top: `${tCy}px`, width: `${tCellW}px`, height: `${tH}px`, fontSize: '14px' },
          mobile: { left: `${mX}px`, top: `${mCy}px`, width: `${mW}px`, height: `${mH}px`, fontSize: '14px' },
        };
        push(p);
        cy += blockHeight(feature, cellW, 14, 1.45) + 4;
        tCy += tH + 4;
        mCy += mH + 4;
      });
    });
    rowTop += rowHeight + gap;
  }

  return items;
}

export function needsPrebuiltExplode(section: { kind?: string; children?: unknown[] }): boolean {
  return section.kind !== 'canvas' && !(Array.isArray(section.children) && section.children.length > 0);
}

function createTwoColumnContainers(
  sectionId: string,
  content: Record<string, unknown>,
  styles: Record<string, unknown>
): CanvasContainer[] {
  const leftCol = (content.leftColumn as Record<string, unknown>) || {
    heading: 'Left Column',
    text: 'This is the left column content. You can add text, images, or any other content here.',
  };
  const rightCol = (content.rightColumn as Record<string, unknown>) || {
    heading: 'Right Column',
    text: 'This is the right column content. It mirrors the left column structure for complementary details.',
  };
  const rawGap = parseFloat(String(styles.gap || '32'));
  const gap = Number.isFinite(rawGap) && rawGap >= 12 && rawGap <= 96 ? rawGap : 32;
  const colWidth = Math.floor((CONTENT - gap) / 2);
  const topY = 48;
  const pad = 28;
  const innerW = Math.max(200, colWidth - pad * 2);
  const mobileInnerW = 358 - 40;

  const drafts = [
    { name: 'Left Column', role: 'left', badge: '01', data: leftCol },
    { name: 'Right Column', role: 'right', badge: '02', data: rightCol },
  ].map((col, idx) => {
    const containerId = uuidv4();
    const x = MARGIN + idx * (colWidth + gap);
    const items: CanvasElement[] = [];
    let order = 0;
    let y = pad;

    const eyebrow = paragraph(containerId, order++, col.badge, pad, y, 80, '12px');
    eyebrow.styles.fontWeight = '700';
    eyebrow.styles.letterSpacing = '0.18em';
    eyebrow.styles.color = '#e11d48';
    eyebrow.responsiveStyles = { mobile: { left: '20px', width: '80px' } };
    items.push(eyebrow);
    y += 32;

    const colHeading = textOf(col.data.heading || col.data.title || col.name);
    if (colHeading) {
      const h = heading(containerId, order++, colHeading, pad, y, innerW, '28px');
      h.responsiveStyles = { mobile: { left: '20px', width: `${mobileInnerW}px` } };
      items.push(h);
      y += blockHeight(colHeading, innerW, 28, 1.25) + 12;
    }

    const colText = textOf(col.data.text || col.data.description);
    if (colText) {
      const p = paragraph(containerId, order++, colText, pad, y, innerW, '15px');
      p.responsiveStyles = { mobile: { left: '20px', width: `${mobileInnerW}px` } };
      items.push(p);
      y += blockHeight(colText, innerW, 15, 1.55) + 16;
    }

    const colButton = textOf(col.data.buttonText);
    if (colButton) {
      const b = button(containerId, order++, colButton, pad, y);
      b.responsiveStyles = { mobile: { left: '20px' } };
      items.push(b);
      y += 56;
    }

    const contentHeight = Math.max(260, y + pad);
    return { containerId, name: col.name, role: col.role, x, items, contentHeight };
  });

  const sharedHeight = Math.max(...drafts.map((d) => d.contentHeight), 280);
  let mobileTop = 24;

  return drafts.map((draft, idx) => {
    const mTop = mobileTop;
    mobileTop += sharedHeight + 24;
    return {
      id: draft.containerId,
      type: 'container',
      parentId: sectionId,
      name: draft.name,
      order: idx,
      content: {},
      styles: {
        position: 'absolute',
        left: `${draft.x}px`,
        top: `${topY}px`,
        width: `${colWidth}px`,
        height: `${sharedHeight}px`,
        minHeight: `${sharedHeight}px`,
        padding: `${pad}px`,
        backgroundColor: '#f8fafc',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: '#e2e8f0',
        borderRadius: '16px',
      },
      responsiveStyles: {
        mobile: {
          left: '16px',
          top: `${mTop}px`,
          width: '358px',
        },
      },
      properties: {
        placement: 'absolute',
        columnRole: draft.role,
        freePosition: {
          x: draft.x,
          y: topY,
          width: colWidth,
          height: sharedHeight,
          zIndex: 1,
        },
      },
      visibility: { ...DEFAULT_VISIBILITY },
      children: draft.items,
    } satisfies CanvasContainer;
  });
}

export function explodePrebuiltSection(raw: Record<string, unknown>, pageId: string, order: number): CanvasSection {
  const id = String(raw.id || uuidv4());
  const type = String(raw.type || 'section');
  const styles = { ...((raw.styles as CanvasSection['styles']) || {}) };
  const content = (raw.content as Record<string, unknown>) || {};
  const isTwoColumn = type === 'layout' && Boolean(content.leftColumn || content.rightColumn);
  const children: CanvasContainer[] = isTwoColumn
    ? createTwoColumnContainers(id, content, styles as Record<string, unknown>)
    : [
        (() => {
          const container = slideContainer(id, `${MIN_SECTION_HEIGHT}px`);
          container.children = withReadableTextColors(
            explodeContent(type, content, container.id, styles as Record<string, unknown>, raw.variant),
            styles as Record<string, unknown>
          ).map((element, index) => ({
            ...element,
            parentId: container.id,
            order: index,
          }));
          const needed = childrenBottom(container.children);
          container.styles.minHeight = `${Math.max(MIN_SECTION_HEIGHT, Math.round(needed + 40))}px`;
          return container;
        })(),
      ];

  const desktopNeeded = isTwoColumn
    ? Math.max(
        MIN_SECTION_HEIGHT,
        ...children.map((col) => {
          const top = parseFloat(String(col.styles.top || '0')) || 0;
          const h = parseFloat(String(col.styles.height || col.styles.minHeight || '280')) || 280;
          return Math.round(top + h + 40);
        })
      )
    : Math.max(MIN_SECTION_HEIGHT, Math.round(childrenBottom(children[0]?.children || []) + 48));
  const minHeight = `${desktopNeeded}px`;

  const responsiveHeightFor = (bp: 'tablet' | 'mobile'): number => {
    const items = children.flatMap((c) => c.children || []);
    return items.reduce((max, el) => {
      const ov = el.responsiveStyles?.[bp];
      if (!ov) return max;
      const top = parseFloat(String(ov.top || '0')) || 0;
      const h = parseFloat(String(ov.height || ov.minHeight || '64')) || 64;
      return Math.max(max, Math.round(top + h + 40));
    }, 0);
  };

  const tabletMinH = responsiveHeightFor('tablet');
  const mobileMinH = responsiveHeightFor('mobile');
  const rawResponsive = (raw.responsiveStyles as CanvasSection['responsiveStyles']) || {};
  const mergedResponsive: CanvasSection['responsiveStyles'] = {
    ...rawResponsive,
    ...(tabletMinH > 0 ? { tablet: { ...rawResponsive.tablet, minHeight: `${Math.max(MIN_SECTION_HEIGHT, tabletMinH)}px` } } : {}),
    ...(mobileMinH > 0 ? { mobile: { ...rawResponsive.mobile, minHeight: `${Math.max(MIN_SECTION_HEIGHT, mobileMinH)}px` } } : {}),
  };

  if (!isTwoColumn && children[0]) {
    children[0].responsiveStyles = {
      ...children[0].responsiveStyles,
      ...(tabletMinH > 0 ? { tablet: { ...children[0].responsiveStyles?.tablet, minHeight: `${Math.max(MIN_SECTION_HEIGHT, tabletMinH)}px` } } : {}),
      ...(mobileMinH > 0 ? { mobile: { ...children[0].responsiveStyles?.mobile, minHeight: `${Math.max(MIN_SECTION_HEIGHT, mobileMinH)}px` } } : {}),
    };
  }

  const section: CanvasSection = {
    id,
    type,
    kind: 'canvas',
    parentId: pageId,
    name: String(raw.name || type),
    order,
    visible: raw.visible !== false,
    locked: Boolean(raw.locked),
    content: {},
    styles: {
      ...styles,
      position: 'relative',
      width: '100%',
      minHeight,
      backgroundColor: (() => {
        const rawBg = String(styles.backgroundColor || '');
        const isGrad = rawBg.startsWith('linear') || rawBg.startsWith('radial');
        if (!isGrad && rawBg) return rawBg;
        if (styles.backgroundGradient) return '#0f172a';
        return '#ffffff';
      })(),
      backgroundGradient: String(styles.backgroundGradient || (styles.backgroundColor && String(styles.backgroundColor).startsWith('linear') ? styles.backgroundColor : '')),
    },
    responsiveStyles: mergedResponsive,
    properties: { ...((raw.properties as Record<string, unknown>) || {}), explodedFrom: type },
    visibility: (raw.visibility as CanvasSection['visibility']) || { ...DEFAULT_VISIBILITY },
    children,
    components: [],
    variant: raw.variant as string | undefined,
  };
  return growSurfacesToFit([section])[0];
}

export function explodePrebuiltSections(sections: CanvasSection[], pageId: string): CanvasSection[] | null {
  let changed = false;
  const next = sections.map((section, index) => {
    if (!needsPrebuiltExplode(section)) return section;
    changed = true;
    return explodePrebuiltSection(section as unknown as Record<string, unknown>, pageId, index);
  });
  return changed ? growSurfacesToFit(next) : null;
}
