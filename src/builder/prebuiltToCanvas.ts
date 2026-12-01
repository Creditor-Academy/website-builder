import { v4 as uuidv4 } from 'uuid';
import {
  createButtonElement,
  createFormElement,
  createHeadingElement,
  createIconElement,
  createImageElement,
  createParagraphElement,
  createVideoElement,
} from './defaults';
import { growSurfacesToFit, withFreePlacement } from './freeMove';
import { DEFAULT_VISIBILITY, type CanvasContainer, type CanvasElement, type CanvasSection } from './types';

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
const CONTENT = 1184;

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

function image(parentId: string, order: number, src: string, x: number, y: number, width = 480, alt = 'Image', height = 300): CanvasElement {
  const element = createImageElement(parentId, order);
  element.content = { src, alt };
  return finish(element, x, y, { width: `${width}px`, height: `${height}px`, borderRadius: '16px', objectFit: 'cover' });
}

function button(parentId: string, order: number, label: string, x: number, y: number): CanvasElement {
  const element = createButtonElement(parentId, order);
  element.content = { ...element.content, label };
  return finish(element, x, y, { width: '180px' });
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

function explodeContent(type: string, content: Record<string, unknown>, parentId: string, styles?: Record<string, unknown>): CanvasElement[] {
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
    const y = placeIntro(textW, textW);
    if (content.ctaText) push(button(parentId, order, textOf(content.ctaText), MARGIN, y));
    if (content.ctaSecondaryText) push(button(parentId, order, textOf(content.ctaSecondaryText), MARGIN + 196, y));
    const mediaH = Math.max(320, y + 56 - 40);
    if (content.imageUrl) push(image(parentId, order, textOf(content.imageUrl), imageX, 40, imageW, 'Hero image', mediaH));
    else if (content.videoUrl) {
      const video = createVideoElement(parentId, order);
      video.content = { url: textOf(content.videoUrl), provider: 'youtube' };
      push(finish(video, imageX, 40, { width: `${imageW}px`, height: `${mediaH}px`, minHeight: `${mediaH}px` }));
    }
    return items;
  }

  if (type === 'cta') {
    const y = placeIntro(760, 640);
    if (content.ctaText) push(button(parentId, order, textOf(content.ctaText), MARGIN, y));
    if (content.ctaSecondaryText) push(button(parentId, order, textOf(content.ctaSecondaryText), MARGIN + 196, y));
    return items;
  }

  if (type === 'about') {
    const textW = 540;
    const imageX = MARGIN + textW + 40;
    const imageW = CONTENT - textW - 40;
    let y = 40;
    let tY = 32;
    let mY = 24;
    const tTextW = 356;
    const tImageX = 412;
    const tImageW = 324;
    const mW = 350;

    if (content.badge) {
      const badge = textOf(content.badge);
      const badgeEl = paragraph(parentId, order, badge, MARGIN, y, 240, '13px');
      badgeEl.responsiveStyles = {
        tablet: { left: '32px', top: `${tY}px`, width: '220px', height: `${blockHeight(badge, 220, 13, 1.4)}px` },
        mobile: { left: '20px', top: `${mY}px`, width: '200px', height: `${blockHeight(badge, 200, 13, 1.4)}px` },
      };
      push(badgeEl);
      y += blockHeight(badge, 240, 13, 1.4) + 12;
      tY += blockHeight(badge, 220, 13, 1.4) + 10;
      mY += blockHeight(badge, 200, 13, 1.4) + 10;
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
      const tGap = 24;
      const tCellW = Math.floor((704 - tGap) / tCols);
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

      columns.forEach((col, index) => {
        const x = MARGIN + index * (cellW + gap);
        let colY = startY;
        const eyebrow = paragraph(parentId, order, col.label, x, colY, 80, '12px');
        eyebrow.styles.fontWeight = '700';
        eyebrow.styles.letterSpacing = '0.18em';
        eyebrow.styles.color = '#e11d48';
        push(eyebrow);
        colY += 32;

        const colHeading = textOf(col.data?.heading || col.data?.title);
        if (colHeading) {
          push(heading(parentId, order, colHeading, x, colY, cellW, '30px'));
          colY += blockHeight(colHeading, cellW, 30, 1.25) + 12;
        }

        const colText = textOf(col.data?.text || col.data?.description);
        if (colText) {
          push(paragraph(parentId, order, colText, x, colY, cellW, '16px'));
          colY += blockHeight(colText, cellW, 16, 1.55) + 16;
        }

        const colButton = textOf(col.data?.buttonText);
        if (colButton) {
          push(button(parentId, order, colButton, x, colY));
        }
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

    let y = 56;
    if (layoutHeading) {
      push(heading(parentId, order, layoutHeading, textX, y, textW, '36px'));
      y += blockHeight(layoutHeading, textW, 36, 1.25) + 14;
    }
    if (layoutText) {
      push(paragraph(parentId, order, layoutText, textX, y, textW, '18px'));
      y += blockHeight(layoutText, textW, 18, 1.55) + 20;
    }
    if (content.buttonText) {
      push(button(parentId, order, textOf(content.buttonText), textX, y));
    }
    if (hasImage) {
      const mediaH = Math.max(300, y - 56 + 40);
      push(image(parentId, order, textOf(content.imageUrl), imageX, 56, imageW, textOf(content.imageAlt, 'Layout image'), mediaH));
    }
    return items;
  }

  if (type === 'contact') {
    let y = placeIntro(500, 480);
    const details = [content.email, content.phone, content.address].map((value) => textOf(value)).filter(Boolean);
    details.forEach((line) => {
      push(paragraph(parentId, order, line, MARGIN, y, 460, '16px'));
      y += blockHeight(line, 460, 16, 1.55) + 8;
    });
    const form = createFormElement(parentId, order);
    push(finish(form, MARGIN + 540, 40, { width: `${CONTENT - 540}px`, height: '420px' }));
    return items;
  }

  if (type === 'stats') {
    const stats = asList(content.stats);
    const cols = Math.max(1, Math.min(4, stats.length || 1));
    const gap = 24;
    const cellW = columnWidth(cols, gap);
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
      const value = `${textOf(stat.value)}${textOf(stat.suffix)}`;
      const h = heading(parentId, order, value, x, y, cellW, '40px');
      h.styles.color = valColor;
      if (fontFamily) {
        h.styles.fontFamily = fontFamily;
      }
      push(h);
      const p = paragraph(parentId, order, textOf(stat.label), x, y + blockHeight(value, cellW, 40, 1.2) + 8, cellW, '16px');
      p.styles.color = lblColor;
      if (fontFamily) {
        p.styles.fontFamily = fontFamily;
      }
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
  const introBottom = placeIntro(Math.min(760, CONTENT), Math.min(680, CONTENT));
  const media = type === 'gallery' || type === 'logocloud' || type === 'team' || type === 'services' || type === 'blog' || type === 'testimonials';
  const avatar = type === 'team' || type === 'testimonials';
  const mediaHeight = avatar ? 96 : type === 'logocloud' ? 56 : 168;

  const cardStack = (card: Record<string, unknown>) => {
    const src = textOf(card.imageUrl || card.avatar || card.url || card.src);
    const cardTitle = textOf(card.title || card.name || card.question || card.client);
    const cardBody = textOf(card.description || card.quote || card.answer || card.excerpt || card.role || card.result);
    const features = asList(card.features).slice(0, 4).map((feature) => textOf(feature));
    const titleSize = type === 'pricing' ? 24 : 18;
    let height = 0;
    if (src && media) height += mediaHeight + 16;
    if (card.icon && !media) height += 44;
    if (cardTitle) height += blockHeight(cardTitle, cellW, titleSize, 1.25) + 8;
    if (card.price != null) height += blockHeight(`$${card.price}`, cellW, 32, 1.2) + 8;
    if (cardBody && type !== 'gallery' && type !== 'logocloud') height += blockHeight(cardBody, cellW, 15, 1.55) + 8;
    features.forEach((feature) => {
      height += blockHeight(feature, cellW, 14, 1.45) + 4;
    });
    return { src, cardTitle, cardBody, features, height: Math.max(height, 48) };
  };

  const stacks = cards.map(cardStack);
  let rowTop = Math.max(introBottom, 40) + (title || sub ? 12 : 0);
  for (let index = 0; index < stacks.length; index += cols) {
    const row = stacks.slice(index, index + cols);
    const rowHeight = Math.max(...row.map((entry) => entry.height));
    row.forEach((entry, column) => {
      const x = MARGIN + column * (cellW + gap);
      let y = rowTop;
      if (entry.src && media) {
        const mediaW = avatar ? 96 : cellW;
        push(image(parentId, order, entry.src, x, y, mediaW, entry.cardTitle || 'Image', mediaHeight));
        y += mediaHeight + 16;
      }
      if (!media && cards[index + column]?.icon) {
        push(icon(parentId, order, textOf(cards[index + column].icon), x, y));
        y += 44;
      }
      if (entry.cardTitle) {
        const size = type === 'pricing' ? 24 : 18;
        push(heading(parentId, order, entry.cardTitle, x, y, cellW, `${size}px`));
        y += blockHeight(entry.cardTitle, cellW, size, 1.25) + 8;
      }
      if (cards[index + column]?.price != null) {
        const price = `$${cards[index + column].price}`;
        push(heading(parentId, order, price, x, y, cellW, '32px'));
        y += blockHeight(price, cellW, 32, 1.2) + 8;
      }
      if (entry.cardBody && !(type === 'gallery' || type === 'logocloud')) {
        push(paragraph(parentId, order, entry.cardBody, x, y, cellW, '15px'));
        y += blockHeight(entry.cardBody, cellW, 15, 1.55) + 8;
      }
      entry.features.forEach((feature) => {
        push(paragraph(parentId, order, feature, x, y, cellW, '14px'));
        y += blockHeight(feature, cellW, 14, 1.45) + 4;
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
  const minHeight = String(styles.minHeight || '800px');
  const content = (raw.content as Record<string, unknown>) || {};
  const isTwoColumn = type === 'layout' && Boolean(content.leftColumn || content.rightColumn);
  const children: CanvasContainer[] = isTwoColumn
    ? createTwoColumnContainers(id, content, styles as Record<string, unknown>)
    : [
        (() => {
          const container = slideContainer(id, minHeight);
          container.children = explodeContent(type, content, container.id, styles as Record<string, unknown>).map((element, index) => ({
            ...element,
            parentId: container.id,
            order: index,
          }));
          return container;
        })(),
      ];

  const responsiveHeightFor = (bp: 'tablet' | 'mobile'): number => {
    const items = children.flatMap((c) => c.children || []);
    return items.reduce((max, el) => {
      const ov = el.responsiveStyles?.[bp];
      if (!ov) return max;
      const top = parseFloat(String(ov.top || '0')) || 0;
      const h = parseFloat(String(ov.height || ov.minHeight || '64')) || 64;
      return Math.max(max, top + h + 48);
    }, 0);
  };

  const tabletMinH = responsiveHeightFor('tablet');
  const mobileMinH = responsiveHeightFor('mobile');
  const rawResponsive = (raw.responsiveStyles as CanvasSection['responsiveStyles']) || {};
  const mergedResponsive: CanvasSection['responsiveStyles'] = {
    ...rawResponsive,
    ...(tabletMinH > 800 ? { tablet: { ...rawResponsive.tablet, minHeight: `${Math.round(tabletMinH)}px` } } : {}),
    ...(mobileMinH > 800 ? { mobile: { ...rawResponsive.mobile, minHeight: `${Math.round(mobileMinH)}px` } } : {}),
  };

  if (!isTwoColumn && children[0]) {
    children[0].responsiveStyles = {
      ...children[0].responsiveStyles,
      ...(tabletMinH > 800 ? { tablet: { ...children[0].responsiveStyles?.tablet, minHeight: `${Math.round(tabletMinH)}px` } } : {}),
      ...(mobileMinH > 800 ? { mobile: { ...children[0].responsiveStyles?.mobile, minHeight: `${Math.round(mobileMinH)}px` } } : {}),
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
