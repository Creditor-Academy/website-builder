import { describe, expect, it } from 'vitest';
import {
  createDefaultAboutSection,
  createDefaultFeaturesSection,
  createDefaultHeroSection,
  createDefaultTwoColumnSection,
} from '@/lib/defaultPageData';
import { PREBUILT_CATALOG } from './catalog';
import { explodePrebuiltSection, needsPrebuiltExplode } from './prebuiltToCanvas';
import { addElementToPage } from './documentOps';

function boxes(section: ReturnType<typeof explodePrebuiltSection>) {
  return section.children[0].children.map((element) => {
    const x = parseFloat(String(element.styles.left || 0));
    const y = parseFloat(String(element.styles.top || 0));
    const width = parseFloat(String(element.styles.width || 0));
    const height = parseFloat(String(element.styles.height || 0));
    return { text: String(element.content.text || element.content.label || ''), x, y, right: x + width, bottom: y + height };
  });
}

function overlaps(a: { x: number; y: number; right: number; bottom: number }, b: { x: number; y: number; right: number; bottom: number }) {
  return a.x < b.right - 4 && b.x < a.right - 4 && a.y < b.bottom - 4 && b.y < a.bottom - 4;
}

describe('prebuilt to canvas', () => {
  it('turns a hero section into movable heading, buttons, and image', () => {
    const hero = createDefaultHeroSection();
    const section = explodePrebuiltSection(hero, 'page-1', 0);
    expect(section.kind).toBe('canvas');
    expect(needsPrebuiltExplode(section)).toBe(false);
    const types = section.children[0].children.map((element) => element.type);
    expect(types).toContain('text');
    expect(types).toContain('button');
    expect(types).toContain('image');
    expect(section.children[0].children.every((element) => element.styles.position === 'absolute')).toBe(true);
  });

  it('turns feature cards into separate movable items', () => {
    const features = createDefaultFeaturesSection();
    const section = explodePrebuiltSection(features, 'page-1', 1);
    expect(section.children[0].children.length).toBeGreaterThan(6);
    const bottoms = section.children[0].children.map((element) => {
      const top = parseFloat(String(element.styles.top || 0));
      const height = parseFloat(String(element.styles.height || element.styles.minHeight || 64));
      return top + height;
    });
    expect(parseFloat(String(section.styles.minHeight))).toBeGreaterThanOrEqual(Math.max(...bottoms));
    const placed = boxes(section);
    const title = placed.find((box) => box.text === 'Drag & Drop Builder');
    const body = placed.find((box) => box.text.startsWith('Intuitive drag and drop'));
    expect(title && body && overlaps(title, body)).toBe(false);
  });

  it('keeps the about headline beside the image and values below both', () => {
    const section = explodePrebuiltSection(createDefaultAboutSection(), 'page-1', 0);
    const placed = boxes(section);
    const headline = placed.find((box) => box.text.startsWith('We Build Digital Experiences'));
    const image = section.children[0].children.find((element) => element.type === 'image');
    const imageBox = {
      x: parseFloat(String(image?.styles.left || 0)),
      y: parseFloat(String(image?.styles.top || 0)),
      right: parseFloat(String(image?.styles.left || 0)) + parseFloat(String(image?.styles.width || 0)),
      bottom: parseFloat(String(image?.styles.top || 0)) + parseFloat(String(image?.styles.height || 0)),
    };
    expect(headline && overlaps(headline, imageBox)).toBe(false);
    const mission = placed.find((box) => box.text === 'Our Mission');
    const missionBody = placed.find((box) => box.text.startsWith('Empowering everyone'));
    expect(mission && missionBody && overlaps(mission, missionBody)).toBe(false);
    expect(mission && mission.y).toBeGreaterThan(imageBox.bottom - 4);
  });

  it('keeps text readable when a dark template section is opened for editing (WS-NEW-18, B4, B5)', () => {
    const colorsOf = (styles: Record<string, unknown>) => {
      const section = explodePrebuiltSection(
        {
          id: 'contrast-test',
          type: 'text',
          name: 'Text',
          styles,
          content: { title: 'Dark heading', description: 'Dark paragraph' },
        },
        'page-1',
        0
      );
      const elements = section.children[0].children;
      return [
        elements.find((el) => el.content.text === 'Dark heading')?.styles.color,
        elements.find((el) => el.content.text === 'Dark paragraph')?.styles.color,
      ];
    };

    expect(colorsOf({ backgroundColor: '#0f172a' })).toEqual(['#ffffff', '#e2e8f0']);
    expect(colorsOf({ backgroundColor: '#0f172a', headingColor: '#fef3c7', paragraphColor: '#cbd5e1' })).toEqual([
      '#fef3c7',
      '#cbd5e1',
    ]);
    // A section colour that would be dark on dark is not used.
    expect(colorsOf({ backgroundColor: '#0f172a', headingColor: '#111827' })[0]).toBe('#ffffff');
    // Light sections stay as they were.
    expect(colorsOf({ backgroundColor: '#ffffff' })).toEqual(['#0f172a', '#475569']);
  });

  it('opens a newsletter section as an email sign-up, not a contact form (WS-NEW-10)', () => {
    const section = explodePrebuiltSection(
      {
        id: 'newsletter-test',
        type: 'contact',
        name: 'Newsletter',
        styles: {},
        content: { variant: 'newsletter', title: 'Stay in touch', buttonText: 'Join', email: 'hi@example.com' },
      },
      'page-1',
      0
    );
    const form = section.children[0].children.find((el) => el.type === 'form');
    const fields = form?.content.fields as Array<{ type: string; required: boolean }>;
    expect(fields.map((field) => field.type)).toEqual(['email']);
    expect(fields[0].required).toBe(true);
    expect(form?.content.submitLabel).toBe('Join');
  });

  it('turns stats section into canvas elements preserving color and typography', () => {
    const statsSection = {
      id: 'stats-test',
      type: 'stats',
      name: 'Stats',
      styles: {
        headingColor: '#10b981',
        paragraphColor: '#64748b',
        fontFamily: 'Montserrat',
      },
      content: {
        stats: [
          { value: '100', suffix: 'K+', label: 'Happy Users' },
          { value: '99.9', suffix: '%', label: 'Uptime' },
        ],
      },
    };
    const section = explodePrebuiltSection(statsSection, 'page-1', 0);
    const elements = section.children[0].children;
    expect(elements.length).toBe(4); // 2 headings + 2 paragraphs
    const headingEl = elements.find((el) => el.content.text === '100K+');
    expect(headingEl).toBeDefined();
    expect(headingEl?.styles.color).toBe('#10b981');
    expect(headingEl?.styles.fontFamily).toBe('Montserrat');

    const labelEl = elements.find((el) => el.content.text === 'Happy Users');
    expect(labelEl).toBeDefined();
    expect(labelEl?.styles.color).toBe('#64748b');
    expect(labelEl?.styles.fontFamily).toBe('Montserrat');
  });

  it('produces workable side-by-side containers for Two column distinct from About', () => {
    const aboutEntry = PREBUILT_CATALOG.find((item) => item.id === 'about');
    const twoColEntry = PREBUILT_CATALOG.find((item) => item.name === 'Two column');
    expect(aboutEntry).toBeDefined();
    expect(twoColEntry).toBeDefined();

    const aboutRaw = aboutEntry!.createPrebuilt!();
    const twoColRaw = twoColEntry!.createPrebuilt!();
    expect(aboutRaw.type).toBe('about');
    expect(twoColRaw.type).toBe('layout');
    expect(twoColRaw.variant).toBe('two-column');

    const section = explodePrebuiltSection(createDefaultTwoColumnSection(), 'page-1', 0);
    expect(section.children.length).toBe(2);

    const [leftCol, rightCol] = section.children;
    expect(leftCol.name).toBe('Left Column');
    expect(rightCol.name).toBe('Right Column');
    expect(leftCol.properties.columnRole).toBe('left');
    expect(rightCol.properties.columnRole).toBe('right');

    const leftX = parseFloat(String(leftCol.styles.left || 0));
    const leftW = parseFloat(String(leftCol.styles.width || 0));
    const rightX = parseFloat(String(rightCol.styles.left || 0));
    expect(rightX).toBeGreaterThan(leftX + leftW);

    // Responsive mobile stacking overrides
    expect(parseFloat(String(rightCol.responsiveStyles?.mobile?.top || 0))).toBeGreaterThan(
      parseFloat(String(leftCol.responsiveStyles?.mobile?.top || 0))
    );

    const leftHeading = leftCol.children.find((el) => el.content.text === 'Left Column');
    const rightHeading = rightCol.children.find((el) => el.content.text === 'Right Column');
    expect(leftHeading).toBeDefined();
    expect(rightHeading).toBeDefined();

    // Adding a wide element inside a column clamps it cleanly within the column bounds
    const added = addElementToPage({ id: 'page-1', sections: [section] }, leftCol.id, 'text', 'text');
    const updatedLeftCol = added.sections[0].children[0];
    const updatedRightCol = added.sections[0].children[1];
    const newEl = updatedLeftCol.children.find((el) => el.id === added.selectId);
    expect(newEl).toBeDefined();
    const elLeft = parseFloat(String(newEl!.styles.left || 0));
    const elWidth = parseFloat(String(newEl!.styles.width || 0));
    expect(elLeft + elWidth).toBeLessThanOrEqual(leftW);

    // Stacked mobile columns never overlap after adding child elements
    const leftMobileTop = parseFloat(String(updatedLeftCol.responsiveStyles?.mobile?.top || 0));
    const leftMobileH = parseFloat(String(updatedLeftCol.styles.height || updatedLeftCol.styles.minHeight || 0));
    const rightMobileTop = parseFloat(String(updatedRightCol.responsiveStyles?.mobile?.top || 0));
    expect(rightMobileTop).toBeGreaterThanOrEqual(leftMobileTop + leftMobileH);
  });

  it('prevents About value icons from overlapping headings on tablet and mobile', () => {
    const about = explodePrebuiltSection(createDefaultAboutSection(), 'page-1', 0);
    const items = about.children[0].children;
    const missionIcon = items.find((el) => el.type === 'icon' && el.content.icon === 'Target');
    const missionHeading = items.find((el) => el.content.text === 'Our Mission');
    expect(missionIcon).toBeDefined();
    expect(missionHeading).toBeDefined();

    for (const bp of ['tablet', 'mobile'] as const) {
      const iconLeft = parseFloat(String(missionIcon!.responsiveStyles?.[bp]?.left || 0));
      const iconW = parseFloat(String(missionIcon!.responsiveStyles?.[bp]?.width || 32));
      const headLeft = parseFloat(String(missionHeading!.responsiveStyles?.[bp]?.left || 0));
      expect(headLeft).toBeGreaterThanOrEqual(iconLeft + iconW + 8);
    }
  });
});
