import { describe, expect, it } from 'vitest';
import { describeLoginError, LOGIN_MESSAGES, validateLoginFields } from './authErrors';

describe('validateLoginFields (WS-003)', () => {
  it('requires email and password before any request', () => {
    expect(validateLoginFields('', '')).toEqual({
      email: LOGIN_MESSAGES.emailRequired,
      password: LOGIN_MESSAGES.passwordRequired,
    });
    expect(validateLoginFields('   ', 'x')).toEqual({ email: LOGIN_MESSAGES.emailRequired });
  });

  it('flags a malformed email inline', () => {
    expect(validateLoginFields('james', 'x').email).toBe(LOGIN_MESSAGES.emailInvalid);
    expect(validateLoginFields('james@lms', 'x').email).toBe(LOGIN_MESSAGES.emailInvalid);
    expect(validateLoginFields(' james@lmsathena.com ', 'x')).toEqual({});
  });
});

describe('describeLoginError (WS-002)', () => {
  const res = (status: number, data: Record<string, unknown> = {}) => ({ response: { status, data } });

  it('only says "Incorrect email or password." for a real 401', () => {
    expect(describeLoginError(res(401, { message: 'Invalid email or password' }), true)).toBe(
      LOGIN_MESSAGES.invalidCredentials,
    );
    expect(describeLoginError(res(401), true)).toBe(LOGIN_MESSAGES.invalidCredentials);
  });

  it('keeps the provider hint on a 401 for Google accounts', () => {
    expect(describeLoginError(res(401, { message: 'Please use google login for this account' }), true)).toBe(
      'Please use google login for this account',
    );
  });

  it('names connection, timeout and offline failures', () => {
    expect(describeLoginError(new Error('Network Error'), true)).toBe(LOGIN_MESSAGES.unreachable);
    expect(describeLoginError({ code: 'ECONNABORTED', message: 'timeout of 15000ms exceeded' }, true)).toBe(
      LOGIN_MESSAGES.timeout,
    );
    expect(describeLoginError(new Error('Network Error'), false)).toBe(LOGIN_MESSAGES.offline);
  });

  it('names server, rate-limit and security-token failures', () => {
    expect(describeLoginError(res(500), true)).toBe(LOGIN_MESSAGES.server);
    expect(describeLoginError(res(502), true)).toBe(LOGIN_MESSAGES.server);
    expect(describeLoginError(res(429, { error: 'Too Many Requests' }), true)).toBe(LOGIN_MESSAGES.rateLimited);
    expect(describeLoginError(res(403, { error: 'invalid csrf token' }), true)).toBe(LOGIN_MESSAGES.csrf);
  });

  it('never falls back to the wrong-password copy for other statuses', () => {
    for (const status of [400, 403, 404, 409, 422, 429, 500, 503]) {
      expect(describeLoginError(res(status), true)).not.toBe(LOGIN_MESSAGES.invalidCredentials);
    }
  });
});
