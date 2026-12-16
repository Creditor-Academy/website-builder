import { GUIDES, type Guide } from "../content/guides";
import { HOME_FAQ } from "./homeFaq";
import { PRICING_FAQ } from "./pricingFaq";

export const SITE_ORIGIN = "https://webstudio.lmsathena.com";
export const ORGANIZATION_URL = "https://lmsathena.com";
export const ORGANIZATION_ID = `${ORGANIZATION_URL}/#organization`;
export const ORGANIZATION_NAME = "Athena LMS";
export const ORGANIZATION_LOGO = `${SITE_ORIGIN}/assets/logo.png`;
export const ORGANIZATION_DESCRIPTION =
  "Athena LMS is a learning management system company and the team behind Athena Web Studio, a no-code website builder.";
/** Published office. Shown on the site and in Organization JSON-LD. No email is published. */
export const OFFICE_STREET = "12315 NE 97th St";
export const OFFICE_LOCALITY = "Kirkland";
export const OFFICE_REGION = "WA";
export const OFFICE_POSTAL_CODE = "98033";
export const OFFICE_COUNTRY = "United States";
export const OFFICE_ADDRESS = `${OFFICE_STREET}, ${OFFICE_LOCALITY}, ${OFFICE_REGION} ${OFFICE_POSTAL_CODE}, ${OFFICE_COUNTRY}`;
/** Official profiles already published for Athena LMS. */
export const ORGANIZATION_SAME_AS = [
  "https://www.linkedin.com/company/lmsathena",
  "https://www.instagram.com/athena.lms",
  "https://www.youtube.com/@LMSAthena",
  "https://www.facebook.com/profile.php?id=61590841915126",
] as const;
export const SOFTWARE_ID = `${SITE_ORIGIN}/#software`;
export const WEBSITE_ID = `${SITE_ORIGIN}/#website`;

/** Social preview image: a real Web Studio screenshot (1200x630) kept in public/og. */
export const OG_IMAGE_PATH = "/og/web-studio-home.jpg";
export const OG_IMAGE_URL = `${SITE_ORIGIN}${OG_IMAGE_PATH}`;
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_ALT = "Athena Web Studio visual canvas with a sample website and its template gallery";
export const RSS_FEED_PATH = "/rss.xml";
export const RSS_FEED_URL = `${SITE_ORIGIN}${RSS_FEED_PATH}`;
export const RSS_FEED_TITLE = "Athena Web Studio Guides & Blog";

/** Authenticated app routes stay on the SPA shell and are not indexable. */
export const APP_PREFIXES = [
  "/dashboard",
  "/admin",
  "/builder",
  "/template-builder",
  "/editor",
  "/auth",
] as const;

export type RobotsDirective = "index, follow" | "noindex, nofollow";

/**
 * content: Puppeteer writes the rendered page into dist.
 * shell: the route mounts the website editor; the build writes head tags and one heading.
 */
export type CaptureMode = "content" | "shell";

export type SeoPage = {
  path: string;
  title: string;
  description: string;
  /** Visible or fallback h1. Exactly one per document. */
  heading: string;
  robots: RobotsDirective;
  breadcrumb: string;
  capture: CaptureMode;
  /** File written under dist/ at build time. */
  file: string;
  /** Guide articles: adds BlogPosting + FAQPage JSON-LD and a three-level breadcrumb. */
  article?: { datePublished: string; image: string; imageAlt?: string; keyword: string; faq: { question: string; answer: string }[] };
  /** Parent page for the breadcrumb, for example the guides index. */
  parent?: { name: string; path: string };
};

type PageInput = {
  path: string;
  title: string;
  description: string;
  heading: string;
  breadcrumb: string;
  robots?: RobotsDirective;
  capture?: CaptureMode;
  article?: SeoPage["article"];
  parent?: SeoPage["parent"];
};

function page(input: PageInput): SeoPage {
  const robots = input.robots ?? "index, follow";
  const capture = input.capture ?? "content";
  const file = input.path === "/" ? "index.html" : `${input.path.replace(/^\//, "")}/index.html`;
  return { ...input, robots, capture, file };
}

/** Editor demo routes. They stay reachable for the product UI and are not indexable. */
function shellPage(input: Omit<PageInput, "capture" | "robots">): SeoPage {
  return page({ ...input, capture: "shell", robots: "noindex, nofollow" });
}

