import { randomBytes } from 'node:crypto';

import { sealData, unsealData } from 'iron-session';
import { cookies } from 'next/headers';

import { WORKOS_COOKIE_PASSWORD } from './workos';

/** What the callback needs back. Only a random value travels through WorkOS. */
interface OAuthRequest {
  readonly invitationToken?: string;
  readonly returnPath: string;
}

const COOKIE_NAME = 'oauth_state';
const TTL_SECONDS = 60 * 10;

/** Ties the sign-in that is about to start to this browser. */
export async function createOAuthState(request: OAuthRequest): Promise<string> {
  const state = randomBytes(32).toString('base64url');
  const cookieStore = await cookies();

  cookieStore.set(
    COOKIE_NAME,
    await sealData({ ...request, state }, { password: WORKOS_COOKIE_PASSWORD, ttl: TTL_SECONDS }),
    {
      httpOnly: true,
      maxAge: TTL_SECONDS,
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    },
  );

  return state;
}

/** The request this browser started, or null. Works once: the cookie is removed. */
export async function consumeOAuthState(state: string): Promise<OAuthRequest | null> {
  const cookieStore = await cookies();
  const sealed = cookieStore.get(COOKIE_NAME)?.value;
  cookieStore.delete(COOKIE_NAME);

  if (!sealed || !state) {
    return null;
  }

  try {
    const { state: expected, ...request } = await unsealData<OAuthRequest & { state?: string }>(
      sealed,
      { password: WORKOS_COOKIE_PASSWORD, ttl: TTL_SECONDS },
    );
    return expected === state ? request : null;
  } catch {
    return null;
  }
}
