import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// WS-018: editor panel labels and helper text must be at least 12 px, and grey
// text on the white panels must meet 4.5:1 (slate-400 on white is only 2.56:1).
const EDITOR_PANELS = [
  'src/builder/components/CanvasProperties.tsx',
  'src/builder/components/ElementsPanel.tsx',
  'src/builder/components/LayersPanel.tsx',
  'src/components/editor/PageManager.tsx',
  'src/components/editor/DesignSystemPanel.tsx',
  'src/components/editor/SiteSettings.tsx',
  'src/components/editor/RedirectsPanel.tsx',
  'src/components/editor/AssetLibraryPanel.tsx',
  'src/components/editor/PropertiesPanel.tsx',
  'src/components/editor/NavbarSettings.tsx',
  'src/components/editor/FooterSettings.tsx',
  'src/components/editor/VersionHistoryPanel.tsx',
];

const TOO_SMALL = /(?<![:\w-])text-\[(?:[0-9]|1[01])(?:\.\d+)?px\]/;
const LOW_CONTRAST_TEXT = /<(?:p|span|label|h[1-6]|Label)\b[^>]*className=["{`][^>]*(?<![:\w-])text-slate-400\b/;
const FAINT_INK = /(?<![:\w-])text-\[#0F172A\]\/(?:[1-5]\d|[0-9])\b/;

describe('WS-018 editor panel typography', () => {
  for (const file of EDITOR_PANELS) {
    const lines = readFileSync(resolve(process.cwd(), file), 'utf8').split('\n');

    it(`${file}: no text smaller than 12 px`, () => {
      const offenders = lines
        .map((line, i) => (TOO_SMALL.test(line) ? `${i + 1}: ${line.trim()}` : null))
        .filter(Boolean);
      expect(offenders).toEqual([]);
    });

    it(`${file}: no slate-400 or faint navy text on the white panel`, () => {
      const offenders = lines
        .map((line, i) => {
          if (/bg-\[#0F172A\]|bg-slate-(?:800|900)|active \?/.test(line)) return null;
          return LOW_CONTRAST_TEXT.test(line) || FAINT_INK.test(line) ? `${i + 1}: ${line.trim()}` : null;
        })
        .filter(Boolean);
      expect(offenders).toEqual([]);
    });
  }
});
