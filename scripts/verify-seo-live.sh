#!/usr/bin/env bash
# Curl checks for the public Web Studio site.
# Usage: scripts/verify-seo-live.sh [base-url]
# Default base is the production origin. Pass http://127.0.0.1:8090 to check a local nginx.
set -euo pipefail

BASE="${1:-https://webstudio.lmsathena.com}"
BASE="${BASE%/}"
# Canonicals are always the public origin, including when this script is pointed at a local preview.
CANON="${SEO_CANONICAL_ORIGIN:-https://webstudio.lmsathena.com}"
CANON="${CANON%/}"

fetch() {
  local path="$1"
  local dest="$2"
  curl -sS -o "$dest" -w '%{http_code}' --max-redirs 0 "${BASE}${path}"
}

title_of() {
  python3 - "$1" << 'PY'
import pathlib, re, sys
html = pathlib.Path(sys.argv[1]).read_text(errors="replace")
match = re.search(r"<title[^>]*>(.*?)</title>", html, re.I | re.S)
print(re.sub(r"\s+", " ", match.group(1)).strip() if match else "")
PY
}

canonical_of() {
  python3 - "$1" << 'PY'
import pathlib, re, sys
html = pathlib.Path(sys.argv[1]).read_text(errors="replace")
tag = re.search(r"<link\b[^>]*rel=[\"']canonical[\"'][^>]*>", html, re.I)
if not tag:
    sys.exit(0)
href = re.search(r"\bhref\s*=\s*(\"([^\"]*)\"|'([^']*)')", tag.group(0))
print((href.group(2) or href.group(3)) if href else "")
PY
}

h1_count() {
  python3 - "$1" << 'PY'
import pathlib, re, sys
html = pathlib.Path(sys.argv[1]).read_text(errors="replace")
print(len(re.findall(r"<h1\b", html, re.I)))
PY
}

tmpdir="$(mktemp -d)"
trap 'rm -rf "$tmpdir"' EXIT

declare -a TITLES=()
paths=("/" "/features/" "/about/")
for path in "${paths[@]}"; do
  body="$tmpdir/page.html"
  code="$(fetch "$path" "$body")"
  title="$(title_of "$body")"
  canonical="$(canonical_of "$body")"
  h1s="$(h1_count "$body")"
  expected="${CANON}${path}"
  if [[ "$code" != "200" ]]; then
    echo "FAIL $path status $code (expected 200)"
    exit 1
  fi
  if [[ -z "$title" ]]; then
    echo "FAIL $path has no title"
    exit 1
  fi
  if [[ "$canonical" != "$expected" ]]; then
    echo "FAIL $path canonical '$canonical' != '$expected'"
    exit 1
  fi
  if [[ "$h1s" != "1" ]]; then
    echo "FAIL $path has $h1s h1 elements (expected 1)"
    exit 1
  fi
  echo "OK $path [$code] title=$(printf '%s' "$title" | head -c 80) canonical=$canonical h1=$h1s"
  TITLES+=("$title")
done

if [[ "${TITLES[0]}" == "${TITLES[1]}" || "${TITLES[0]}" == "${TITLES[2]}" || "${TITLES[1]}" == "${TITLES[2]}" ]]; then
  echo "FAIL sample routes do not have unique titles: ${TITLES[*]}"
  exit 1
fi

missing="$tmpdir/missing.html"
code="$(fetch "/this-page-does-not-exist-seo-audit" "$missing")"
if [[ "$code" != "404" ]]; then
  echo "FAIL unknown URL status $code (expected 404)"
  exit 1
fi
if ! grep -qi "noindex" "$missing"; then
  echo "FAIL 404 response is missing noindex"
  exit 1
fi
echo "OK unknown URL returned 404 with noindex"

echo "SEO curl checks passed for $BASE"
