import { describe, expect, it } from 'vitest';
import {
  computeCanvasSectionMinHeight,
  MIN_SECTION_HEIGHT,
  resolveResponsiveContainerLayout,
} from './freeMove';
import { explodePrebuiltSection } from './prebuiltToCanvas';
import { DEFAULT_VISIBILITY, DEVICE_WIDTHS, type CanvasElement } from './types';

function makeElement(
  id: string,
  type: CanvasElement['type'],
  styles: CanvasElement['styles'],
  content: Record<string, unknown> = {},
  responsiveStyles: CanvasElement['responsiveStyles'] = {}
): CanvasElement {
  return {
    id,
    type,
    parentId: 'container-1',
    name: id,
    order: 0,
    content,
    styles: {
      position: 'absolute',
      ...styles,
    },
    responsiveStyles,
    properties: {
      placement: 'absolute',
      freePosition: {
        x: parseFloat(String(styles.left || 0)) || 0,
        y: parseFloat(String(styles.top || 0)) || 0,
        width: parseFloat(String(styles.width || 0)) || undefined,
        height: parseFloat(String(styles.height || 0)) || undefined,
      },
    },
    visibility: { ...DEFAULT_VISIBILITY },
  };
}

describe('resolveResponsiveContainerLayout', () => {
  it('returns empty overrides and 0 requiredHeight on desktop', () => {
    const heading = makeElement('h1', 'text', { left: '48px', top: '40px', width: '540px', height: '80px' }, { text: 'Hello' });
    const result = resolveResponsiveContainerLayout([heading], 'desktop');
    expect(result.byId).toEqual({});
    expect(result.requiredHeight).toBe(0);
  });

  it('stacks 2-column desktop elements sequentially on mobile without overlapping and fits within DEVICE_WIDTHS.mobile', () => {
    const leftTitle = makeElement(
      'left-title',
      'text',
      { left: '48px', top: '40px', width: '540px', height: '72px', fontSize: '40px' },
      { text: 'Build websites faster' }
    );
    const leftBody = makeElement(
      'left-body',
      'text',
      { left: '48px', top: '140px', width: '520px', height: '64px', fontSize: '18px' },
      { text: 'Responsive canvas layout that adapts cleanly to small screens.' }
    );
    const rightImage = makeElement(
      'right-img',
      'image',
      { left: '636px', top: '40px', width: '560px', height: '320px' },
      { src: 'https://example.com/hero.jpg', alt: 'Hero' }
    );

    const { byId, requiredHeight } = resolveResponsiveContainerLayout([rightImage, leftBody, leftTitle], 'mobile');
    const maxMobileContentW = DEVICE_WIDTHS.mobile - 40;

    expect(byId['left-title'].width).toBeLessThanOrEqual(maxMobileContentW);
    expect(byId['left-body'].width).toBeLessThanOrEqual(maxMobileContentW);
    expect(byId['right-img'].width).toBeLessThanOrEqual(maxMobileContentW);

    // Left column items should precede the right column image vertically
    expect(byId['left-title'].top).toBeLessThan(byId['left-body'].top);
    expect(byId['left-body'].top + byId['left-body'].height).toBeLessThanOrEqual(byId['right-img'].top);
    expect(requiredHeight).toBeGreaterThanOrEqual(byId['right-img'].top + byId['right-img'].height);
  });

  it('prevents buttons from being squashed narrower than readable label width on mobile', () => {
    const btn = makeElement(
      'cta-btn',
      'button',
      { left: '48px', top: '200px', width: '60px', height: '44px', fontSize: '15px' },
      { label: 'Start Free Trial' }
    );

    const { byId } = resolveResponsiveContainerLayout([btn], 'mobile');
    const maxMobileContentW = DEVICE_WIDTHS.mobile - 40;
    expect(byId['cta-btn'].width).toBeGreaterThanOrEqual(128);
    expect(byId['cta-btn'].width).toBeLessThanOrEqual(maxMobileContentW);
    expect(byId['cta-btn'].height).toBeGreaterThanOrEqual(44);
  });

  it('clamps tablet elements within DEVICE_WIDTHS.tablet gutters', () => {
    const wideBox = makeElement(
      'wide',
      'image',
      { left: '600px', top: '40px', width: '560px', height: '240px' },
      { src: 'https://example.com/pic.jpg' }
    );

    const { byId } = resolveResponsiveContainerLayout([wideBox], 'tablet');
    const maxTabletContentW = DEVICE_WIDTHS.tablet - 64;
    expect(byId['wide'].width).toBeLessThanOrEqual(maxTabletContentW);
    expect(byId['wide'].left + byId['wide'].width).toBeLessThanOrEqual(DEVICE_WIDTHS.tablet - 32);
  });
});

