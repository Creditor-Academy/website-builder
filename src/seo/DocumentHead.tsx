import { useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import {
  absoluteUrl,
  buildJsonLd,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  RSS_FEED_TITLE,
  RSS_FEED_URL,
  resolveSeo,
  resolveSocialMedia,
} from "./metadata";

const AUTH_PATHS = ["/login", "/reset-password", "/verify-email", "/auth"];

function hidesQuery(pathname: string): boolean {
  return AUTH_PATHS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/** One title, description, canonical, Open Graph set, Twitter set, and JSON-LD per route. */
export default function DocumentHead() {
  const { pathname, search } = useLocation();
  const { page, canonicalPath } = resolveSeo(pathname);
  const canonical = canonicalPath ? absoluteUrl(canonicalPath) : undefined;
  const { ogType, ogImage, ogImageAlt, isDefaultOgImage } = resolveSocialMedia(page);
  const jsonLd = buildJsonLd(page, canonicalPath);
  const firstView = useRef(true);

  useEffect(() => {
    document.title = page.title;
    // GTM's container records the first view. Pushing again here double-counts it.
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    const host = window as Window & { dataLayer?: Record<string, unknown>[] };
    const dataLayer = (host.dataLayer = host.dataLayer || []);
    const pagePath = hidesQuery(pathname) ? pathname : `${pathname}${search}`;
    const origin = window.location.origin;
    dataLayer.push({
      event: "page_view",
      page_title: document.title,
      page_path: pagePath,
      page_location: `${origin}${pagePath}`,
    });
  }, [pathname, page.title, search]);

  return (
    <Helmet>
      <title>{page.title}</title>
      <meta name="description" content={page.description} />
      <meta name="robots" content={page.robots} />
      {canonical ? <link rel="canonical" href={canonical} /> : null}
      {page.robots.startsWith("index") ? (
        <link rel="alternate" type="application/rss+xml" title={RSS_FEED_TITLE} href={RSS_FEED_URL} />
      ) : null}
      <meta property="og:title" content={page.title} />
      <meta property="og:description" content={page.description} />
      <meta property="og:type" content={ogType} />
      {canonical ? <meta property="og:url" content={canonical} /> : null}
      <meta property="og:image" content={ogImage} />
      {isDefaultOgImage ? <meta property="og:image:width" content={String(OG_IMAGE_WIDTH)} /> : null}
      {isDefaultOgImage ? <meta property="og:image:height" content={String(OG_IMAGE_HEIGHT)} /> : null}
      <meta property="og:image:alt" content={ogImageAlt} />
      <meta property="og:site_name" content="Athena Web Studio" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={page.title} />
      <meta name="twitter:description" content={page.description} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content={ogImageAlt} />
      {page.path === "/" ? (
        <link
          rel="preload"
          as="image"
          href="/images/hero-480.avif"
          imageSrcSet="/images/hero-480.avif 480w, /images/hero-768.avif 768w"
          imageSizes="(min-width: 1024px) 42rem, 100vw"
          type="image/avif"
          fetchPriority="high"
        />
      ) : null}
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
    </Helmet>
  );
}