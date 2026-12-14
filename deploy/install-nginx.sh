#!/usr/bin/env bash
# Install deploy/nginx/webstudio.conf on the web server.
# Backs up the current site file, runs nginx -t, reloads, and restores the
# backup if the test or the reload fails. Skips (exit 0) when this machine
# has no nginx or no TLS certificate lines to preserve.
set -euo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  exec sudo -E bash "$0" "$@"
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TEMPLATE="$ROOT/deploy/nginx/webstudio.conf"
HEADERS_SRC="$ROOT/deploy/nginx/security-headers.conf"
SNIPPET_DIR="/etc/nginx/snippets"
SNIPPET_DST="$SNIPPET_DIR/webstudio-security-headers.conf"
AVAILABLE="/etc/nginx/sites-available/webstudio"
ENABLED="/etc/nginx/sites-enabled/webstudio"
BACKUP_ROOT="/var/backups/webstudio-nginx"
STAMP="$(date +%Y%m%d-%H%M%S)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

if [[ ! -d /etc/nginx ]]; then
  echo "WARNING: /etc/nginx is not on this machine. Nginx config was not installed."
  exit 0
fi

if [[ ! -f "$TEMPLATE" || ! -f "$HEADERS_SRC" ]]; then
  echo "ERROR: missing $TEMPLATE or $HEADERS_SRC"
  exit 1
fi

python3 - "$TEMPLATE" "$WORK/rendered.conf" << 'PY'
import pathlib, re, sys
template_path, out_path = sys.argv[1], sys.argv[2]
template = pathlib.Path(template_path).read_text()
roots = [pathlib.Path("/etc/nginx")]
texts = []
for root in roots:
    for path in root.rglob("*"):
        if not path.is_file():
            continue
        if path.suffix not in {".conf", ""} and "conf" not in path.name:
            continue
        try:
            text = path.read_text(errors="replace")
        except OSError:
            continue
        texts.append((path, text))

site = next((item for item in texts if "webstudio.lmsathena.com" in item[1]), None)
cert = key = None
search = [site] if site else []
search += texts
for path, text in search:
    if path is None:
        continue
    if cert is None:
        match = re.search(r"^\s*ssl_certificate\s+(\S.*?);", text, re.M)
        if match and "ssl_certificate_key" not in match.group(0):
            cert = match.group(1).strip()
    if key is None:
        match = re.search(r"^\s*ssl_certificate_key\s+(\S.*?);", text, re.M)
        if match:
            key = match.group(1).strip()
    if cert and key:
        break

if not cert or not key:
    pathlib.Path(out_path).write_text("")
    print("NO_CERT")
    sys.exit(0)

proxies = []
if site is not None:
    # Keep existing reverse-proxy locations so this file does not drop /api.
    for match in re.finditer(r"(^[ \t]*location\s+(?:=\s*|~\s*|~\*\s*|\^~\s*)?/api/[\s\S]*?^})", site[1], re.M):
        proxies.append(match.group(0).rstrip())
    for match in re.finditer(r"(^[ \t]*location\s+(?:=\s*|~\s*|~\*\s*|\^~\s*)?/sites/[\s\S]*?^})", site[1], re.M):
        proxies.append(match.group(0).rstrip())

rendered = template.replace("__SSL_CERTIFICATE__", cert).replace("__SSL_CERTIFICATE_KEY__", key)
if proxies:
    block = "\n".join(proxies)
    rendered = rendered.replace(
        "# BEGIN PRESERVED PROXY LOCATIONS\n    # END PRESERVED PROXY LOCATIONS",
        "# BEGIN PRESERVED PROXY LOCATIONS\n" + block + "\n    # END PRESERVED PROXY LOCATIONS",
    )
pathlib.Path(out_path).write_text(rendered)
print(f"CERT {cert}")
print(f"KEY {key}")
if site:
    print(f"PREVIOUS {site[0]}")
PY

if [[ ! -s "$WORK/rendered.conf" ]]; then
  echo "WARNING: no ssl_certificate lines found for webstudio.lmsathena.com."
  echo "Refusing to replace the live nginx site. The config remains at deploy/nginx/webstudio.conf."
  exit 0
fi

mkdir -p "$BACKUP_ROOT" "$SNIPPET_DIR" "$(dirname "$AVAILABLE")"
if [[ -e "$AVAILABLE" ]]; then
  cp -a "$AVAILABLE" "$BACKUP_ROOT/webstudio.conf.$STAMP"
fi
if [[ -e "$SNIPPET_DST" ]]; then
  cp -a "$SNIPPET_DST" "$BACKUP_ROOT/security-headers.conf.$STAMP"
fi
if [[ -L "$ENABLED" || -e "$ENABLED" ]]; then
  cp -a "$ENABLED" "$BACKUP_ROOT/webstudio-enabled.$STAMP" 2>/dev/null || true
fi

restore() {
  echo "Restoring the previous nginx site config."
  if [[ -f "$BACKUP_ROOT/webstudio.conf.$STAMP" ]]; then
    cp -a "$BACKUP_ROOT/webstudio.conf.$STAMP" "$AVAILABLE"
  else
    rm -f "$AVAILABLE"
  fi
  if [[ -f "$BACKUP_ROOT/security-headers.conf.$STAMP" ]]; then
    cp -a "$BACKUP_ROOT/security-headers.conf.$STAMP" "$SNIPPET_DST"
  else
    rm -f "$SNIPPET_DST"
  fi
  nginx -t
  systemctl reload nginx || true
}

install_files() {
  cp "$HEADERS_SRC" "$SNIPPET_DST"
  cp "$WORK/rendered.conf" "$AVAILABLE"
  ln -sfn "$AVAILABLE" "$ENABLED"
}

if nginx -V 2>&1 | grep -qi brotli; then
  python3 - "$WORK/rendered.conf" << 'PY'
import pathlib, sys
path = pathlib.Path(sys.argv[1])
text = path.read_text()
directive = """
    brotli on;
    brotli_comp_level 5;
    brotli_types text/plain text/css text/javascript application/javascript application/json application/xml image/svg+xml;
"""
needle = "    include /etc/nginx/snippets/webstudio-security-headers.conf;\n"
if "brotli on;" not in text:
    text = text.replace(needle, directive + needle, 1)
    path.write_text(text)
PY
fi

install_files
if ! nginx -t; then
  restore
  echo "ERROR: nginx -t failed. Previous config restored."
  exit 1
fi
if ! systemctl reload nginx; then
  restore
  echo "ERROR: nginx reload failed. Previous config restored."
  exit 1
fi

echo "Nginx site config installed and reloaded. Backup: $BACKUP_ROOT (stamp $STAMP)."
