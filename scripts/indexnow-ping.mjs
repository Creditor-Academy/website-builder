#!/usr/bin/env node
// IndexNow ping: tells Bing (and through it Yahoo, DuckDuckGo, Ecosia), Yandex, Seznam, Naver
// and Yep that pages on this site are new or changed. Free, no account needed.
// Usage:
//   node scripts/indexnow-ping.mjs                 # submit every URL in the live sitemap
//   node scripts/indexnow-ping.mjs --wait          # first wait until the key file is live (after a deploy)
//   node scripts/indexnow-ping.mjs --dry-run       # list what would be sent, send nothing
//   node scripts/indexnow-ping.mjs https://HOST/a https://HOST/b   # submit only these URLs
// Env overrides: INDEXNOW_HOST, INDEXNOW_KEY, INDEXNOW_SITEMAP, INDEXNOW_DELAY_SECONDS.
// Needs Node 18+ (built-in fetch). It never runs during the build.

const HOST = process.env.INDEXNOW_HOST || 'webstudio.lmsathena.com';
const KEY = process.env.INDEXNOW_KEY || '0d84ad4eb8d560b7d24e52dd1ee318c8';
const SITEMAP = process.env.INDEXNOW_SITEMAP || `https://${HOST}/sitemap.xml`;
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const wait = args.includes('--wait');
const explicit = args.filter((a) => /^https:\/\//.test(a));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function keyIsLive() {
  try {
    const res = await fetch(KEY_LOCATION, { redirect: 'manual', headers: { 'cache-control': 'no-cache' } });
    if (res.status !== 200) return false;
    return (await res.text()).trim() === KEY;
  } catch {
    return false;
  }
}

async function sitemapUrls(url, seen = new Set()) {
  if (seen.has(url)) return [];
  seen.add(url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Sitemap ${url} returned ${res.status}`);
  const xml = await res.text();
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  if (/<sitemapindex[\s>]/.test(xml)) {
    const out = [];
    for (const child of locs) out.push(...(await sitemapUrls(child, seen)));
    return out;
  }
  return locs;
}

async function main() {
  const delay = Number(process.env.INDEXNOW_DELAY_SECONDS || 0);
  if (delay > 0) {
    console.log(`Waiting ${delay}s for the deploy to finish...`);
    await sleep(delay * 1000);
  }
  if (wait) {
    for (let i = 0; i < 30 && !(await keyIsLive()); i++) {
      console.log(`Key file not live yet (${KEY_LOCATION}), retrying in 30s...`);
      await sleep(30000);
    }
  }
  if (!(await keyIsLive())) {
    console.error(`Key file ${KEY_LOCATION} is not live or does not contain the key. Deploy first, then rerun.`);
    process.exit(dryRun ? 0 : 1);
  }
  let urls = explicit.length ? explicit : await sitemapUrls(SITEMAP);
  urls = [...new Set(urls)].filter((u) => {
    try {
      const p = new URL(u);
      return p.protocol === 'https:' && p.hostname === HOST;
    } catch {
      return false;
    }
  });
  if (!urls.length) {
    console.error('No URLs on this host to submit.');
    process.exit(1);
  }
  console.log(`${urls.length} URL(s) for ${HOST}`);
  if (dryRun) {
    urls.forEach((u) => console.log('  ' + u));
    return;
  }
  for (let i = 0; i < urls.length; i += 10000) {
    const urlList = urls.slice(i, i + 10000);
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList }),
    });
    const body = (await res.text()).slice(0, 300);
    console.log(`IndexNow answered ${res.status} for ${urlList.length} URL(s) ${body}`);
    // 200 = OK, 202 = accepted (key check pending). 400/403/422/429 = something to fix.
    if (![200, 202].includes(res.status)) process.exit(1);
  }
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
