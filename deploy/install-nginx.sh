#!/usr/bin/env bash
# Render deploy/nginx/webstudio.conf from the live site file.
#
# DevOps runs this by hand. Jenkins does not. Default is a dry run that
# prints the result and does not reload nginx.
#
#   python3 deploy/render_nginx_site.py --template deploy/nginx/webstudio.conf --nginx-root /etc/nginx
#   sudo bash deploy/install-nginx.sh --apply
#
# --apply refuses to run unless it is already root (no sudo re-exec) and
# refuses to install when the webstudio server file has no ssl_certificate
# of its own. A certificate from another vhost is never substituted.
set -euo pipefail

APPLY=0
if [[ "${1:-}" == "--apply" ]]; then
  APPLY=1
elif [[ -n "${1:-}" ]]; then
  echo "Usage: deploy/install-nginx.sh [--apply]"
  exit 2
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TEMPLATE="$ROOT/deploy/nginx/webstudio.conf"
HEADERS_SRC="$ROOT/deploy/nginx/security-headers.conf"
RENDER="$ROOT/deploy/render_nginx_site.py"

if [[ ! -f "$TEMPLATE" || ! -f "$HEADERS_SRC" || ! -f "$RENDER" ]]; then
  echo "ERROR: missing deploy/nginx files."
  exit 1
fi

if [[ "$APPLY" -eq 0 ]]; then
  python3 "$RENDER" --template "$TEMPLATE" --nginx-root /etc/nginx
  exit 0
fi

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Refusing to install. DevOps applies this by hand as root: sudo bash deploy/install-nginx.sh --apply"
  exit 1
fi

if [[ ! -d /etc/nginx ]]; then
  echo "WARNING: /etc/nginx is not on this machine. Nothing was installed."
  exit 0
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
if ! python3 "$RENDER" --template "$TEMPLATE" --nginx-root /etc/nginx --out "$WORK/rendered.conf"; then
  echo "ERROR: could not render a balanced nginx config. Nothing was installed."
  exit 1
fi
if [[ ! -s "$WORK/rendered.conf" ]]; then
  echo "WARNING: the webstudio server file has no ssl_certificate of its own."
  echo "Refusing to install a port-80 https redirect. Nothing was changed."
  exit 0
fi

SNIPPET_DIR="/etc/nginx/snippets"
SNIPPET_DST="$SNIPPET_DIR/webstudio-security-headers.conf"
AVAILABLE="/etc/nginx/sites-available/webstudio"
ENABLED="/etc/nginx/sites-enabled/webstudio"
BACKUP_ROOT="/var/backups/webstudio-nginx"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_ROOT" "$SNIPPET_DIR" "$(dirname "$AVAILABLE")"
if [[ -e "$AVAILABLE" ]]; then
  cp -a "$AVAILABLE" "$BACKUP_ROOT/webstudio.conf.$STAMP"
fi
if [[ -e "$SNIPPET_DST" ]]; then
  cp -a "$SNIPPET_DST" "$BACKUP_ROOT/security-headers.conf.$STAMP"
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
  nginx -t || true
  systemctl reload nginx || true
}

cp "$HEADERS_SRC" "$SNIPPET_DST"
cp "$WORK/rendered.conf" "$AVAILABLE"
ln -sfn "$AVAILABLE" "$ENABLED"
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
