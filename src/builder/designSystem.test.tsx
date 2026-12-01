/**
 * @vitest-environment happy-dom
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  DESIGN_PALETTES,
  applyFXToSections,
  applyPaletteToChrome,
  applyPaletteToSections,
  applyTypographyToSections,
  contrastTextColor,
} from './designSystem';
import { explodePrebuiltSection } from './prebuiltToCanvas';
import { createDefaultTwoColumnSection } from '@/lib/defaultPageData';
import useBuilderStore from '@/store/useBuilderStore';
import { DesignSystemPanel } from '@/components/editor/DesignSystemPanel';

describe('Design System Engine', () => {
  it('computes accessible contrasting text colors for light and dark fills', () => {
    expect(contrastTextColor('#ffffff')).toBe('#0f172a');
    expect(contrastTextColor('#020617')).toBe('#ffffff');
    expect(contrastTextColor('#22d3ee')).toBe('#0f172a');
    expect(contrastTextColor('#2563eb')).toBe('#ffffff');
  });

  it('cascades palette colors to exploded sections, column cards, headings, and paragraphs', () => {
    const twoCol = explodePrebuiltSection(createDefaultTwoColumnSection(), 'page-1', 0);
    const darkPalette = DESIGN_PALETTES.find((p) => p.name === 'Midnight Deep')!;
    const [styled] = applyPaletteToSections([twoCol], darkPalette);

    expect(styled.styles.backgroundColor).toBe(darkPalette.background);
    expect(styled.styles.backgroundGradient).toBe('');
    expect(styled.styles.headingColor).toBe(darkPalette.text);

    const [leftCol] = styled.children;
    expect(leftCol.styles.backgroundColor).toBe(darkPalette.surface);
    expect(leftCol.styles.borderColor).toBe(darkPalette.border);

    const heading = leftCol.children.find((el) => el.content.text === 'Left Column');
    const body = leftCol.children.find((el) => String(el.content.text).startsWith('This is the left column'));
    expect(heading?.styles.color).toBe(darkPalette.text);
    expect(body?.styles.color).toBe('#cbd5e1');
  });

  it('applies heading and body font families across canvas elements', () => {
    const twoCol = explodePrebuiltSection(createDefaultTwoColumnSection(), 'page-1', 0);
    const [styled] = applyTypographyToSections([twoCol], {
      headingFont: 'Playfair Display',
      bodyFont: 'Poppins',
    });

    const [leftCol] = styled.children;
    const heading = leftCol.children.find((el) => el.content.text === 'Left Column');
    const body = leftCol.children.find((el) => String(el.content.text).startsWith('This is the left column'));
    expect(heading?.styles.fontFamily).toBe('Playfair Display');
    expect(body?.styles.fontFamily).toBe('Poppins');
  });

  it('applies border radius and shadow depth across containers and elements', () => {
    const twoCol = explodePrebuiltSection(createDefaultTwoColumnSection(), 'page-1', 0);
    const [styled] = applyFXToSections([twoCol], {
      radius: '0px',
      shadow: 'pronounced',
      glass: false,
    });

    expect(styled.children[0].styles.borderRadius).toBe('0px');
    expect(styled.children[0].styles.boxShadow).toContain('0 20px 25px');
  });

  it('updates navbar and footer contrast tokens for dark and light palettes', () => {
    const darkPalette = DESIGN_PALETTES.find((p) => p.name === 'Midnight Deep')!;
    const darkChrome = applyPaletteToChrome(
      { id: 'nav', styles: { buttonBorder: '1.5px solid #0f172a', backgroundColor: '#ffffff' } },
      { id: 'ft', styles: {} },
      darkPalette
    );
    expect((darkChrome.navbar as any).styles.backgroundColor).toBe(darkPalette.surface);
    expect((darkChrome.navbar as any).styles.textColor).toBe(darkPalette.text);
    expect((darkChrome.navbar as any).styles.buttonBg).toBe(darkPalette.primary);
    expect((darkChrome.navbar as any).styles.buttonBorder).toBeUndefined();
    expect((darkChrome.footer as any).styles.backgroundColor).toBe(darkPalette.surface);
    expect((darkChrome.footer as any).styles.textColor).toBe(darkPalette.text);

    const rosePalette = DESIGN_PALETTES.find((p) => p.name === 'Sunrise Rose')!;
    const roseChrome = applyPaletteToChrome(
      { id: 'nav', styles: { backgroundColor: '#ffffff', textColor: '#0f172a' } },
      { id: 'ft', styles: {} },
      rosePalette
    );
    expect((roseChrome.navbar as any).styles.backgroundColor).toBe(rosePalette.background);
    expect((roseChrome.navbar as any).styles.textColor).toBe(rosePalette.text);
    expect((roseChrome.navbar as any).styles.buttonBg).toBe(rosePalette.primary);
    expect((roseChrome.navbar as any).styles.buttonText).toBe('#ffffff');
  });
});

describe('DesignSystemPanel UI integration', () => {
  beforeEach(() => {
    const section = explodePrebuiltSection(createDefaultTwoColumnSection(), 'page-1', 0);
    useBuilderStore.setState({
      activeWebsiteId: 'site-1',
      websites: [
        {
          id: 'site-1',
          name: 'Test Site',
          activePageId: 'page-1',
          pages: [
            {
              id: 'page-1',
              name: 'Home',
              slug: '/',
              globalStyles: {},
              sections: [section as any],
              navbar: { id: 'nav-1', links: [], styles: {} } as any,
              footer: { id: 'ft-1', columns: [], styles: {} } as any,
            } as any,
          ],
        } as any,
      ],
    });
  });

  it('applies palette and font pairing directly to the active website in store', () => {
    render(<DesignSystemPanel />);

    fireEvent.click(screen.getByTestId('palette-midnight-deep'));
    let page = useBuilderStore.getState().getActivePage()!;
    expect(page.globalStyles.selectedPalette).toBe('Midnight Deep');
    expect(page.globalStyles.backgroundColor).toBe('#020617');
    expect((page.sections[0] as any).styles.backgroundColor).toBe('#020617');
    expect((page.navbar as any).styles.backgroundColor).toBe('#0f172a');
    expect((page.navbar as any).styles.textColor).toBe('#f8fafc');
    expect((page.navbar as any).styles.buttonBg).toBe('#38bdf8');

    fireEvent.click(screen.getByTestId('palette-ocean-teal'));
    page = useBuilderStore.getState().getActivePage()!;
    expect((page.navbar as any).styles.backgroundColor).toBe('#f0fdfa');
    expect((page.navbar as any).styles.textColor).toBe('#134e4a');
    expect((page.navbar as any).styles.buttonBg).toBe('#0d9488');

    fireEvent.click(screen.getByTestId('font-pair-editorial-serif'));
    page = useBuilderStore.getState().getActivePage()!;
    expect(page.globalStyles.headingFont).toBe('Playfair Display');
    expect(page.globalStyles.bodyFont).toBe('Inter');
  });
});
