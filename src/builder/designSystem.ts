import { isLayoutSurface } from './freeMove';
import type { CanvasContainer, CanvasElement, CanvasSection, CanvasStyles } from './types';

export interface DesignPalette {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
  mutedText: string;
  surface: string;
  border: string;
  alternate: string;
  alternateText: string;
}

export interface FontPairing {
  id: string;
  name: string;
  headingFont: string;
  bodyFont: string;
}

export interface DesignFX {
  name?: string;
  radius: string;
  shadow: 'none' | 'subtle' | 'pronounced' | string;
  animation?: string | boolean;
  glass?: boolean;
}

export const DESIGN_PALETTES: DesignPalette[] = [
  {
    name: 'Modern Blue',
    primary: '#2563eb',
    secondary: '#7c3aed',
    accent: '#06b6d4',
    background: '#ffffff',
    text: '#0f172a',
    mutedText: '#475569',
    surface: '#f8fafc',
    border: '#e2e8f0',
    alternate: '#f8fafc',
    alternateText: '#0f172a',
  },
  {
    name: 'Ocean Teal',
    primary: '#0d9488',
    secondary: '#0284c7',
    accent: '#f59e0b',
    background: '#f0fdfa',
    text: '#134e4a',
    mutedText: '#115e59',
    surface: '#ffffff',
    border: '#99f6e4',
    alternate: '#ccfbf1',
    alternateText: '#134e4a',
  },
  {
    name: 'Midnight Deep',
    primary: '#38bdf8',
    secondary: '#a855f7',
    accent: '#f472b6',
    background: '#020617',
    text: '#f8fafc',
    mutedText: '#94a3b8',
    surface: '#0f172a',
    border: '#1e293b',
    alternate: '#0f172a',
    alternateText: '#f8fafc',
  },
  {
    name: 'Sunrise Rose',
    primary: '#e11d48',
    secondary: '#f97316',
    accent: '#f59e0b',
    background: '#fff1f2',
    text: '#4c0519',
    mutedText: '#881337',
    surface: '#ffffff',
    border: '#fecdd3',
    alternate: '#ffe4e6',
    alternateText: '#4c0519',
  },
  {
    name: 'Nature Green',
    primary: '#16a34a',
    secondary: '#059669',
    accent: '#d97706',
    background: '#f0fdf4',
    text: '#052e16',
    mutedText: '#166534',
    surface: '#ffffff',
    border: '#bbf7d0',
    alternate: '#dcfce7',
    alternateText: '#052e16',
  },
  {
    name: 'Indigo Studio',
    primary: '#4f46e5',
    secondary: '#ec4899',
    accent: '#06b6d4',
    background: '#ffffff',
    text: '#1e1b4b',
    mutedText: '#475569',
    surface: '#eef2ff',
    border: '#c7d2fe',
    alternate: '#f8fafc',
    alternateText: '#1e1b4b',
  },
  {
    name: 'Warm Sand',
    primary: '#b45309',
    secondary: '#9a3412',
    accent: '#d97706',
    background: '#fffbeb',
    text: '#451a03',
    mutedText: '#78350f',
    surface: '#ffffff',
    border: '#fde68a',
    alternate: '#fef3c7',
    alternateText: '#451a03',
  },
  {
    name: 'Elegant Gray',
    primary: '#18181b',
    secondary: '#52525b',
    accent: '#71717a',
    background: '#ffffff',
    text: '#09090b',
    mutedText: '#52525b',
    surface: '#f4f4f5',
    border: '#e4e4e7',
    alternate: '#f4f4f5',
    alternateText: '#09090b',
  },
];

export const DESIGN_FONTS = [
  'Inter',
  'Poppins',
  'Montserrat',
  'Playfair Display',
  'Newsreader',
  'Space Grotesk',
  'Georgia',
] as const;

export const TYPOGRAPHY_PAIRINGS: FontPairing[] = [
  { id: 'modern-clean', name: 'Modern Clean', headingFont: 'Inter', bodyFont: 'Inter' },
  { id: 'editorial-serif', name: 'Editorial Serif', headingFont: 'Playfair Display', bodyFont: 'Inter' },
  { id: 'geometric-tech', name: 'Geometric Tech', headingFont: 'Poppins', bodyFont: 'Inter' },
  { id: 'bold-studio', name: 'Bold Studio', headingFont: 'Montserrat', bodyFont: 'Inter' },
  { id: 'classic-press', name: 'Classic Press', headingFont: 'Newsreader', bodyFont: 'Georgia' },
  { id: 'future-grotesk', name: 'Future Grotesk', headingFont: 'Space Grotesk', bodyFont: 'Inter' },
];

export const FX_PRESETS: DesignFX[] = [
  { name: 'Soft & Clean', radius: '12px', shadow: 'subtle', animation: true, glass: false },
  { name: 'Sharp & Industrial', radius: '0px', shadow: 'none', animation: true, glass: false },
  { name: 'Glassmorphism', radius: '20px', shadow: 'pronounced', glass: true, animation: true },
  { name: 'Playful Round', radius: '24px', shadow: 'subtle', animation: true, glass: false },
];

