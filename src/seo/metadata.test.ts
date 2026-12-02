import { describe, expect, it } from "vitest";
import { renderGtmBody, renderGtmHead } from "./gtm";
import {
  APP_SHELL,
  NOT_FOUND_PAGE,
  SEO_PAGES,
  OG_IMAGE_URL,
  indexablePages,
  internalPath,
  renderHead,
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
      expect(description.length).toBeLessThanOrEqual(160);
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
    expect(head).toContain("/images/hero-canvas.webp");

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
    expect(resolveSeo("/about").page.robots).toBe("index, follow");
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