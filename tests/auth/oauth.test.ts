import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { cookieJar, stubWorkOSEnv } from './helpers';

import { getGoogleAuthUrl } from '@/app/(auth)/actions';
import { GET as authorize } from '@/app/api/auth/authorize/route';
import { GET as callback } from '@/app/api/auth/callback/route';
import { getReturnPath } from '@/lib/return-path';

const { convexAction, userManagement } = vi.hoisted(() => ({
  convexAction: vi.fn(),
  userManagement: {
    authenticateWithCode: vi.fn(),
    getAuthorizationUrl: vi.fn(),
    sendVerificationEmail: vi.fn(),
  },
}));

vi.mock('next/headers', async () => ({ cookies: (await import('./helpers')).cookies }));
vi.mock('@/lib/workos', () => ({
  WORKOS_CLIENT_ID: 'client_test',
  WORKOS_COOKIE_PASSWORD: 'a-test-password-of-at-least-32-characters',
  WORKOS_REDIRECT_URI: 'https://app.example.com/api/auth/callback',
  workos: { userManagement },
}));
vi.mock('@/lib/convex-server', () => ({ syncWorkOSUserToConvex: convexAction }));

const APP = 'https://app.example.com';
const user = { email: 'ada@example.com', emailVerified: true, id: 'user_1' };

async function open(handler: typeof callback, path: string): Promise<string> {
  const response = await handler(new NextRequest(`${APP}${path}`));
  return response.headers.get('location') ?? '';
}

/** Starts a sign-in in this browser and returns the state sent to WorkOS. */
async function start(query = ''): Promise<string> {
  await open(authorize, `/api/auth/authorize${query}`);
  const [options] = userManagement.getAuthorizationUrl.mock.lastCall as [{ state: string }];
  return options.state;
}

beforeEach(() => {
  cookieJar.clear();
  vi.resetAllMocks();
  stubWorkOSEnv();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  userManagement.getAuthorizationUrl.mockReturnValue('https://api.workos.com/authorize');
  userManagement.authenticateWithCode.mockResolvedValue({
    accessToken: 'access',
    organizationId: 'org_1',
    refreshToken: 'refresh',
    user,
  });
});

describe('starting a sign-in', () => {
  test('sends a new random state each time and keeps it in an httpOnly cookie', async () => {
    const first = await start();
    const second = await start();

    expect(first).toMatch(/^[\w-]{43}$/);
    expect(second).not.toBe(first);
    expect(cookieJar.get('oauth_state')?.options).toMatchObject({
      httpOnly: true,
      maxAge: 600,
      sameSite: 'lax',
    });
    expect(cookieJar.get('oauth_state')?.value).not.toContain(second);
  });

  test.each([
    ['', { provider: 'authkit' }],
    ['?provider=google', { provider: 'GoogleOAuth' }],
    ['?organization_id=org_1', { organizationId: 'org_1', provider: 'authkit' }],
    ['?connection_id=conn_1', { connectionId: 'conn_1' }],
  ])('selects the method for "%s"', async (query, expected) => {
    await start(query);
    expect(userManagement.getAuthorizationUrl).toHaveBeenCalledWith(
      expect.objectContaining(expected),
    );
  });
});