function parseHex(hex?: string): [number, number, number] | null {
  if (!hex || typeof hex !== 'string') return null;
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(cleaned)) {
    return [
      parseInt(cleaned[0] + cleaned[0], 16),
      parseInt(cleaned[1] + cleaned[1], 16),
      parseInt(cleaned[2] + cleaned[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(cleaned)) {
    return [
      parseInt(cleaned.slice(0, 2), 16),
      parseInt(cleaned.slice(2, 4), 16),
      parseInt(cleaned.slice(4, 6), 16),
    ];
  }
  return null;
}

export function isLightHex(hex?: string): boolean {
  const rgb = parseHex(hex);
  if (!rgb) return true;
  const luminance = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return luminance > 0.55;
}

export function contrastTextColor(bgHex?: string): string {
  return isLightHex(bgHex) ? '#0f172a' : '#ffffff';
}

export function shadowCssFromToken(shadow?: string): string {
  if (shadow === 'pronounced') {
    return '0 20px 25px -5px rgba(15, 23, 42, 0.14), 0 8px 10px -6px rgba(15, 23, 42, 0.08)';
  }
  if (shadow === 'subtle') {
    return '0 4px 12px -2px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.04)';
  }
  return 'none';
}

export function derivePaletteFromGlobalStyles(globalStyles: Record<string, unknown>): DesignPalette {
  const bg = String(globalStyles.backgroundColor || '#ffffff');
  const dark = !isLightHex(bg);
  const text = String(globalStyles.textColor || (dark ? '#f8fafc' : '#0f172a'));
  const primary = String(globalStyles.primaryColor || '#2563eb');
  const secondary = String(globalStyles.secondaryColor || '#7c3aed');
  const accent = String(globalStyles.accentColor || '#06b6d4');
  return {
    name: String(globalStyles.selectedPalette || 'Custom'),
    primary,
    secondary,
    accent,
    background: bg,
    text,
    mutedText: String(globalStyles.mutedTextColor || (dark ? '#94a3b8' : '#475569')),
    surface: String(globalStyles.surfaceColor || (dark ? '#0f172a' : '#f8fafc')),
    border: String(globalStyles.borderColor || (dark ? '#1e293b' : '#e2e8f0')),
    alternate: String(globalStyles.alternateBackground || (dark ? '#0f172a' : '#f8fafc')),
    alternateText: String(globalStyles.alternateTextColor || text),
  };
}

function isHeadingElement(el: CanvasElement): boolean {
  const tag = String(el.content?.tag || '').toLowerCase();
  const size = parseFloat(String(el.styles?.fontSize || '16'));
  return tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4' || el.name === 'Heading' || size >= 22;
}

function isEyebrowElement(el: CanvasElement): boolean {
  const size = parseFloat(String(el.styles?.fontSize || '16'));
  const weight = String(el.styles?.fontWeight || '');
  const spacing = String(el.styles?.letterSpacing || '');
  return el.type === 'text' && size <= 13 && (weight === '700' || Boolean(spacing));
}

function styleElementWithPalette(
  element: CanvasElement,
  palette: DesignPalette,
  headingColor: string,
  bodyColor: string
): CanvasElement {
  const styles: CanvasStyles = { ...element.styles };
  if (element.type === 'text') {
    if (isEyebrowElement(element)) {
      styles.color = palette.primary;
    } else if (isHeadingElement(element)) {
      styles.color = headingColor;
    } else {
      styles.color = bodyColor;
    }
  } else if (element.type === 'button') {
    styles.backgroundColor = palette.primary;
    styles.color = contrastTextColor(palette.primary);
  } else if (element.type === 'icon') {
    styles.color = palette.primary;
  } else if (element.type === 'divider') {
    styles.backgroundColor = palette.border;
  } else if (element.type === 'form' || element.type === 'pdf') {
    styles.backgroundColor = palette.surface;
    styles.borderColor = palette.border;
    styles.color = headingColor;
  }
  return { ...element, styles };
}

function styleContainerWithPalette(
  container: CanvasContainer,
  palette: DesignPalette,
  headingColor: string,
  bodyColor: string
): CanvasContainer {
  const isSurface = isLayoutSurface(container);
  const nextStyles: CanvasStyles = isSurface
    ? { ...container.styles }
    : {
        ...container.styles,
        backgroundColor: palette.surface,
        borderColor: palette.border,
      };
  return {
    ...container,
    styles: nextStyles,
    children: (container.children || []).map((el) => styleElementWithPalette(el, palette, headingColor, bodyColor)),
  };
}

export function applyPaletteToSections(
  sections: CanvasSection[],
  palette: DesignPalette
): CanvasSection[] {
  return sections.map((section, idx) => {
    const useAlt = idx % 2 === 1;
    const sectionBg = useAlt ? palette.alternate : palette.background;
    const headingColor = useAlt ? palette.alternateText : palette.text;
    const bodyColor = isLightHex(sectionBg) ? '#475569' : '#cbd5e1';
    const nextStyles: CanvasStyles = {
      ...section.styles,
      backgroundColor: sectionBg,
      backgroundGradient: '',
      headingColor,
      paragraphColor: bodyColor,
      labelColor: bodyColor,
      accentColor: palette.primary,
      cardBackgroundColor: palette.surface,
    };

    const children = (section.children || []).map((container) =>
      styleContainerWithPalette(container, palette, headingColor, bodyColor)
    );

    return {
      ...section,
      styles: nextStyles,
      children,
    };
  });
}

export function applyTypographyToSections(
  sections: CanvasSection[],
  typography: { headingFont?: string; bodyFont?: string }
): CanvasSection[] {
  const headingFont = typography.headingFont;
  const bodyFont = typography.bodyFont;
  if (!headingFont && !bodyFont) return sections;

  const updateEl = (el: CanvasElement): CanvasElement => {
    const styles: CanvasStyles = { ...el.styles };
    if (el.type === 'text') {
      if (isHeadingElement(el) && headingFont) {
        styles.fontFamily = headingFont;
      } else if (bodyFont) {
        styles.fontFamily = bodyFont;
      }
    } else if ((el.type === 'button' || el.type === 'form' || el.type === 'pdf') && bodyFont) {
      styles.fontFamily = bodyFont;
    }
    return { ...el, styles };
  };

  return sections.map((section) => ({
    ...section,
    styles: {
      ...section.styles,
      ...(bodyFont ? { fontFamily: bodyFont } : {}),
    },
    children: (section.children || []).map((container) => ({
      ...container,
      styles: {
        ...container.styles,
        ...(bodyFont ? { fontFamily: bodyFont } : {}),
      },
      children: (container.children || []).map(updateEl),
    })),
  }));
}

export function applyFXToSections(
  sections: CanvasSection[],
  fx: DesignFX
): CanvasSection[] {
  const radius = fx.radius || '12px';
  const shadowCss = shadowCssFromToken(fx.shadow);
  const buttonRadius = radius === '0px' ? '0px' : radius === '9999px' || parseFloat(radius) >= 20 ? '999px' : radius;

  const updateEl = (el: CanvasElement): CanvasElement => {
    const styles: CanvasStyles = { ...el.styles };
    if (el.type === 'button') {
      styles.borderRadius = buttonRadius;
      styles.boxShadow = shadowCss;
    } else if (el.type === 'image' || el.type === 'video' || el.type === 'gallery') {
      styles.borderRadius = radius === '9999px' ? '24px' : radius;
      styles.boxShadow = shadowCss;
    } else if (el.type === 'form' || el.type === 'pdf') {
      styles.borderRadius = radius === '9999px' ? '20px' : radius;
      styles.boxShadow = shadowCss;
    }
    return { ...el, styles };
  };

  return sections.map((section) => ({
    ...section,
    children: (section.children || []).map((container) => {
      const isSurface = isLayoutSurface(container);
      const containerStyles: CanvasStyles = isSurface
        ? { ...container.styles }
        : {
            ...container.styles,
            borderRadius: radius === '9999px' ? '24px' : radius,
            boxShadow: shadowCss,
          };
      return {
        ...container,
        styles: containerStyles,
        children: (container.children || []).map(updateEl),
      };
    }),
  }));
}

export function applyPaletteToChrome(
  navbar: Record<string, unknown> | undefined,
  footer: Record<string, unknown> | undefined,
  palette: DesignPalette
) {
  const darkPage = !isLightHex(palette.background);
  const navbarBg = darkPage
    ? palette.surface
    : palette.background !== '#ffffff'
      ? palette.background
      : palette.surface;
  const nextNavbar = navbar
    ? {
        ...navbar,
        styles: {
          ...((navbar.styles as Record<string, unknown>) || {}),
          backgroundColor: navbarBg,
          backgroundGradient: undefined,
          textColor: palette.text,
          buttonBg: palette.primary,
          buttonText: contrastTextColor(palette.primary),
          buttonBorder: undefined,
        },
      }
    : navbar;

  const nextFooter = footer
    ? {
        ...footer,
        styles: {
          ...((footer.styles as Record<string, unknown>) || {}),
          backgroundColor: palette.surface,
          backgroundGradient: undefined,
          textColor: palette.text,
        },
      }
    : footer;

  return { navbar: nextNavbar, footer: nextFooter };
}

export function applyFXToChrome(
  navbar: Record<string, unknown> | undefined,
  fx: DesignFX
) {
  if (!navbar) return navbar;
  const radius = fx.radius || '12px';
  const buttonRadius =
    radius === '0px' ? '0px' : radius === '9999px' || parseFloat(radius) >= 20 ? '999px' : radius;
  return {
    ...navbar,
    styles: {
      ...((navbar.styles as Record<string, unknown>) || {}),
      buttonRadius,
    },
  };
}
