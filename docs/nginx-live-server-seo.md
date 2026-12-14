# Live nginx for webstudio.lmsathena.com: SEO fixes (server team)

The installable site file is `deploy/nginx/webstudio.conf`. Jenkins runs
`deploy/install-nginx.sh` after the dist rsync: it backs up the current site
file, keeps the TLS certificate lines and any `/api/` or `/sites/` proxy
blocks, runs `nginx -t`, reloads, and restores the backup if that fails.
It also 301s HTTP and `www` to `https://webstudio.lmsathena.com`, gzips
JavaScript, and sets an immutable cache on `/assets/`.

`nginx.conf` in this repo has the same location rules for a single HTTP
server. The live server
(Jenkins deploys to `/var/www/frontend/website-builder/dist`) needs the same
lines in its site config, because today it answers

```
https://webstudio.lmsathena.com/pricing  ->  301  Location: http://webstudio.lmsathena.com/pricing/
```

(same for /services, /about, /blog, /careers, /help, /status, /start). Google
is sent from https to http, and Search Console reports these pages as
"Page with redirect".

## 1. Relative redirects (stops the jump to http)

Inside the `server { }` block for `webstudio.lmsathena.com`:

```nginx
absolute_redirect off;
port_in_redirect off;
```

## 2. One URL per page

Every public page's canonical URL and sitemap entry now ends with `/`
(`/pricing/`, `/features/`, ...). Add, above `location / { ... }`:

```nginx
location ~ ^/(features|templates|resources|privacy-policy|terms-of-service|contact|pricing|services|about|blog|careers|help|status|start|guides|guides/[a-z0-9-]+)$ {
    return 301 /$1/$is_args$args;
}
```

and make sure `location /` uses the repo's
`try_files $uri $uri/index.html =404;` (not `$uri/ /index.html`).

## 3. Unknown URLs must be a real 404 (not the home page)

Today the live server answers an unknown path such as
`/this-does-not-exist`, `/dashboard` and the IndexNow key file URL with
**HTTP 200 and the home page HTML** (single-page-app fallback). That makes
every typo URL a duplicate of the home page and stops search engines reading
the IndexNow key file. The repo's `nginx.conf` already does the right thing:

```nginx
location / {
    try_files $uri $uri/index.html =404;
    error_page 404 /404.html;
}
location = /404.html { internal; }
```

and keeps `/dashboard`, `/admin`, `/builder`, `/template-builder`, `/editor`,
`/auth` on `/app.html` (noindex) for signed-in users. Replace the live
`location /` fallback (`try_files ... /index.html`) with the block above.

## Check after `sudo nginx -t && sudo systemctl reload nginx`

```bash
curl -sI https://webstudio.lmsathena.com/pricing | grep -iE '^(HTTP|location)'
# 301, location: /pricing/
curl -s -o /dev/null -w '%{http_code}\n' https://webstudio.lmsathena.com/pricing/   # 200
curl -s https://webstudio.lmsathena.com/sitemap.xml | grep -c '<loc>https://webstudio.lmsathena.com/'   # 15
```

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://webstudio.lmsathena.com/this-does-not-exist   # 404
curl -sI https://webstudio.lmsathena.com/login | grep -iE '^(HTTP|location)'                      # 200, no redirect
# IndexNow key file (the .txt in public/) must be plain text, not HTML:
curl -sI https://webstudio.lmsathena.com/<key>.txt | grep -i '^content-type'                     # text/plain
```

Then in Search Console (property `https://webstudio.lmsathena.com/`) resubmit
`sitemap.xml`.

## 4. WS-001: sign-in from `/login` must stay on https (QA, 11 Dec 2026)

QA (WS-001, Critical): opening `/login` (no trailing slash) redirected to
http and sign-in then failed with "Incorrect email or password". On 14 Dec the
live server still answers `/login` with a redirect to `/login/`, which means
its `location /` still uses `$uri/` (a directory redirect) instead of the
repo's rule. Behind the TLS proxy that redirect can come back as `http://`,
and on http the Secure session and CSRF cookies are not sent.

Add above `location / { ... }` (and apply sections 1 and 3 if not done yet):

```nginx
location ~ ^/(login|reset-password|verify-email)/?$ {
    try_files /$1/index.html /app.html;
}
```

The frontend now also moves any http page on the public host to https before
the app starts (`src/lib/httpsGuard.ts`), and keeps an `http://` API base on
https when the page is on https. That covers a stray redirect, but the server
rule is the real fix.

Check after `sudo nginx -t && sudo systemctl reload nginx`:

```bash
curl -sI https://webstudio.lmsathena.com/login  | grep -iE '^(HTTP|location)'   # 200, no location
curl -sI https://webstudio.lmsathena.com/login/ | grep -iE '^(HTTP|location)'   # 200, no location
curl -sI http://webstudio.lmsathena.com/login   | grep -iE '^(HTTP|location)'   # 301 to https://... (TLS proxy)
```

Then sign in on https://webstudio.lmsathena.com/login with the QA account and
confirm the address bar stays on https and the dashboard opens.
