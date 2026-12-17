import { describe, expect, it } from "vitest";
import { renderGtmBody, renderGtmHead } from "./gtm";
import {
  APP_SHELL,
  NOT_FOUND_PAGE,
  OFFICE_ADDRESS,
  OFFICE_STREET,
  ORGANIZATION_ID,
  ORGANIZATION_NAME,
  ORGANIZATION_SAME_AS,
  ORGANIZATION_URL,
  SEO_PAGES,
  OG_IMAGE_URL,
  RSS_FEED_URL,
  buildJsonLd,
  indexablePages,
  internalPath,
  renderHead,
  renderRssFeed,
  renderSitemap,
  resolveSeo,
} from "./metadata";

const allPages = [...SEO_PAGES, APP_SHELL, NOT_FOUND_PAGE];

describe("route SEO metadata", () => {
  it("gives every route one unique description within the snippet length", () => {
    const descriptions = allPages.map((page) => page.description);
    expect(new Set(descriptions).size).toBe(descriptions.length);
    for (const description of descriptions) {
      expect(description.length).toBeGreaterThan(40);
      expect(description.length).toBeLessThanOrEqual(155);
    }
    for (const page of allPages) {
      expect(page.title.length).toBeLessThanOrEqual(60);
    }
    for (const page of allPages) {
      expect(page.heading.length).toBeGreaterThan(0);
    }
  });

  it("marks login noindex with its own canonical", () => {
    const login = resolveSeo("/login");
    expect(login.page.robots).toBe("noindex, nofollow");
    expect(login.canonicalPath).toBe("/login");
    const head = renderHead(login.page, login.canonicalPath);
    expect(head.match(/name="description"/g)).toHaveLength(1);
    expect(head).toContain('href="https://webstudio.lmsathena.com/login"');
    expect(head).toContain("noindex, nofollow");
  });

  it("does not reuse the home description or home canonical on other routes", () => {
    const home = SEO_PAGES[0];
    expect(home).toBeDefined();
    for (const page of SEO_PAGES.slice(1)) {
      expect(page.description).not.toBe(home?.description);
      const resolved = resolveSeo(page.path);
      expect(resolved.canonicalPath).toBe(page.path);
    }
  });

  it("renders one description, Organization, SoftwareApplication, and BreadcrumbList", () => {
    const head = renderHead(SEO_PAGES[0]!, "/", true);
    expect(head.match(/<meta name="description"/g)).toHaveLength(1);
    expect(head).toContain('"@type":"Organization"');
    expect(head).toContain('"name":"Athena LMS"');
    expect(head).toContain("https://lmsathena.com");
    expect(head).toContain('"@type":"SoftwareApplication"');
    expect(head).toContain('"name":"Athena Web Studio"');
    expect(head).toContain('"@type":"BreadcrumbList"');
    expect(head).toContain("/images/hero-480.avif");

    const featuresHead = renderHead(SEO_PAGES.find((p) => p.path === "/features")!, "/features");
    expect(featuresHead).not.toContain("SoftwareApplication");
  });

  it("sends unknown paths to the noindex 404 head and keeps the builder on the app shell", () => {
    expect(resolveSeo("/missing-page").page).toBe(NOT_FOUND_PAGE);
    expect(resolveSeo("/builder/site-1").page).toBe(APP_SHELL);
    expect(resolveSeo("/builder/site-1").canonicalPath).toBe("/builder/site-1");
    expect(resolveSeo("/dashboard/templates").canonicalPath).not.toBe("/");
    const notFound = renderHead(NOT_FOUND_PAGE, null);
    expect(notFound).toContain("noindex, nofollow");
    expect(notFound).not.toContain('rel="canonical"');
  });

  it("lists indexable public URLs in the sitemap with canonical locations", () => {
    const xml = renderSitemap();
    for (const page of indexablePages()) {
      expect(xml).toContain(`<loc>https://webstudio.lmsathena.com`);
    }
    expect(xml).toContain("/about");
    expect(xml).toContain("/pricing");
    expect(xml).not.toContain("/login");
    expect(xml).not.toContain("/blog");
    expect(xml).not.toContain("/services");
    expect(xml).not.toContain("/careers");
    expect(resolveSeo("/about").page.robots).toBe("index, follow");
    expect(resolveSeo("/blog").page.path).toBe("/blog");
    expect(resolveSeo("/blog").page.robots).toBe("noindex, nofollow");
    expect(resolveSeo("/services").page.robots).toBe("noindex, nofollow");
    expect(resolveSeo("/services").page.capture).toBe("content");
    expect(resolveSeo("/editor").page).toBe(APP_SHELL);
    expect(resolveSeo("/editor").page.capture).toBe("shell");
  });
});

