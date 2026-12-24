import { readdirSync } from 'node:fs';
import path from 'node:path';

import { sealData } from 'iron-session';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { config, isPublicPath, middleware } from '@/middleware';

vi.mock('gt-next/middleware', () => ({
  createNextMiddleware: () => () => new Response(null, { headers: { 'x-locale-middleware': '1' } }),
}));

const password = 'a-test-password-of-at-least-32-characters';

function request(path: string, cookie?: string): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, {
    headers: cookie ? { cookie: `session=${cookie}` } : {},
  });
}

beforeEach(() => {
  vi.stubEnv('WORKOS_COOKIE_PASSWORD', password);
  vi.stubEnv('WORKOS_COOKIE_NAME', undefined);
});

describe('public paths', () => {
  test.each([
    '/',
    '/login/email',
    '/pricing',
    '/cookies',
    '/api/stripe/webhook',
    // These send a signed-out buyer to /login with the plan.
    '/api/stripe/checkout',
    '/api/stripe/portal-url',
    '/api/e2e/reset',
    '/api/revalidate',
  ])('%s is public', (path) => {
    expect(isPublicPath(path)).toBe(true);
  });

  test.each([
    '/dashboard',
    '/super-admin',
    '/api/organizations',
    '/api/stripe/other',
    '/onboarding',
    '/loginx',
    '/api/e2efoo',
    '/unknown',
  ])('%s needs a session', (path) => {
    expect(isPublicPath(path)).toBe(false);
  });
});

describe('middleware', () => {
  test('sends a signed-out page request to /login', async () => {
    const response = await middleware(request('/dashboard'));
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3000/login');
  });

  test('answers a signed-out API request with 401', async () => {
    const response = await middleware(request('/api/organizations'));
    expect(response.status).toBe(401);
  });

  test('lets a webhook through without a session', async () => {
    const response = await middleware(request('/api/stripe/webhook'));
    expect(response.headers.get('x-middleware-next')).toBe('1');
  });

  test('accepts a sealed session and still detects the locale', async () => {
    const cookie = await sealData({ accessToken: 'token' }, { password });
    const response = await middleware(request('/dashboard', cookie));
    expect(response.headers.get('x-locale-middleware')).toBe('1');
  });

  test.each([
    ['a forged cookie', () => 'not-a-sealed-value'],
    [
      'a cookie sealed with another password',
      async () => sealData({ accessToken: 'token' }, { password: `${password}-other` }),
    ],
    ['a sealed cookie without a token', async () => sealData({}, { password })],
  ])('rejects %s', async (_name, createCookie) => {
    const response = await middleware(request('/dashboard', await createCookie()));
    expect(response.status).toBe(307);
  });

  test('rejects every session when the password is not configured', async () => {
    const cookie = await sealData({ accessToken: 'token' }, { password });
    vi.stubEnv('WORKOS_COOKIE_PASSWORD', '');
    expect((await middleware(request('/dashboard', cookie))).status).toBe(307);
  });
});

describe('matcher', () => {
  const pattern = new RegExp(`^${config.matcher[0] ?? ''}$`);

  test('skips every file in public/', () => {
    const root = path.resolve(import.meta.dirname, '../../public');
    const files = readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => `/${path.relative(root, path.join(entry.parentPath, entry.name))}`);

    expect(files).toContain('/images/website/lottie/blog.json');
    expect(files.filter((file) => pattern.test(file))).toEqual([]);
  });

  test.each([
    '/',
    '/dashboard',
    '/api/organizations',
    '/dashboard/contacts/a.b',
    '/dashboard/export.json',
    '/imagesx',
  ])('covers %s', (path) => {
    expect(pattern.test(path)).toBe(true);
  });

  test.each([
    '/_next/static/chunk.js',
    '/images/banner.png',
    '/favicon.ico',
    '/.well-known/security',
  ])('skips %s', (path) => {
    expect(pattern.test(path)).toBe(false);
  });
});