describe('hero minHeight calculation', () => {
  it('computes desktop, tablet, and mobile minHeights for exploded hero sections from DEVICE_WIDTHS', () => {
    const heroSection = explodePrebuiltSection(
      {
        id: 'hero-1',
        type: 'hero',
        name: 'Hero',
        order: 0,
        content: {
          headline: 'Launch Your Institution Website in Minutes',
          subheadline: 'Design, customize, and publish responsive pages without writing a single line of code.',
          ctaText: 'Get Started Free',
          ctaSecondaryText: 'Book a Demo',
          imageUrl: 'https://example.com/hero.png',
        },
        styles: {},
      },
      'page-1',
      0
    );

    const desktopMinH = parseFloat(String(heroSection.styles.minHeight || '0'));
    const tabletMinH = parseFloat(String(heroSection.responsiveStyles?.tablet?.minHeight || '0'));
    const mobileMinH = parseFloat(String(heroSection.responsiveStyles?.mobile?.minHeight || '0'));

    expect(desktopMinH).toBeGreaterThanOrEqual(MIN_SECTION_HEIGHT);
    expect(tabletMinH).toBeGreaterThanOrEqual(MIN_SECTION_HEIGHT);
    expect(mobileMinH).toBeGreaterThanOrEqual(MIN_SECTION_HEIGHT);

    // Every exploded child must fit inside its device width and section minHeight
    const children = heroSection.children.flatMap((c) => c.children || []);
    expect(children.length).toBeGreaterThanOrEqual(4);
    for (const el of children) {
      const m = el.responsiveStyles?.mobile;
      if (m) {
        const mLeft = parseFloat(String(m.left || '0'));
        const mWidth = parseFloat(String(m.width || '0'));
        const mTop = parseFloat(String(m.top || '0'));
        const mHeight = parseFloat(String(m.height || '0'));
        expect(mLeft + mWidth).toBeLessThanOrEqual(DEVICE_WIDTHS.mobile - 20);
        expect(mTop + mHeight).toBeLessThanOrEqual(mobileMinH);
      }
      const t = el.responsiveStyles?.tablet;
      if (t) {
        const tLeft = parseFloat(String(t.left || '0'));
        const tWidth = parseFloat(String(t.width || '0'));
        const tTop = parseFloat(String(t.top || '0'));
        const tHeight = parseFloat(String(t.height || '0'));
        expect(tLeft + tWidth).toBeLessThanOrEqual(DEVICE_WIDTHS.tablet - 32);
        expect(tTop + tHeight).toBeLessThanOrEqual(tabletMinH);
      }
    }
  });

  it('computeCanvasSectionMinHeight respects baseMinH, requiredMinH, and MIN_SECTION_HEIGHT', () => {
    expect(computeCanvasSectionMinHeight(100, 120)).toBe(MIN_SECTION_HEIGHT);
    expect(computeCanvasSectionMinHeight(520, 420)).toBe(520);
    expect(computeCanvasSectionMinHeight(420, 680)).toBe(680);
  });

  it('renders Business Pro hero eyebrow/stats and keeps About badge clear of heading', () => {
    const hero = explodePrebuiltSection(
      {
        id: 'bp-hero',
        type: 'hero',
        styles: { backgroundColor: '#0f172a' },
        content: {
          eyebrowText: 'Strategic Excellence Since 2010',
          headline: 'Transform Your Business into an Industry Leader',
          subheadline: 'We partner with ambitious enterprises.',
          ctaText: 'Start Your Transformation',
          ctaSecondaryText: 'Watch Our Story',
          stats: [
            { value: '500+', label: 'Global Clients' },
            { value: '$2.5B', label: 'Revenue Generated' },
          ],
        },
      },
      'page-1',
      0,
    );
    const heroChildren = hero.children.flatMap((c) => c.children || []);
    expect(heroChildren.some((el) => String(el.content?.text || '').includes('Strategic Excellence'))).toBe(true);
    expect(heroChildren.some((el) => String(el.content?.text || '').includes('500+'))).toBe(true);

    const about = explodePrebuiltSection(
      {
        id: 'bp-about',
        type: 'about',
        content: {
          badge: 'About Elevate',
          headline: 'Pioneering Business Excellence for Over a Decade',
          description: 'Helping teams scale.',
        },
      },
      'page-1',
      1,
    );
    const aboutTexts = about.children.flatMap((c) => c.children || []).filter((el) => el.type === 'text');
    const badgeTop = parseFloat(String(aboutTexts[0]?.styles?.top || '0'));
    const badgeHeight = parseFloat(String(aboutTexts[0]?.styles?.height || '0'));
    const headingTop = parseFloat(String(aboutTexts[1]?.styles?.top || '0'));
    expect(headingTop).toBeGreaterThanOrEqual(badgeTop + badgeHeight + 16);
  });

  it('does not misparse percentage widths as 100px or squash padded buttons on mobile', () => {
    const pctHeading = makeElement(
      'pct-heading',
      'text',
      { left: '20px', top: '20px', width: '100%', fontSize: '36px', padding: '12px 0' },
      { tag: 'h1', text: 'Build Modern Websites Without Writing Code' },
    );
    const paddedBtn = makeElement(
      'padded-btn',
      'button',
      { left: '20px', top: '120px', width: '50%', height: '48px', fontSize: '15px', padding: '14px 36px' },
      { label: 'Get Started Free' },
    );

    const { byId } = resolveResponsiveContainerLayout([pctHeading, paddedBtn], 'mobile');
    const maxMobileContentW = DEVICE_WIDTHS.mobile - 40;

    expect(byId['pct-heading'].width).toBe(maxMobileContentW);
    expect(byId['padded-btn'].width).toBeGreaterThanOrEqual(220);
    expect(byId['padded-btn'].width).toBeLessThanOrEqual(maxMobileContentW);
    expect(byId['padded-btn'].styles.wordBreak).toBe('normal');
    expect(byId['pct-heading'].top + byId['pct-heading'].height).toBeLessThanOrEqual(byId['padded-btn'].top);
  });
});
