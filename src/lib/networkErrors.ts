/**
 * WS-004: shared wording for failed network requests so the dashboard,
 * autosave and publish never fail silently or show a raw "Network Error".
 */

type ErrorLike = {
  code?: string;
  message?: string;
  response?: { status?: number };
};

export type RequestFailureKind = 'offline' | 'network' | 'timeout' | 'server' | 'other';

function browserOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

export function classifyRequestError(error: unknown, isOnline: boolean = browserOnline()): RequestFailureKind {
  const err = (error ?? {}) as ErrorLike;
  const status = err.response?.status;
  if (!status) {
    if (!isOnline) return 'offline';
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT' || /timeout/i.test(err.message || '')) {
      return 'timeout';
    }
    if (err.code === 'ERR_NETWORK' || /network error|failed to fetch|load failed/i.test(err.message || '')) {
      return 'network';
    }
    return 'other';
  }
  if (status >= 500 || status === 408 || status === 429) return 'server';
  return 'other';
}

/** True when trying the same request again has a fair chance of working. */
export function isRetryableRequestError(error: unknown, isOnline?: boolean): boolean {
  const kind = classifyRequestError(error, isOnline);
  return kind !== 'other';
}

/**
 * Sentence for a failed request. `action` completes "Couldn't …", for example
 * "load your websites" or "save your latest changes". Returns null for errors
 * that are not about the network or server, so callers keep their own message.
 */
export function describeRequestError(error: unknown, action: string, isOnline?: boolean): string | null {
  switch (classifyRequestError(error, isOnline)) {
    case 'offline':
      return `Couldn't ${action} because you're offline. Check your connection, then retry.`;
    case 'network':
      return `Couldn't ${action} because the server couldn't be reached. Check your connection, then retry.`;
    case 'timeout':
      return `Couldn't ${action} because the server took too long to respond. Please retry.`;
    case 'server':
      return `Couldn't ${action} because of a server problem. Please retry in a moment.`;
    default:
      return null;
  }
}