export const SEO_PAGES: SeoPage[] = [
  page({
    path: "/",
    title: "Athena Web Studio – AI-Powered Website Creation Platform",
    description:
      "Create a professional website with Athena Web Studio. Explore easy website building, customizable designs, and templates to grow your online presence.",
    heading: "Design. Build. Publish.",
    breadcrumb: "Home",
  }),
  page({
    path: "/features",
    title: "Features — Web Studio",
    description:
      "Explore Web Studio features to build, customize, and manage professional websites with powerful tools, flexible design options, and easy website creation.",
    heading: "Everything you need to design, build, and publish.",
    breadcrumb: "Features",
  }),
  page({
    path: "/templates",
    title: "Templates - Web Studio",
    description:
      "Discover customizable website templates with Athena Web Studio. Choose professional designs to create attractive, responsive websites for your business.",
    heading: "Start with a blank canvas or template.",
    breadcrumb: "Templates",
  }),
  page({
    path: "/resources",
    title: "Resources - Web Studio",
    description:
      "Explore Web Studio resources, helpful guides, tips, and insights to build, customize, and improve your website with ease.",
    heading: "Learn the Web Studio workflow.",
    breadcrumb: "Resources",
  }),
  page({
    path: "/privacy-policy",
    title: "Privacy Policy — Web Studio",
    description:
      "Read the Web Studio Privacy Policy to learn how your personal information is collected, used, protected, and managed when using our website and services.",
    heading: "Privacy Policy",
    breadcrumb: "Privacy Policy",
  }),
  page({
    path: "/terms-of-service",
    title: "Terms of Service — Web Studio",
    description:
      "Review Web Studio's Terms of Service to understand the rules, conditions, and guidelines for using our website-building platform and services.",
    heading: "Terms of Service",
    breadcrumb: "Terms of Service",
  }),
  page({
    path: "/contact",
    title: "Contact Us - Web Studio",
    description:
      "Contact Athena Web Studio for assistance, website-building support, inquiries, and information about creating and managing your professional website.",
    heading: "Get in touch",
    breadcrumb: "Contact",
  }),
  page({
    path: "/pricing",
    title: "Pricing — Athena Web Studio",
    description:
      "Web Studio is included with Athena LMS. Tier 1 is $99/mo, Tier 2 is $299/mo, and Enterprise is $799/mo. Annual billing saves 17%.",
    heading: "Build without limits. Pay as you grow.",
    breadcrumb: "Pricing",
  }),
  page({
    path: "/about",
    title: "About Athena Web Studio",
    description:
      "Athena Web Studio is the no-code website builder from Athena LMS. Design on a canvas, publish without code, with one login and one bill.",
    heading: "A no-code website builder from Athena LMS",
    breadcrumb: "About",
  }),
  page({
    path: "/services",
    title: "Services - Web Studio",
    description:
      "See a services-page layout in Athena Web Studio, the no-code builder for designing and publishing a website.",
    heading: "Services",
    breadcrumb: "Services",
    robots: "noindex, nofollow",
  }),
  page({
    path: "/blog",
    title: "Blog - Web Studio",
    description:
      "See a blog-page layout in Athena Web Studio, the no-code builder for designing and publishing a website.",
    heading: "Blog",
    breadcrumb: "Blog",
    robots: "noindex, nofollow",
  }),
  page({
    path: "/careers",
    title: "Careers - Web Studio",
    description:
      "See a careers-page layout in Athena Web Studio, the no-code builder for designing and publishing a website.",
    heading: "Careers",
    breadcrumb: "Careers",
    robots: "noindex, nofollow",
  }),
  page({
    path: "/help",
    title: "Help - Web Studio",
    description:
      "See a help-page layout in Athena Web Studio, the no-code builder for designing and publishing a website.",
    heading: "Help",
    breadcrumb: "Help",
    robots: "noindex, nofollow",
  }),
  page({
    path: "/status",
    title: "Status - Web Studio",
    description:
      "See a status-page layout in Athena Web Studio, the no-code builder for designing and publishing a website.",
    heading: "Status",
    breadcrumb: "Status",
    robots: "noindex, nofollow",
  }),
  page({
    path: "/start",
    title: "Get Started - Web Studio",
    description: "Open the Athena Web Studio builder to start a site from a template or a blank canvas.",
    heading: "Get started",
    breadcrumb: "Get Started",
    robots: "noindex, nofollow",
  }),
  page({
    path: "/guides",
    title: "Website Building Guides | Athena Web Studio",
    description:
      "Step-by-step guides for building and publishing a website without code: choose a template, edit on the canvas, check mobile and connect your own domain.",
    heading: "Web Studio guides",
    breadcrumb: "Guides",
  }),
  ...GUIDES.map((guide) =>
    page({
      path: `/guides/${guide.slug}`,
      title: guide.metaTitle,
      description: guide.description,
      heading: guide.title,
      breadcrumb: guide.title,
      parent: { name: "Guides", path: "/guides" },
      article: {
        datePublished: guide.date,
        image: guide.image,
        imageAlt: guide.imageAlt,
        keyword: guide.keyword,
        faq: guide.faq,
      },
    }),
  ),
  page({
    path: "/login",
    title: "Sign in — Athena Web Studio",
    description: "Sign in or create an account to design and publish a website with Athena Web Studio.",
    heading: "Sign in",
    breadcrumb: "Sign in",
    robots: "noindex, nofollow",
    capture: "shell",
  }),
  page({
    path: "/reset-password",
    title: "Reset password — Athena Web Studio",
    description: "Choose a new password for your Athena Web Studio account.",
    heading: "Set new password",
    breadcrumb: "Reset password",
    robots: "noindex, nofollow",
    capture: "shell",
  }),
  page({
    path: "/verify-email",
    title: "Verify email — Athena Web Studio",
    description: "Confirm your email address to finish creating an Athena Web Studio account.",
    heading: "Verify email",
    breadcrumb: "Verify email",
    robots: "noindex, nofollow",
    capture: "shell",
  }),
];