describe("canonical URLs, links and social image", () => {
  it("uses one trailing-slash URL per indexable page in the sitemap", () => {
    const xml = renderSitemap();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]!);
    expect(locs.length).toBe(indexablePages().length);
    for (const loc of locs) {
      expect(loc.startsWith("https://webstudio.lmsathena.com/")).toBe(true);
      expect(loc.endsWith("/")).toBe(true);
    }
  });

  it("links internally to the canonical form of each route", () => {
    expect(internalPath("/pricing")).toBe("/pricing/");
    expect(internalPath("/features")).toBe("/features/");
    expect(internalPath("/")).toBe("/");
    expect(internalPath("/login")).toBe("/login");
  });

  it("uses a real product screenshot with size and alt text for social previews", () => {
    const head = renderHead(SEO_PAGES[0]!, "/");
    expect(head).toContain(`property="og:image" data-rh="true" content="${OG_IMAGE_URL}"`);
    expect(head).toContain('property="og:image:width"');
    expect(head).toContain('property="og:image:alt"');
    expect(head).toContain('name="twitter:image:alt"');
    expect(head).toContain('"@type":"WebSite"');
  });

  it("keeps the pricing page as a real content page with its own title", () => {
    const pricing = SEO_PAGES.find((entry) => entry.path === "/pricing")!;
    expect(pricing.capture).toBe("content");
    expect(pricing.title).toContain("Pricing");
    expect(pricing.title.length).toBeLessThan(60);
  });
});

describe("Google Tag Manager snippet", () => {
  it("reads the container id from the argument and does not load gtag.js", () => {
    const head = renderGtmHead("GTM-TEST123");
    const body = renderGtmBody("GTM-TEST123");
    expect(head).toContain("GTM-TEST123");
    expect(head).toContain("https://www.googletagmanager.com/gtm.js?id=");
    expect(head).not.toContain("gtag/js");
    expect(body).toContain("https://www.googletagmanager.com/ns.html?id=GTM-TEST123");
    expect(renderGtmHead("")).toBe("");
    expect(renderGtmHead("G-ABCDEF")).toBe("");
    expect(renderGtmBody("not-a-container")).toBe("");
  });
});
describe("Web Studio guides", () => {
  const guidePages = SEO_PAGES.filter((entry) => entry.path.startsWith("/guides/"));

  it("has an index and five articles with canonical trailing-slash URLs", () => {
    expect(SEO_PAGES.some((entry) => entry.path === "/guides")).toBe(true);
    expect(guidePages).toHaveLength(5);
    expect(internalPath("/guides")).toBe("/guides/");
    for (const entry of guidePages) {
      expect(internalPath(entry.path)).toBe(`${entry.path}/`);
      expect(entry.title.length).toBeLessThan(60);
      expect(entry.description.length).toBeLessThan(155);
    }
  });

  it("adds BlogPosting, FAQPage and a three-level breadcrumb to each article", () => {
    for (const entry of guidePages) {
      const head = renderHead(entry, entry.path);
      expect(head).toContain('"@type":"BlogPosting"');
      expect(head).toContain('"@type":"FAQPage"');
      expect(head).toContain('"position":3');
    }
  });

  it("lists the guides in the sitemap", () => {
    const xml = renderSitemap();
    expect(xml).toContain("https://webstudio.lmsathena.com/guides/");
    for (const entry of guidePages) {
      expect(xml).toContain(`https://webstudio.lmsathena.com${entry.path}/`);
      expect(xml).toContain(`<lastmod>${entry.article!.datePublished}</lastmod>`);
    }
  });

  it("puts the FAQ on the home page JSON-LD", () => {
    expect(renderHead(SEO_PAGES[0]!, "/")).toContain('"@type":"FAQPage"');
  });
});

