#!/usr/bin/env python3
"""Render deploy/nginx/webstudio.conf for one existing site file.

Certificates are taken only from the nginx file that already has
server_name webstudio.lmsathena.com. Another vhost's certificate is never
used. If that site file has no ssl_certificate, rendering stops: TLS is
assumed to end at a proxy, and this template's port-80 https redirect must
not be installed.

Proxy locations named /api or /sites (with or without a trailing slash, and
with nested braces) are copied from that same file.
"""

from __future__ import annotations

import argparse
import pathlib
import re
import sys

HOST_RE = re.compile(r"server_name\s+[^;]*\bwebstudio\.lmsathena\.com\b")
CERT_RE = re.compile(r"^\s*ssl_certificate\s+(\S.*?);", re.M)
KEY_RE = re.compile(r"^\s*ssl_certificate_key\s+(\S.*?);", re.M)
LOCATION_RE = re.compile(
    r"^[ \t]*location\s+(?:=\s*|~\s*|~\*\s*|\^~\s*)?(/api\b|/sites\b)",
    re.M,
)


def braces_balanced(text: str) -> bool:
    depth = 0
    for char in text:
        if char == "{":
            depth += 1
        elif char == "}":
            depth -= 1
            if depth < 0:
                return False
    return depth == 0


def find_site_file(nginx_root: pathlib.Path) -> pathlib.Path | None:
    if not nginx_root.is_dir():
        return None
    matches: list[pathlib.Path] = []
    for path in nginx_root.rglob("*"):
        if not path.is_file():
            continue
        try:
            text = path.read_text(errors="replace")
        except OSError:
            continue
        if HOST_RE.search(text):
            matches.append(path)
    if not matches:
        return None
    return sorted(matches, key=lambda item: (len(item.parts), str(item)))[0]


def certificates(text: str) -> tuple[str, str] | None:
    cert = CERT_RE.search(text)
    key = KEY_RE.search(text)
    if not cert or not key:
        return None
    if "ssl_certificate_key" in cert.group(0):
        return None
    return cert.group(1).strip(), key.group(1).strip()


def extract_proxy_locations(text: str) -> list[str]:
    blocks: list[str] = []
    for match in LOCATION_RE.finditer(text):
        start = match.start()
        brace = text.find("{", match.end())
        if brace < 0:
            continue
        depth = 0
        for index in range(brace, len(text)):
            char = text[index]
            if char == "{":
                depth += 1
            elif char == "}":
                depth -= 1
                if depth == 0:
                    blocks.append(text[start : index + 1].rstrip())
                    break
    return blocks


def render(template: str, site_text: str | None) -> str | None:
    if site_text is None:
        return None
    pair = certificates(site_text)
    if pair is None:
        return None
    cert, key = pair
    rendered = template.replace("__SSL_CERTIFICATE_KEY__", key).replace("__SSL_CERTIFICATE__", cert)
    proxies = extract_proxy_locations(site_text)
    if proxies:
        rendered = rendered.replace(
            "# BEGIN PRESERVED PROXY LOCATIONS\n    # END PRESERVED PROXY LOCATIONS",
            "# BEGIN PRESERVED PROXY LOCATIONS\n" + "\n".join(proxies) + "\n    # END PRESERVED PROXY LOCATIONS",
        )
    if not braces_balanced(rendered):
        raise ValueError("rendered nginx config has unbalanced braces")
    return rendered


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--template", required=True)
    parser.add_argument("--nginx-root", default="/etc/nginx")
    parser.add_argument("--site-file", default="")
    parser.add_argument("--out", default="-")
    args = parser.parse_args()

    template = pathlib.Path(args.template).read_text()
    if args.site_file:
        site_path = pathlib.Path(args.site_file)
        site_text = site_path.read_text()
    else:
        site_path = find_site_file(pathlib.Path(args.nginx_root))
        site_text = site_path.read_text() if site_path else None

    try:
        rendered = render(template, site_text)
    except ValueError as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 2
    if rendered is None:
        print("NO_CERT")
        return 0
    if args.out == "-":
        sys.stdout.write(rendered)
    else:
        pathlib.Path(args.out).write_text(rendered)
    print("OK", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