export const APP_SHELL: SeoPage = {
  path: "/app",
  title: "Web Studio",
  description: "Athena Web Studio workspace for designing, editing, and publishing your sites.",
  heading: "Web Studio",
  robots: "noindex, nofollow",
  breadcrumb: "Account",
  capture: "shell",
  file: "app.html",
};

export const NOT_FOUND_PAGE: SeoPage = {
  path: "/404",
  title: "Page not found — Athena Web Studio",
  description: "This address is not a page on Athena Web Studio.",
  heading: "Page not found",
  robots: "noindex, nofollow",
  breadcrumb: "Page not found",
  capture: "content",
  file: "404.html",
};

export type ResolvedSeo = {
  page: SeoPage;
  /** Path used for canonical and og:url. Null when the URL should not declare a canonical. */
  canonicalPath: string | null;
};

export function normalizePath(pathname: string): string {
  const raw = (pathname.split("?")[0] ?? "/").split("#")[0] ?? "/";
  if (raw.length > 1 && raw.endsWith("/")) return raw.slice(0, -1);
  return raw.length > 0 ? raw : "/";
}

export function isAppPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return APP_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export function resolveSeo(pathname: string): ResolvedSeo {
  const path = normalizePath(pathname);
  const exact = SEO_PAGES.find((entry) => entry.path === path);
  if (exact) return { page: exact, canonicalPath: exact.path };
  if (isAppPath(path)) return { page: APP_SHELL, canonicalPath: path };
  return { page: NOT_FOUND_PAGE, canonicalPath: null };
}

export function headingFor(pathname: string): string {
  return resolveSeo(pathname).page.heading;
}

/**
 * Every indexable marketing page uses a trailing slash in its canonical URL and
 * the sitemap (the form Google already indexed for the first six). nginx.conf
 * 301s the no-slash form to it. Auth pages (/login etc.) keep no slash.
 */
export const TRAILING_SLASH_CANONICAL = new Set([
  "/contact",
  "/features",
  "/privacy-policy",
  "/resources",
  "/templates",
  "/terms-of-service",
  "/pricing",
  "/services",
  "/about",
  "/blog",
  "/careers",
  "/help",
  "/status",
  "/start",
]);

function usesTrailingSlash(pathname: string): boolean {
  return TRAILING_SLASH_CANONICAL.has(pathname) || pathname === "/guides" || pathname.startsWith("/guides/");
}

/** Internal link target: the canonical form of a route (trailing slash for public pages). */
export function internalPath(pathname: string): string {
  return usesTrailingSlash(pathname) ? `${pathname}/` : pathname;
}

export function absoluteUrl(pathname: string): string {
  if (pathname === "/") return `${SITE_ORIGIN}/`;
  if (usesTrailingSlash(pathname)) return `${SITE_ORIGIN}${pathname}/`;
  return `${SITE_ORIGIN}${pathname}`;
}

export function indexablePages(): SeoPage[] {
  return SEO_PAGES.filter((entry) => entry.robots === "index, follow");
}

type JsonLdNode = Record<string, unknown>;

