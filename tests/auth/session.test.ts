import { beforeEach, describe, expect, test, vi } from 'vitest';

import { accessToken, cookieJar, stubWorkOSEnv } from './helpers';

import { createSession, deleteSession, getSession } from '@/lib/session';

import type { User } from '@workos-inc/node';

const userManagement = vi.hoisted(() => ({ listSessions: vi.fn(), revokeSession: vi.fn() }));

vi.mock('next/headers', async () => ({ cookies: (await import('./helpers')).cookies }));
vi.mock('@/lib/workos', () => ({
  WORKOS_CLIENT_ID: 'client_test',
  WORKOS_COOKIE_PASSWORD: 'a-test-password-of-at-least-32-characters',
  WORKOS_REDIRECT_URI: 'https://app.example.com/api/auth/callback',
  workos: { userManagement },
}));

const user = { email: 'ada@example.com', emailVerified: true, id: 'user_1' } as User;

async function signIn(expiresInSeconds: number): Promise<void> {
  await createSession({
    accessToken: accessToken(expiresInSeconds),
    refreshToken: 'refresh',
    user,
  });
}

function mockStatus(status: string): void {
  userManagement.listSessions.mockResolvedValue({
    autoPagination: () => Promise.resolve([{ id: 'session_1', status }]),
  });
}

beforeEach(() => {
  cookieJar.clear();
  vi.resetAllMocks();
  stubWorkOSEnv();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('logout', () => {
  test('ends the WorkOS session and removes the cookie', async () => {
    await signIn(300);
    await deleteSession();

    expect(userManagement.revokeSession).toHaveBeenCalledWith({ sessionId: 'session_1' });
    expect(cookieJar.has('session')).toBe(false);
  });

  test('removes the cookie even when WorkOS does not answer', async () => {
    userManagement.revokeSession.mockRejectedValue(new Error('down'));
    await signIn(300);
    await deleteSession();

    expect(cookieJar.has('session')).toBe(false);
  });
});

describe('a session cookie', () => {
  test('is trusted while its access token is valid', async () => {
    await signIn(300);

    expect((await getSession())?.user.id).toBe('user_1');
    expect(userManagement.listSessions).not.toHaveBeenCalled();
  });

  test('is kept after that while WorkOS lists the session as active', async () => {
    mockStatus('active');
    await signIn(-1);

    expect((await getSession())?.user.id).toBe('user_1');
  });

  test('stops working after a logout, even if it was copied', async () => {
    mockStatus('revoked');
    await signIn(-1);

    expect(await getSession()).toBeNull();
  });

  test('is refused when WorkOS cannot be asked', async () => {
    userManagement.listSessions.mockRejectedValue(new Error('down'));
    await signIn(-1);

    expect(await getSession()).toBeNull();
  });
});
