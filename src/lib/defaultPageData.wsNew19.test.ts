import { describe, expect, it } from 'vitest';
import { createBandFooter, createDefaultFooter, createDefaultHeroSection, createDefaultLogoCloudSection, stampFooterBrand } from './defaultPageData';

describe('WS-NEW-19 default Hero and Logo Cloud assets', () => {
  it('uses a bundled placeholder image instead of broken cover.png for a new Hero section', () => {
    const hero = createDefaultHeroSection();
    expect(hero.content.imageUrl).toBeTruthy();
    expect(hero.content.imageUrl).not.toContain('/defaults/cover.png');
  });

  it('uses placeholder partner logos instead of real company trademarks in default Logo Cloud', () => {
    const logoCloud = createDefaultLogoCloudSection();
    expect(logoCloud.content.headline).not.toMatch(/Trusted by leading companies/i);
    expect(logoCloud.content.logos).toHaveLength(5);
    for (const logo of logoCloud.content.logos) {
      expect(logo.name).not.toMatch(/Google|Microsoft|Amazon|Meta|Apple/i);
      expect(logo.url).toMatch(/^data:image\/svg\+xml/);
    }
  });
});

describe('WS-011 default footer brand', () => {
  it('uses the project name on a new default footer', () => {
    const footer = createDefaultFooter('Northwind Traders');
    expect(footer.logo.text).toBe('Northwind Traders');
    expect(footer.copyright).toContain('Northwind Traders');
    expect(footer.copyright).not.toContain('Web Studio');
  });

  it('replaces a leftover Web Studio footer brand with the project name', () => {
    const stamped = stampFooterBrand(
      { logo: { text: 'Web Studio' }, copyright: '© 2024 Web Studio. All rights reserved.' },
      'Northwind Traders',
    );
    expect(stamped?.logo).toEqual({ text: 'Northwind Traders' });
    expect(stamped?.copyright).toContain('Northwind Traders');
  });

  it('replaces a leftover Your Brand footer with the project name', () => {
    const footer = createBandFooter('Northwind Traders');
    expect(footer.logo.text).toBe('Northwind Traders');
    expect(footer.copyright).toContain('Northwind Traders');
    expect(footer.copyright).not.toContain('Your Brand');

    const stamped = stampFooterBrand(
      { logo: { text: 'Your Brand' }, copyright: '© 2026 Your Brand' },
      'Northwind Traders',
    );
    expect(stamped?.logo).toEqual({ text: 'Northwind Traders' });
    expect(stamped?.copyright).toContain('Northwind Traders');
    expect(stamped?.copyright).not.toContain('2026');
  });
});
