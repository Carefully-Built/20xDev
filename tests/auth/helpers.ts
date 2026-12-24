import { vi } from 'vitest';

export const COOKIE_PASSWORD = 'a-test-password-of-at-least-32-characters';

interface StoredCookie {
  readonly options?: Record<string, unknown>;
  readonly value: string;
}

export const cookieJar = new Map<string, StoredCookie>();

/** Stands in for `next/headers`. */
export function cookies(): Promise<unknown> {
  return Promise.resolve({
    delete: (name: string) => cookieJar.delete(name),
    get: (name: string) => cookieJar.get(name),
    set: (name: string, value: string, options: Record<string, unknown>) =>
      cookieJar.set(name, { options, value }),
  });
}

export function stubWorkOSEnv(): void {
  vi.stubEnv('WORKOS_API_KEY', 'test');
  vi.stubEnv('WORKOS_CLIENT_ID', 'client_test');
  vi.stubEnv('WORKOS_COOKIE_PASSWORD', COOKIE_PASSWORD);
}

/** An unsigned access token. The app reads its claims and WorkOS checks the rest. */
export function accessToken(expiresInSeconds: number): string {
  const encode = (value: object): string =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return `${encode({ alg: 'none' })}.${encode({ exp, sid: 'session_1', sub: 'user_1' })}.x`;
}
