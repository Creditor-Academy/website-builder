/**
 * WS-001: sign-in from /login (no trailing slash) ended up on http and then
 * failed with "Incorrect email or password". The live nginx answered /login
 * with a directory redirect to /login/, and with absolute redirects that
 * Location was http://. On http the session and CSRF cookies (Secure) are not
 * sent, so the login request fails.
 *
 * nginx.conf now serves the auth pages without any redirect. These helpers are
 * the second line of defence: the app never runs, and never calls the API,
 * over plain http on a public host.
 */

export interface LocationLike {
  protocol: string;
  hostname: string;
  host: string;
  pathname: string;
  search: string;
  hash: string;
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "0.0.0.0"]);

/** True for dev and preview hosts that legitimately run on http. */
export function isLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return LOCAL_HOSTS.has(host) || host.endsWith(".localhost") || host.endsWith(".local");
}

/**
 * The https URL to move to when the page was loaded over http on a public
 * host, or null when the page can stay where it is.
 */
export function httpsUpgradeUrl(location: LocationLike): string | null {
  if (location.protocol !== "http:") return null;
  if (isLocalHost(location.hostname)) return null;
  return `https://${location.host}${location.pathname}${location.search}${location.hash}`;
}

/**
 * Keep the API on https when the page is on https. An absolute http:// base
 * from an env file would otherwise be blocked as mixed content, or send the
 * credentials without the Secure cookies.
 */
export function secureApiBaseUrl(baseUrl: string, pageProtocol: string | undefined): string {
  if (pageProtocol !== "https:") return baseUrl;
  if (!/^http:\/\//i.test(baseUrl)) return baseUrl;
  try {
    const url = new URL(baseUrl);
    if (isLocalHost(url.hostname)) return baseUrl;
  } catch {
    return baseUrl;
  }
  return baseUrl.replace(/^http:\/\//i, "https://");
}