export function buildJsonLd(page: SeoPage, canonicalPath: string | null): JsonLdNode {
  const home = absoluteUrl("/");
  const crumbs: JsonLdNode[] = [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: home,
    },
  ];

  if (page.parent) {
    crumbs.push({
      "@type": "ListItem",
      position: 2,
      name: page.parent.name,
      item: absoluteUrl(page.parent.path),
    });
  }

  if (page.path !== "/") {
    const crumb: JsonLdNode = {
      "@type": "ListItem",
      position: crumbs.length + 1,
      name: page.breadcrumb,
    };
    if (canonicalPath) crumb.item = absoluteUrl(canonicalPath);
    crumbs.push(crumb);
  }

  const graph: JsonLdNode[] = [
    {
      "@type": "BreadcrumbList",
      itemListElement: crumbs,
    },
  ];

  if (page.path === "/") {
    graph.unshift(
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: ORGANIZATION_NAME,
        url: ORGANIZATION_URL,
        logo: ORGANIZATION_LOGO,
        description: ORGANIZATION_DESCRIPTION,
        address: {
          "@type": "PostalAddress",
          streetAddress: OFFICE_STREET,
          addressLocality: OFFICE_LOCALITY,
          addressRegion: OFFICE_REGION,
          postalCode: OFFICE_POSTAL_CODE,
          addressCountry: "US",
        },
        sameAs: [...ORGANIZATION_SAME_AS],
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: "Athena Web Studio",
        url: home,
        inLanguage: "en",
        publisher: { "@id": ORGANIZATION_ID },
      },
      {
        "@type": "SoftwareApplication",
        "@id": SOFTWARE_ID,
        name: "Athena Web Studio",
        applicationCategory: "DesignApplication",
        operatingSystem: "Web",
        url: home,
        image: ORGANIZATION_LOGO,
        description: "No-code website builder for designing pages and publishing them to a live address.",
        publisher: { "@id": ORGANIZATION_ID },
      },
    );
  }

  if (page.path === "/") {
    graph.push({
      "@type": "FAQPage",
      mainEntity: HOME_FAQ.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    });
  }

  if (page.path === "/pricing") {
    graph.push({
      "@type": "FAQPage",
      mainEntity: PRICING_FAQ.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    });
  }

  if (page.article) {
    const url = absoluteUrl(page.path);
    graph.push(
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        headline: page.heading,
        description: page.description,
        datePublished: page.article.datePublished,
        dateModified: page.article.datePublished,
        image: `${SITE_ORIGIN}${page.article.image}`,
        mainEntityOfPage: url,
        author: { "@type": "Organization", name: "Athena Editorial Team", url: ORGANIZATION_URL },
        publisher: { "@type": "Organization", name: ORGANIZATION_NAME, url: ORGANIZATION_URL },
      },
      {
        "@type": "FAQPage",
        mainEntity: page.article.faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
    );
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** One heading and the route description, for HTML served before JavaScript. */
export function renderFallbackBody(page: SeoPage): string {
  return `<main><h1>${escapeHtml(page.heading)}</h1><p>${escapeHtml(page.description)}</p></main>`;
}

/** Resolve Open Graph type, social image URL, and image alt text with site defaults as fallback. */
export function resolveSocialMedia(page: SeoPage): {
  ogType: "article" | "website";
  ogImage: string;
  ogImageAlt: string;
  isDefaultOgImage: boolean;
} {
  if (page.article) {
    const rawImage = page.article.image?.trim() || "";
    const ogImage = rawImage
      ? rawImage.startsWith("http://") || rawImage.startsWith("https://")
        ? rawImage
        : absoluteUrl(rawImage)
      : OG_IMAGE_URL;
    return {
      ogType: "article",
      ogImage,
      ogImageAlt: page.article.imageAlt?.trim() || page.heading || OG_IMAGE_ALT,
      isDefaultOgImage: ogImage === OG_IMAGE_URL,
    };
  }
  return {
    ogType: "website",
    ogImage: OG_IMAGE_URL,
    ogImageAlt: OG_IMAGE_ALT,
    isDefaultOgImage: true,
  };
}

/** Head fragment injected into each built HTML file. Tags use data-rh so Helmet replaces them. */
export function renderHead(page: SeoPage, canonicalPath: string | null, preloadHero = false): string {
  const canonical = canonicalPath ? absoluteUrl(canonicalPath) : null;
  const json = JSON.stringify(buildJsonLd(page, canonicalPath)).replace(/</g, "\\u003c");
  const { ogType, ogImage, ogImageAlt, isDefaultOgImage } = resolveSocialMedia(page);
  const lines = [
    `<title data-rh="true">${escapeHtml(page.title)}</title>`,
    `<meta name="description" data-rh="true" content="${escapeHtml(page.description)}" />`,
    `<meta name="robots" data-rh="true" content="${page.robots}" />`,
  ];
  if (canonical) {
    lines.push(`<link rel="canonical" data-rh="true" href="${escapeHtml(canonical)}" />`);
  }
  if (page.robots.startsWith("index")) {
    lines.push(
      `<link rel="alternate" type="application/rss+xml" data-rh="true" title="${escapeHtml(RSS_FEED_TITLE)}" href="${escapeHtml(RSS_FEED_URL)}" />`,
    );
  }
  lines.push(
    `<meta property="og:title" data-rh="true" content="${escapeHtml(page.title)}" />`,
    `<meta property="og:description" data-rh="true" content="${escapeHtml(page.description)}" />`,
    `<meta property="og:type" data-rh="true" content="${ogType}" />`,
  );
  if (canonical) {
    lines.push(`<meta property="og:url" data-rh="true" content="${escapeHtml(canonical)}" />`);
  }
  lines.push(`<meta property="og:image" data-rh="true" content="${escapeHtml(ogImage)}" />`);
  if (isDefaultOgImage) {
    lines.push(
      `<meta property="og:image:width" data-rh="true" content="${OG_IMAGE_WIDTH}" />`,
      `<meta property="og:image:height" data-rh="true" content="${OG_IMAGE_HEIGHT}" />`,
    );
  }
  lines.push(
    `<meta property="og:image:alt" data-rh="true" content="${escapeHtml(ogImageAlt)}" />`,
    `<meta property="og:site_name" data-rh="true" content="Athena Web Studio" />`,
    `<meta name="twitter:card" data-rh="true" content="summary_large_image" />`,
    `<meta name="twitter:title" data-rh="true" content="${escapeHtml(page.title)}" />`,
    `<meta name="twitter:description" data-rh="true" content="${escapeHtml(page.description)}" />`,
    `<meta name="twitter:image" data-rh="true" content="${escapeHtml(ogImage)}" />`,
    `<meta name="twitter:image:alt" data-rh="true" content="${escapeHtml(ogImageAlt)}" />`,
  );
  if (preloadHero) {
    lines.push(
      `<link rel="preload" as="image" href="/images/hero-480.avif" imagesrcset="/images/hero-480.avif 480w, /images/hero-768.avif 768w" imagesizes="(min-width: 1024px) 42rem, 100vw" type="image/avif" fetchpriority="high" data-rh="true" />`,
    );
  }
  lines.push(`<script type="application/ld+json" data-rh="true">${json}</script>`);
  return lines.join("\n    ");
}

export function renderSitemap(pages: SeoPage[] = indexablePages()): string {
  const urls = pages
    .map((entry) => {
      const freq = entry.path === "/" ? "weekly" : "monthly";
      const lastmod = entry.article?.datePublished
        ? `\n    <lastmod>${escapeHtml(entry.article.datePublished)}</lastmod>`
        : "";
      return `  <url>\n    <loc>${absoluteUrl(entry.path)}</loc>${lastmod}\n    <changefreq>${freq}</changefreq>\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function toRfc2822Date(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid guide date for RSS pubDate: ${isoDate}`);
  }
  return parsed.toUTCString();
}

/** Render an RSS 2.0 feed for all published guide/blog articles, newest first. */
export function renderRssFeed(guides: readonly Guide[] = GUIDES): string {
  const sorted = [...guides].sort((a, b) => b.date.localeCompare(a.date));
  const lastBuildDate = sorted.length > 0 ? toRfc2822Date(sorted[0]!.date) : new Date().toUTCString();
  const guidesUrl = absoluteUrl("/guides");

  const items = sorted
    .map((guide) => {
      const articleUrl = absoluteUrl(`/guides/${guide.slug}`);
      return [
        "    <item>",
        `      <title>${escapeHtml(guide.title)}</title>`,
        `      <link>${escapeHtml(articleUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeHtml(articleUrl)}</guid>`,
        `      <pubDate>${toRfc2822Date(guide.date)}</pubDate>`,
        `      <category>${escapeHtml(guide.category)}</category>`,
        `      <description>${escapeHtml(guide.description)}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeHtml(RSS_FEED_TITLE)}</title>`,
    `    <link>${escapeHtml(guidesUrl)}</link>`,
    "    <description>Step-by-step guides on building, designing, and publishing websites without coding on Athena Web Studio.</description>",
    "    <language>en-us</language>",
    `    <lastBuildDate>${lastBuildDate}</lastBuildDate>`,
    `    <atom:link href="${escapeHtml(RSS_FEED_URL)}" rel="self" type="application/rss+xml" />`,
    items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}