/**
 * WS-002 / WS-003: turn a failed sign-in into a message that matches what really
 * went wrong. "Incorrect email or password." is only shown for a real 401 from
 * /auth/login; connection, timeout, rate-limit, security-token and server
 * failures each say so, so users stop resetting passwords that were correct.
 */

export const LOGIN_MESSAGES = {
  emailRequired: 'Email is required.',
  emailInvalid: 'Enter a valid email address, like name@example.com.',
  passwordRequired: 'Password is required.',
  invalidCredentials: 'Incorrect email or password.',
  offline: 'You appear to be offline. Check your internet connection and try again.',
  unreachable: 'Unable to reach the server. Please check your connection and try again.',
  timeout: 'The server took too long to respond. Please try again.',
  rateLimited: 'Too many sign-in attempts. Please wait a minute and try again.',
  csrf: 'Your secure session expired. Refresh the page and sign in again.',
  forbidden: 'This account cannot sign in right now. Contact your administrator.',
  server: 'Server error while signing in. Please try again in a moment.',
  generic: 'Sign-in failed. Please try again.',
} as const;

// Simple, permissive format check: something@something.tld, no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type LoginFieldErrors = { email?: string; password?: string };

/** Inline validation that runs before any request is sent. */
export function validateLoginFields(email: string, password: string): LoginFieldErrors {
  const errors: LoginFieldErrors = {};
  const trimmed = (email || '').trim();
  if (!trimmed) errors.email = LOGIN_MESSAGES.emailRequired;
  else if (!EMAIL_PATTERN.test(trimmed)) errors.email = LOGIN_MESSAGES.emailInvalid;
  if (!password) errors.password = LOGIN_MESSAGES.passwordRequired;
  return errors;
}

type ErrorLike = {
  code?: string;
  message?: string;
  response?: { status?: number; data?: { message?: unknown; error?: unknown } };
};

function serverText(err: ErrorLike): string {
  const data = err?.response?.data;
  const text = data?.message ?? data?.error;
  return typeof text === 'string' ? text.trim() : '';
}

/**
 * Map a failed login (or Google login) request to user-facing copy.
 * `isOnline` is injectable for tests; defaults to navigator.onLine.
 */
export function describeLoginError(error: unknown, isOnline?: boolean): string {
  const err = (error ?? {}) as ErrorLike;
  const online =
    typeof isOnline === 'boolean'
      ? isOnline
      : typeof navigator === 'undefined' || navigator.onLine !== false;

  const status = err.response?.status;

  if (!status) {
    if (!online) return LOGIN_MESSAGES.offline;
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT' || /timeout/i.test(err.message || '')) {
      return LOGIN_MESSAGES.timeout;
    }
    return LOGIN_MESSAGES.unreachable;
  }

  const text = serverText(err);

  if (status === 401) {
    // Keep the backend's provider hints ("Please use google login for this account",
    // "No password associated with this account. Try OAuth.") because they tell the
    // user what to do; every other 401 is a plain wrong email or password.
    if (/google|oauth|provider/i.test(text)) return text;
    return LOGIN_MESSAGES.invalidCredentials;
  }
  if (status === 429) return LOGIN_MESSAGES.rateLimited;
  if (status === 403) {
    if (/csrf/i.test(text)) return LOGIN_MESSAGES.csrf;
    return text || LOGIN_MESSAGES.forbidden;
  }
  if (status >= 500) return LOGIN_MESSAGES.server;
  if (status === 400 || status === 422) {
    return text || 'Check your email and password and try again.';
  }
  return text ? `${text}` : `${LOGIN_MESSAGES.generic} (error ${status})`;
}
