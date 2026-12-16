import { describe, expect, it } from 'vitest';
import { classifyRequestError, describeRequestError, isRetryableRequestError } from './networkErrors';
describe('networkErrors (WS-004)', () => {
it('classifies request failures', () => {
  expect(classifyRequestError(new Error('Network Error'), true)).toBe('network');
  expect(classifyRequestError({ code: 'ERR_NETWORK', message: 'x' }, true)).toBe('network');
  expect(classifyRequestError(new Error('Network Error'), false)).toBe('offline');
  expect(classifyRequestError({ code: 'ECONNABORTED', message: 'timeout of 1ms' }, true)).toBe('timeout');
  expect(classifyRequestError({ response: { status: 503 } }, true)).toBe('server');
  expect(classifyRequestError({ response: { status: 400 } }, true)).toBe('other');
  expect(classifyRequestError(new Error('boom'), true)).toBe('other');
});
it('describes and flags retryable failures', () => {
  expect(describeRequestError(new Error('Network Error'), 'load your websites', true)!).toMatch(/^Couldn't load your websites because the server couldn't be reached/);
  expect(describeRequestError({ response: { status: 409 } }, 'publish your website', true)).toBe(null);
  expect(isRetryableRequestError({ response: { status: 502 } }, true)).toBe(true);
  expect(isRetryableRequestError({ response: { status: 422 } }, true)).toBe(false);
});
});
