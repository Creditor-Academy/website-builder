import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const manifest = JSON.parse(fs.readFileSync(path.join(dist, "seo-manifest.json"), "utf8"));

const APP_PREFIXES = ["/dashboard", "/admin", "/builder", "/template-builder", "/editor", "/auth"];
const ASSET_EXT = /\.(js|css|png|jpg|jpeg|gif|ico|svg|webp|mp4|webm|woff|woff2|ttf|eot|map)$/i;

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const types = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json",
    ".xml": "application/xml",
    ".txt": "text/plain; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".mp4": "video/mp4",
  };
  return types[ext] || "application/octet-stream";
}

function safeFile(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const rel = path.normalize(decoded).replace(/^(\.\.[/\\])+/, "");
  const file = path.join(dist, rel);
  if (!file.startsWith(dist)) return null;
  return file;
}

function existsFile(file) {
  return Boolean(file && fs.existsSync(file) && fs.statSync(file).isFile());
}

/**
 * mode "preview" falls unknown routes back to index.html so Puppeteer can render the SPA.
 * mode "nginx" follows nginx.conf: app shells stay on app.html, everything else unknown is 404.
 */
function resolveRequest(urlPath, mode) {
  const pathname = decodeURIComponent(urlPath.split("?")[0]) || "/";
  const app = APP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  if (app) return { status: 200, file: path.join(dist, "app.html") };

  if (pathname === "/") return { status: 200, file: path.join(dist, "index.html") };

  const direct = safeFile(pathname);
  if (existsFile(direct)) return { status: 200, file: direct };

  const nested = safeFile(path.posix.join(pathname, "index.html"));
  if (existsFile(nested)) return { status: 200, file: nested };

  if (ASSET_EXT.test(pathname)) return { status: 404, file: null };
  if (mode === "nginx") return { status: 404, file: path.join(dist, "404.html") };
  return { status: 200, file: path.join(dist, "index.html") };
}

function startServer(mode) {
  const server = http.createServer((req, res) => {
    const resolved = resolveRequest(req.url || "/", mode);
    if (!resolved.file) {
      res.writeHead(resolved.status);
      res.end();
      return;
    }
    res.writeHead(resolved.status, { "Content-Type": contentType(resolved.file) });
    fs.createReadStream(resolved.file).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      resolve({ server, origin: `http://127.0.0.1:${port}` });
    });
  });
}

function readEnvId() {
  if (process.env.VITE_GTM_ID) return process.env.VITE_GTM_ID.trim();
  for (const filename of [".env.production", ".env.local", ".env"]) {
    const file = path.join(root, filename);
    if (fs.existsSync(file)) {
      const text = fs.readFileSync(file, "utf8");
      const match = text.match(/^VITE_GTM_ID=(.+)$/m);
      if (match && match[1].trim()) return match[1].trim();
    }
  }
  return "GTM-MKBC8X8W";
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** 404 is rendered after home overwrites dist/index.html, so restore a blocking stylesheet. */
function blockingStylesheet(html) {
  const stripped = html.replace(/<noscript><link rel="stylesheet" href="\/assets\/[^"]+\.css"><\/noscript>/g, "");
  return stripped.replace(
    /<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/g,
    '<link rel="stylesheet" crossorigin href="$1">',
  );
}

/** Marketing HTML only. app.html, login, and 404 keep a blocking stylesheet and modulepreload. */
function deferMarketingDocument(html) {
  const withoutPreload = html.replace(/<link rel="modulepreload"[^>]*>/g, "");
  return withoutPreload.replace(
    /<link rel="stylesheet"([^>]*?)href="(\/assets\/[^"]+\.css)"([^>]*)>/g,
    (full, before, href, after) => {
      if (full.includes('onload="this.media=')) return full;
      return `<link rel="stylesheet"${before}href="${href}" media="print" onload="this.media='all'"${after}><noscript><link rel="stylesheet" href="${href}"></noscript>`;
    },
  );
}

function countTags(html, pattern) {
  return [...html.matchAll(pattern)].length;
}