const FORBIDDEN_JSON_LD_KEYS = ["aggregateRating", "review", "offers", "price"] as const;

function collectKeys(value: unknown, keys: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, keys);
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      keys.add(key);
      collectKeys(child, keys);
    }
  }
}

function graphNodes(page: (typeof SEO_PAGES)[number]): Record<string, unknown>[] {
  const json = buildJsonLd(page, page.path);
  return json["@graph"] as Record<string, unknown>[];
}

describe("home Organization schema", () => {
  it("includes name, url, logo, description, office address and official sameAs profiles", () => {
    const home = SEO_PAGES.find((entry) => entry.path === "/")!;
    const organizations = graphNodes(home).filter((node) => node["@type"] === "Organization");
    expect(organizations).toHaveLength(1);
    const organization = organizations[0]!;
    expect(organization["@id"]).toBe(ORGANIZATION_ID);
    expect(organization.name).toBe(ORGANIZATION_NAME);
    expect(organization.name).toBe("Athena LMS");
    expect(organization.url).toBe(ORGANIZATION_URL);
    expect(organization.url).toBe("https://lmsathena.com");
    expect(organization.logo).toBe("https://webstudio.lmsathena.com/assets/logo.png");
    expect(String(organization.logo).startsWith("https://")).toBe(true);
    expect(organization.description).toBe(
      "Athena LMS is a learning management system company and the team behind Athena Web Studio, a no-code website builder.",
    );
    expect(organization.email).toBeUndefined();
    expect(organization.address).toMatchObject({
      "@type": "PostalAddress",
      streetAddress: OFFICE_STREET,
      addressLocality: "Kirkland",
      addressRegion: "WA",
      postalCode: "98033",
      addressCountry: "US",
    });
    expect(JSON.stringify(organization)).not.toMatch(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    expect(OFFICE_ADDRESS).toContain("12315 NE 97th St");
    const sameAs = organization.sameAs as string[];
    expect(sameAs.length).toBeGreaterThan(0);
    expect(sameAs).toEqual([...ORGANIZATION_SAME_AS]);
    for (const profile of sameAs) {
      expect(profile.startsWith("https://")).toBe(true);
      const host = new URL(profile).hostname;
      expect(host === "twitter.com" || host === "www.twitter.com" || host === "x.com" || host === "www.x.com").toBe(
        false,
      );
    }
  });

  it("keeps ratings, reviews and prices out of every JSON-LD graph", () => {
    for (const page of SEO_PAGES) {
      const keys = new Set<string>();
      collectKeys(buildJsonLd(page, page.path), keys);
      for (const forbidden of FORBIDDEN_JSON_LD_KEYS) {
        expect(keys.has(forbidden)).toBe(false);
      }
    }
  });

  it("does not render the Organization node on any other page", () => {
    for (const page of SEO_PAGES.filter((entry) => entry.path !== "/")) {
      const organizations = graphNodes(page).filter((node) => node["@type"] === "Organization");
      expect(organizations).toHaveLength(0);
      expect(JSON.stringify(buildJsonLd(page, page.path))).not.toContain(ORGANIZATION_ID);
    }
  });
});

describe("individual guide articles SEO metadata", () => {
  const guidePages = SEO_PAGES.filter((entry) => entry.path.startsWith("/guides/"));

  it("renders article og:type, post-specific og/twitter image, and canonical per guide without duplicates", () => {
    expect(guidePages.length).toBeGreaterThanOrEqual(2);
    for (const entry of guidePages.slice(0, 2)) {
      const head = renderHead(entry, entry.path);
      const expectedCanonical = `https://webstudio.lmsathena.com${entry.path}/`;
      const expectedImage = `https://webstudio.lmsathena.com${entry.article!.image}`;
      expect(head.match(/<title /g)).toHaveLength(1);
      expect(head.match(/name="description"/g)).toHaveLength(1);
      expect(head.match(/rel="canonical"/g)).toHaveLength(1);
      expect(head.match(/property="og:url"/g)).toHaveLength(1);
      expect(head).toContain(`content="article"`);
      expect(head).toContain(`href="${expectedCanonical}"`);
      expect(head).toContain(`property="og:url" data-rh="true" content="${expectedCanonical}"`);
      expect(head).toContain(`property="og:image" data-rh="true" content="${expectedImage}"`);
      expect(head).toContain(`name="twitter:image" data-rh="true" content="${expectedImage}"`);
    }
  });
});

describe("blog and guides RSS feed", () => {
  const guidePages = SEO_PAGES.filter((entry) => entry.path.startsWith("/guides/"));

  it("renders a valid RSS 2.0 feed with every guide article and canonical URLs", () => {
    const xml = renderRssFeed();
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">');
    expect(xml).toContain(`<atom:link href="${RSS_FEED_URL}" rel="self" type="application/rss+xml" />`);
    expect(xml).toContain("<link>https://webstudio.lmsathena.com/guides/</link>");

    const itemMatches = [...xml.matchAll(/<item>[\s\S]*?<\/item>/g)];
    expect(itemMatches).toHaveLength(guidePages.length);

    for (const entry of guidePages) {
      const canonical = `https://webstudio.lmsathena.com${entry.path}/`;
      expect(xml).toContain(`<link>${canonical}</link>`);
      expect(xml).toContain(`<guid isPermaLink="true">${canonical}</guid>`);
    }

    for (const match of itemMatches) {
      const pubDate = match[0].match(/<pubDate>([^<]+)<\/pubDate>/)?.[1];
      expect(pubDate).toBeTruthy();
      expect(Number.isNaN(Date.parse(pubDate!))).toBe(false);
    }
  });

  it("escapes XML special characters and orders newest articles first", () => {
    const xml = renderRssFeed([
      {
        slug: "older-post",
        title: "Older & Unescaped <Post>",
        metaTitle: "Older",
        description: 'Desc with "quotes" & tags',
        keyword: "older",
        date: "2026-10-01",
        readTime: "3 min",
        category: "SEO & Growth",
        image: "/images/guides/ws-visual-canvas.webp",
        imageAlt: "Older",
        intro: [],
        sections: [],
        checklistHeading: "Checklist",
        checklist: [],
        faq: [],
        cta: { text: "Go", href: "/", label: "Go" },
        related: [],
      },
      {
        slug: "newer-post",
        title: "Newer Post",
        metaTitle: "Newer",
        description: "Newer description",
        keyword: "newer",
        date: "2026-12-10",
        readTime: "4 min",
        category: "Design",
        image: "/images/guides/ws-visual-canvas.webp",
        imageAlt: "Newer",
        intro: [],
        sections: [],
        checklistHeading: "Checklist",
        checklist: [],
        faq: [],
        cta: { text: "Go", href: "/", label: "Go" },
        related: [],
      },
    ]);
    expect(xml).toContain("<title>Older &amp; Unescaped &lt;Post&gt;</title>");
    expect(xml).toContain("<description>Desc with &quot;quotes&quot; &amp; tags</description>");
    expect(xml.indexOf("newer-post")).toBeLessThan(xml.indexOf("older-post"));
  });

  it("adds RSS auto-discovery link on indexable pages and omits it on noindex shells", () => {
    const homeHead = renderHead(SEO_PAGES[0]!, "/");
    expect(homeHead).toContain(`type="application/rss+xml"`);
    expect(homeHead).toContain(`href="${RSS_FEED_URL}"`);

    const appHead = renderHead(APP_SHELL, null);
    expect(appHead).not.toContain('type="application/rss+xml"');
  });
});
