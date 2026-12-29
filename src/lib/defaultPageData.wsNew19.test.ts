import { describe, expect, it } from 'vitest';
import { createDefaultHeroSection, createDefaultLogoCloudSection } from './defaultPageData';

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