function assertDocument(html, { title, canonical, indexable, gtmId, minWords }) {
  const titles = [...html.matchAll(/<title[^>]*>([^<]*)<\/title>/gi)].map((match) => match[1].trim());
  if (titles.length !== 1) throw new Error(`expected 1 title, found ${titles.length}: ${titles.join(" | ")}`);
  if (titles[0] !== title) throw new Error(`title "${titles[0]}" !== "${title}"`);
  if (title.length >= 60) throw new Error(`title is ${title.length} characters`);

  const descriptions = [...html.matchAll(/<meta[^>]*name=["']description["'][^>]*>/gi)];
  if (descriptions.length !== 1) throw new Error(`expected 1 description, found ${descriptions.length}`);
  const description = descriptions[0][0].match(/content=["']([^"']*)["']/i)?.[1] ?? "";
  if (description.length === 0 || description.length >= 155) {
    throw new Error(`description length ${description.length}`);
  }

  const canonicals = [...html.matchAll(/<link[^>]*rel=["']canonical["'][^>]*>/gi)];
  if (canonical) {
    if (canonicals.length !== 1 || !canonicals[0][0].includes(canonical)) {
      throw new Error(`canonical missing ${canonical}`);
    }
  } else if (canonicals.length !== 0) {
    throw new Error("404 document should not declare a canonical");
  }

  for (const name of ["og:title", "og:description", "og:image"]) {
    if (countTags(html, new RegExp(`<meta[^>]*property=["']${name}["'][^>]*>`, "gi")) !== 1) {
      throw new Error(`expected one ${name}`);
    }
  }
  if (canonical && countTags(html, /<meta[^>]*property=["']og:url["'][^>]*>/gi) !== 1) {
    throw new Error("expected one og:url");
  }
  for (const name of ["twitter:card", "twitter:title", "twitter:description", "twitter:image"]) {
    if (countTags(html, new RegExp(`<meta[^>]*name=["']${name}["'][^>]*>`, "gi")) !== 1) {
      throw new Error(`expected one ${name}`);
    }
  }

  const h1s = [...html.matchAll(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi)];
  if (h1s.length !== 1) throw new Error(`expected 1 h1, found ${h1s.length}`);

  if (!html.includes("noindex") && indexable === false) throw new Error("missing noindex");
  if (indexable && html.includes("noindex")) throw new Error("indexable page is noindex");

  if (!html.includes(`gtm.js?id='+i+dl`)) {
    if (!html.includes(`id=${gtmId}`) && !html.includes(`'${gtmId}'`)) {
      throw new Error("GTM container id from VITE_GTM_ID is missing");
    }
  }
  if (!html.includes(gtmId)) throw new Error("built HTML does not contain the GTM id");
  if (html.includes("googletagmanager.com/gtag") || html.includes("gtag/js")) {
    throw new Error("gtag.js must not be installed");
  }
  const headEnd = html.toLowerCase().indexOf("</head>");
  const gtm = html.indexOf("googletagmanager.com/gtm.js");
  const titleAt = html.toLowerCase().indexOf("<title");
  if (gtm < 0 || gtm > headEnd || gtm > titleAt) {
    throw new Error("GTM script is not in the head before the title");
  }
  const bodyAt = html.toLowerCase().indexOf("<body");
  const noscript = html.indexOf("googletagmanager.com/ns.html");
  const rootAt = html.indexOf('id="root"');
  if (noscript < bodyAt || (rootAt !== -1 && noscript > rootAt)) {
    throw new Error("GTM noscript iframe is not immediately after <body>");
  }

  const words = stripTags(html).split(" ").filter(Boolean);
  if (words.length < minWords) throw new Error(`only ${words.length} words in the document`);
}

async function prerender(origin) {
  const browser = await puppeteer.launch({
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1366, height: 900 });
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      const url = request.url();
      if (url.startsWith(origin) || url.startsWith("data:") || url.startsWith("blob:")) request.continue();
      else request.abort().catch(() => undefined);
    });

    const jobs = [
      ...manifest.content.map((entry) => ({ ...entry, url: entry.path, deferStyles: true })),
      { ...manifest.notFound, url: manifest.notFound.path, deferStyles: false },
    ];

    for (const job of jobs) {
      const target = new URL(job.url, origin).toString();
      console.log(`prerender ${target}`);
      await page.goto(target, { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForSelector("h1", { timeout: 20000 });
      await page.evaluate(() => {
        const keepLast = (selector) => {
          const nodes = [...document.head.querySelectorAll(selector)];
          nodes.slice(0, -1).forEach((node) => node.remove());
        };
        keepLast("title");
        keepLast('meta[name="description"]');
        keepLast('meta[name="robots"]');
        keepLast('link[rel="canonical"]');
        keepLast('meta[property="og:title"]');
        keepLast('meta[property="og:description"]');
        keepLast('meta[property="og:type"]');
        keepLast('meta[property="og:url"]');
        keepLast('meta[property="og:image"]');
        keepLast('meta[name="twitter:card"]');
        keepLast('meta[name="twitter:title"]');
        keepLast('meta[name="twitter:description"]');
        keepLast('meta[name="twitter:image"]');
        const jsonLd = [...document.querySelectorAll('script[type="application/ld+json"]')];
        jsonLd.slice(0, -1).forEach((node) => node.remove());
        // The snippet inserts a gtm.js tag while the page is open. Saving that tag
        // plus the snippet would load the container twice. Keep the snippet only.
        document.querySelectorAll('script[src*="googletagmanager.com/gtm.js"]').forEach((node) => node.remove());
      });
      const h1Count = await page.$$eval("h1", (nodes) => nodes.length);
      if (h1Count !== 1) {
        const texts = await page.$$eval("h1", (nodes) => nodes.map((node) => node.textContent?.trim() ?? ""));
        throw new Error(`${job.url} rendered ${h1Count} h1 elements: ${texts.join(" | ")}`);
      }
      const html = await page.content();
      const saved = job.deferStyles ? deferMarketingDocument(html) : blockingStylesheet(html);
      fs.writeFileSync(path.join(dist, job.file), saved);
    }
  } finally {
    await browser.close();
  }
}

async function fetchText(origin, urlPath) {
  const response = await fetch(new URL(urlPath, origin));
  return { status: response.status, html: await response.text(), type: response.headers.get("content-type") || "" };
}

async function verify(gtmId) {
  const source = fs.readFileSync(path.join(root, "index.html"), "utf8");
  if (source.includes(gtmId)) {
    throw new Error("index.html hardcodes the GTM id. It must come from VITE_GTM_ID at build time.");
  }
  const robots = fs.readFileSync(path.join(dist, "robots.txt"), "utf8");
  if (!robots.includes("Sitemap: https://webstudio.lmsathena.com/sitemap.xml")) {
    throw new Error("robots.txt does not point at the sitemap");
  }
  const sitemap = fs.readFileSync(path.join(dist, "sitemap.xml"), "utf8");
  for (const blocked of ["/login", "/dashboard", "/builder", "/editor", "/admin", "/reset-password", "/blog/", "/services/", "/careers/", "/help/", "/status/", "/start/"]) {
    if (sitemap.includes(blocked)) throw new Error(`sitemap includes non-indexable ${blocked}`);
  }
  if (!sitemap.includes("https://webstudio.lmsathena.com/")) {
    throw new Error("sitemap is missing the home page");
  }
  for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    if (!loc.startsWith("https://webstudio.lmsathena.com/")) throw new Error(`sitemap URL is not https on the main host: ${loc}`);
    if (!loc.endsWith("/")) throw new Error(`sitemap URL has no trailing slash (canonical form): ${loc}`);
  }

  const llmsPath = path.join(dist, "llms.txt");
  if (!fs.existsSync(llmsPath)) throw new Error("llms.txt is missing from dist");
  const llms = fs.readFileSync(llmsPath, "utf8");
  if (!llms.includes("12315 NE 97th St") || !llms.includes("$99") || llms.includes("@")) {
    throw new Error("llms.txt must include the office and prices and must not include an email");
  }
  const rssPath = path.join(dist, "rss.xml");
  if (!fs.existsSync(rssPath)) throw new Error("rss.xml is missing from dist");
  const rss = fs.readFileSync(rssPath, "utf8");
  if (!rss.includes('<rss version="2.0"') || !rss.includes("<channel>")) {
    throw new Error("rss.xml is missing RSS 2.0 root/channel elements");
  }
  if (!rss.includes('<atom:link href="https://webstudio.lmsathena.com/rss.xml" rel="self" type="application/rss+xml"')) {
    throw new Error("rss.xml is missing self atom:link");
  }
  const rssItems = [...rss.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
  if (rssItems.length === 0) throw new Error("rss.xml has no <item> entries");
  for (const itemXml of rssItems) {
    const linkMatch = itemXml.match(/<link>([^<]+)<\/link>/);
    const guidMatch = itemXml.match(/<guid isPermaLink="true">([^<]+)<\/guid>/);
    const pubDateMatch = itemXml.match(/<pubDate>([^<]+)<\/pubDate>/);
    const titleMatch = itemXml.match(/<title>([^<]+)<\/title>/);
    const descMatch = itemXml.match(/<description>([^<]+)<\/description>/);
    if (!titleMatch?.[1]?.trim() || !descMatch?.[1]?.trim()) {
      throw new Error("rss.xml item is missing title or description");
    }
    if (!linkMatch?.[1]?.startsWith("https://webstudio.lmsathena.com/guides/") || !linkMatch[1].endsWith("/")) {
      throw new Error(`rss.xml item link is not canonical: ${linkMatch?.[1]}`);
    }
    if (guidMatch?.[1] !== linkMatch[1]) {
      throw new Error(`rss.xml item guid does not match link: ${guidMatch?.[1]}`);
    }
    if (!pubDateMatch?.[1] || Number.isNaN(Date.parse(pubDateMatch[1]))) {
      throw new Error(`rss.xml item has invalid pubDate: ${pubDateMatch?.[1]}`);
    }
  }
  for (const [, loc] of sitemap.matchAll(/<loc>(https:\/\/webstudio\.lmsathena\.com\/guides\/[^<]+\/)<\/loc>/g)) {
    if (!rss.includes(`<link>${loc}</link>`)) {
      throw new Error(`rss.xml is missing guide article ${loc}`);
    }
  }

  const marketing = new Set(["/", "/features", "/templates", "/resources", "/contact", "/privacy-policy", "/terms-of-service", "/pricing", "/about", "/guides"]);
  const slashPages = ["features", "templates", "resources", "contact", "privacy-policy", "terms-of-service", "pricing", "services", "about", "blog", "careers", "help", "status", "start", "guides"];
  for (const guideFile of ["ws-visual-canvas.webp", "ws-templates-library.webp", "ws-mobile-view.webp"]) {
    if (!fs.existsSync(path.join(dist, "images", "guides", guideFile))) throw new Error(`guide image ${guideFile} is missing from dist`);
  }
  if (!fs.existsSync(path.join(dist, "og", "web-studio-home.jpg"))) throw new Error("og image file is missing from dist");
  for (const entry of manifest.content) {
    const html = fs.readFileSync(path.join(dist, entry.file), "utf8");
    const canonical = entry.path === "/"
      ? "https://webstudio.lmsathena.com/"
      : `https://webstudio.lmsathena.com${entry.path}`;
    const indexable = typeof entry.indexable === "boolean"
      ? entry.indexable
      : !["/login", "/reset-password", "/verify-email"].includes(entry.path);
    assertDocument(html, {
      title: entry.title,
      canonical,
      indexable,
      gtmId,
      minWords: entry.path.startsWith("/guides/") ? 400 : marketing.has(entry.path) || entry.path === "/guides" ? 80 : 12,
    });
    const expectedSocialImage = entry.ogImage || "https://webstudio.lmsathena.com/og/web-studio-home.jpg";
    if (!html.includes(expectedSocialImage)) {
      throw new Error(`${entry.path} is missing the ${expectedSocialImage} social image`);
    }
    if (indexable && (!html.includes('type="application/rss+xml"') || !html.includes("https://webstudio.lmsathena.com/rss.xml"))) {
      throw new Error(`${entry.path} is missing the RSS auto-discovery <link>`);
    }
    for (const slug of slashPages) {
      // The quote must follow the path. href="/features/" is the canonical form
      // and also contains the bare string href="/features".
      if (new RegExp(`href=["']/${slug}["']`).test(html)) {
        throw new Error(`${entry.path} links to /${slug} without the trailing slash (canonical form is /${slug}/)`);
      }
    }
    if (entry.path === "/" && !html.includes('"@type":"SoftwareApplication"')) {
      throw new Error("home page is missing SoftwareApplication JSON-LD");
    }
    if (entry.path === "/" && !html.includes("12315 NE 97th St")) {
      throw new Error("home JSON-LD is missing the Kirkland office address");
    }
    if (html.includes("hello@") || html.includes("+1 (425)")) {
      throw new Error(`${entry.path} publishes an email address or phone number`);
    }
    if (entry.path === "/pricing" && (html.includes("$19") || html.includes("14-day") || html.includes("14 day"))) {
      throw new Error("pricing page still has the old plan prices or trial length");
    }
    if (entry.path !== "/" && html.includes("SoftwareApplication")) {
      throw new Error(`${entry.path} should not repeat SoftwareApplication JSON-LD`);
    }
  }

  const notFoundHtml = fs.readFileSync(path.join(dist, manifest.notFound.file), "utf8");
  assertDocument(notFoundHtml, {
    title: manifest.notFound.title,
    canonical: null,
    indexable: false,
    gtmId,
    minWords: 8,
  });

  for (const entry of manifest.shells) {
    const html = fs.readFileSync(path.join(dist, entry.file), "utf8");
    assertDocument(html, {
      title: entry.title,
      canonical: `https://webstudio.lmsathena.com${entry.path}`,
      indexable: entry.indexable,
      gtmId,
      minWords: 8,
    });
    if (html.includes('id="root"></div>') || !html.includes("<h1")) {
      throw new Error(`${entry.path} shell is missing rendered content`);
    }
  }

  const hosted = await startServer("nginx");
  try {
    const missing = await fetchText(hosted.origin, "/this-page-does-not-exist");
    if (missing.status !== 404) throw new Error(`unknown URL returned ${missing.status}, expected 404`);
    if (!missing.html.includes("Page not found") || !missing.html.includes("noindex")) {
      throw new Error("404 response is missing the noindex page");
    }
    const home = await fetchText(hosted.origin, "/");
    if (home.status !== 200 || !home.html.includes(gtmId)) throw new Error("home page did not serve the prerendered HTML");
    const features = await fetchText(hosted.origin, "/features");
    if (features.status !== 200 || !features.html.includes("Features — Web Studio")) {
      throw new Error("features route did not serve its own HTML");
    }
    const dashboard = await fetchText(hosted.origin, "/dashboard");
    if (dashboard.status !== 200 || !dashboard.html.includes("noindex")) {
      throw new Error("dashboard should stay on the noindex app shell");
    }
    const builder = await fetchText(hosted.origin, "/builder/example");
    if (builder.status !== 200 || !builder.html.includes("noindex")) {
      throw new Error("builder should stay on the noindex app shell");
    }
    const asset = await fetchText(hosted.origin, "/assets/missing-file.png");
    if (asset.status !== 404) throw new Error("missing asset should be a real 404");
    const rssRes = await fetchText(hosted.origin, "/rss.xml");
    if (rssRes.status !== 200 || !rssRes.html.includes('<rss version="2.0"')) {
      throw new Error(`/rss.xml returned ${rssRes.status}, expected 200 RSS XML`);
    }
    console.log("verified titles, canonicals, one h1, GTM id, sitemap, rss.xml, and HTTP 404");
  } finally {
    await new Promise((resolve) => hosted.server.close(resolve));
  }
}

const gtmId = readEnvId();
if (!/^GTM-[A-Z0-9]+$/.test(gtmId)) throw new Error(`invalid VITE_GTM_ID ${gtmId}`);

const preview = await startServer("preview");
try {
  await prerender(preview.origin);
} finally {
  await new Promise((resolve) => preview.server.close(resolve));
}
fs.rmSync(path.join(dist, "seo-manifest.json"), { force: true });
await verify(gtmId);
