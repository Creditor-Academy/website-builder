import { describe, expect, it } from 'vitest';
import {
  countBlockingPlaceholderLinks,
  createDefaultCTASection,
  fallbackSectionHref,
  fixPlaceholderLinksInPages,
} from './defaultPageData';

describe('WS-RT-016 dead default links', () => {
  it('gives a new CTA section real route targets', () => {
    const cta = createDefaultCTASection();
    expect(cta.content.primaryRouteUrl).toBe('#call-to-action');
    expect(cta.content.secondaryRouteUrl).toBe('#features-section');
  });

  it('rewrites Start Free Trial style #contact links when the page has no contact section', () => {
    const pages = [
      {
        slug: '/',
        sections: [
          {
            type: 'cta',
            name: 'CTA',
            content: {
              ctaText: 'Start Free Trial',
              ctaSecondaryText: 'Talk to Sales',
              primaryRouteUrl: '#contact',
              secondaryRouteUrl: '#contact',
            },
          },
        ],
      },
    ];

    expect(countBlockingPlaceholderLinks(pages)).toBe(2);
    const fixed = fixPlaceholderLinksInPages(pages);
    expect(fixed[0].sections?.[0].content?.primaryRouteUrl).toBe('#cta');
    expect(fixed[0].sections?.[0].content?.secondaryRouteUrl).toBe('#cta');
    expect(countBlockingPlaceholderLinks(fixed)).toBe(0);
  });

  it('keeps #contact when a contact section is on the page', () => {
    const page = {
      slug: '/',
      sections: [{ id: 'contact', type: 'contact', name: 'Contact', content: {} }],
    };
    expect(fallbackSectionHref(page, [page])).toBe('#contact');
    expect(
      countBlockingPlaceholderLinks([
        {
          ...page,
          sections: [
            ...page.sections,
            { type: 'hero', name: 'Hero', content: { primaryRouteUrl: '#contact' } },
          ],
        },
      ]),
    ).toBe(0);
  });
});