describe('callback', () => {
  test('signs in the browser that started the request and returns to its page', async () => {
    const state = await start('?return_to=/dashboard/files?tab=1');

    expect(await open(callback, `/api/auth/callback?code=c&state=${state}`)).toBe(
      `${APP}/dashboard/files?tab=1`,
    );
    expect(cookieJar.has('session')).toBe(true);
  });

  test('restarts a sign-in that WorkOS began, without using its code', async () => {
    expect(await open(callback, '/api/auth/callback?code=c')).toBe(`${APP}/api/auth/authorize`);
    expect(userManagement.authenticateWithCode).not.toHaveBeenCalled();
    expect(cookieJar.has('session')).toBe(false);
  });

  test.each(['/dashboard', 'another-state'])('refuses the state "%s"', async (state) => {
    await start();

    expect(await open(callback, `/api/auth/callback?code=c&state=${state}`)).toContain(
      'error=sign_in_expired',
    );
    expect(userManagement.authenticateWithCode).not.toHaveBeenCalled();
    expect(cookieJar.has('session')).toBe(false);
  });

  test('refuses a state from another browser, and one already used', async () => {
    const state = await start();
    const path = `/api/auth/callback?code=c&state=${state}`;

    await open(callback, path);
    cookieJar.delete('session');

    expect(await open(callback, path)).toContain('error=sign_in_expired');
    expect(cookieJar.has('session')).toBe(false);
  });

  test('a failed Convex sync does not stop the sign-in', async () => {
    convexAction.mockRejectedValue(new Error('Unauthorized'));
    const state = await start();

    expect(await open(callback, `/api/auth/callback?code=c&state=${state}`)).toBe(
      `${APP}/dashboard`,
    );
    expect(cookieJar.has('session')).toBe(true);
  });

  test('an unverified user goes to the code step', async () => {
    userManagement.authenticateWithCode.mockResolvedValue({
      accessToken: 'access',
      refreshToken: 'refresh',
      user: { ...user, emailVerified: false },
    });
    const state = await start();

    expect(await open(callback, `/api/auth/callback?code=c&state=${state}`)).toBe(
      `${APP}/verify-email`,
    );
    expect(cookieJar.has('session')).toBe(false);
  });

  test('redeems the invitation the login page was opened with', async () => {
    const url = await getGoogleAuthUrl('invite+1');
    const state = await start(url.slice(url.indexOf('?')));

    await open(callback, `/api/auth/callback?code=c&state=${state}`);

    expect(userManagement.authenticateWithCode).toHaveBeenCalledWith(
      expect.objectContaining({ invitationToken: 'invite+1' }),
    );
  });
});

describe('the page asked for before signing in', () => {
  const CHECKOUT = '/api/stripe/checkout?tier=Pro';

  async function signInWithGoogle(from: string): Promise<string> {
    const url = await getGoogleAuthUrl(undefined, from);
    const state = await start(url.slice(url.indexOf('?')));
    return open(callback, `/api/auth/callback?code=c&state=${state}`);
  }

  test('opens after Google', async () => {
    expect(await signInWithGoogle(CHECKOUT)).toBe(`${APP}${CHECKOUT}`);
  });

  test('waits for an organization when the user has none', async () => {
    userManagement.authenticateWithCode.mockResolvedValue({
      accessToken: 'access',
      refreshToken: 'refresh',
      user,
    });
    expect(await signInWithGoogle(CHECKOUT)).toBe(
      `${APP}/onboarding?from=${encodeURIComponent(CHECKOUT)}`,
    );
  });

  test('is kept on the login page when Google fails', async () => {
    userManagement.authenticateWithCode.mockRejectedValue(new Error('down'));
    expect(await signInWithGoogle(CHECKOUT)).toBe(
      `${APP}/login?error=oauth_callback_failed&from=${encodeURIComponent(CHECKOUT)}`,
    );
  });

  test.each(['https://evil.example/', '//evil.example', '/\\evil.example', '/.//evil.example'])(
    'is replaced by the dashboard when it is %j',
    async (from) => {
      expect(await signInWithGoogle(from)).toBe(`${APP}/dashboard`);
    },
  );
});

describe('return path', () => {
  test.each([
    '/dashboard/files',
    '/dashboard?tab=1#top',
    '/loginx',
    '/api/stripe/checkout?tier=Pro',
    '/api/stripe/portal-url',
  ])('keeps %s', (path) => {
    expect(getReturnPath(path, APP)).toBe(path);
    expect(getReturnPath(path)).toBe(path);
  });

  test.each([
    null,
    '',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/.//evil.example',
    '/..//evil.example',
    'https://evil.example/',
    'javascript:alert(1)',
    'http://[',
    '/api/auth/authorize',
    '/api/stripe/checkout/../../organizations',
    '/login?from=/login',
    '/onboarding',
  ])('replaces %j', (path) => {
    expect(getReturnPath(path, APP)).toBe('/dashboard');
    expect(getReturnPath(path)).toBe('/dashboard');
  });
});
