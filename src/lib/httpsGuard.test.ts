import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { httpsUpgradeUrl, isLocalHost, secureApiBaseUrl } from './httpsGuard';

const loc = (href: string) => {
  const url = new URL(href);
  return {
    protocol: url.protocol,
    hostname: url.hostname,
    host: url.host,
    pathname: url.pathname,
    search: url.search,
    hash: url.hash,
  };
};

describe('WS-001 https guard', () => {
  it('moves an http page on the public host to https, keeping path, query and hash', () => {
    expect(httpsUpgradeUrl(loc('http://webstudio.lmsathena.com/login'))).toBe(
      'https://webstudio.lmsathena.com/login',
    );
    expect(httpsUpgradeUrl(loc('http://webstudio.lmsathena.com/login/?next=%2Fdashboard#x'))).toBe(
      'https://webstudio.lmsathena.com/login/?next=%2Fdashboard#x',
    );
  });

  it('leaves https pages alone', () => {
    expect(httpsUpgradeUrl(loc('https://webstudio.lmsathena.com/login'))).toBeNull();
  });

  it('leaves local dev and preview hosts on http', () => {
    expect(httpsUpgradeUrl(loc('http://localhost:5173/login'))).toBeNull();
    expect(httpsUpgradeUrl(loc('http://127.0.0.1:4173/login'))).toBeNull();
    expect(isLocalHost('app.localhost')).toBe(true);
    expect(isLocalHost('webstudio.lmsathena.com')).toBe(false);
  });

  it('keeps the API on https when the page is on https', () => {
    expect(secureApiBaseUrl('http://api.webstudio.lmsathena.com/api/v1', 'https:')).toBe(
      'https://api.webstudio.lmsathena.com/api/v1',
    );
    expect(secureApiBaseUrl('/api/v1', 'https:')).toBe('/api/v1');
    expect(secureApiBaseUrl('https://api.webstudio.lmsathena.com/api/v1', 'https:')).toBe(
      'https://api.webstudio.lmsathena.com/api/v1',
    );
    expect(secureApiBaseUrl('http://localhost:5000/api/v1', 'https:')).toBe('http://localhost:5000/api/v1');
    expect(secureApiBaseUrl('http://localhost:5000/api/v1', 'http:')).toBe('http://localhost:5000/api/v1');
    expect(secureApiBaseUrl('http://api.example.com/api/v1', undefined)).toBe('http://api.example.com/api/v1');
  });
});

describe('WS-001 nginx.conf', () => {
  const conf = fs.readFileSync(path.resolve(__dirname, '../../nginx.conf'), 'utf8');

  it('keeps redirects relative so they never switch https to http', () => {
    expect(conf).toMatch(/^\s*absolute_redirect off;/m);
    expect(conf).toMatch(/^\s*port_in_redirect off;/m);
  });

  it('serves /login, /reset-password and /verify-email with or without a slash and no redirect', () => {
    const block = conf.match(/location ~ \^\/\(login\|reset-password\|verify-email\)\/\?\$ \{([\s\S]*?)\}/);
    expect(block).not.toBeNull();
    expect(block![1]).toContain('try_files /$1/index.html /app.html;');
    expect(block![1]).not.toMatch(/return 30[12]/);
    expect(block![1]).not.toContain('$uri/');
  });

  it('puts the auth-page rule before the catch-all location', () => {
    expect(conf.indexOf('(login|reset-password|verify-email)')).toBeLessThan(conf.indexOf('location / {'));
  });
});
