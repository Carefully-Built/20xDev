import { sealData, unsealData } from 'iron-session';
import { cookies } from 'next/headers';

import { WORKOS_COOKIE_PASSWORD } from './workos';

/** Lives in a sealed httpOnly cookie: the tokens must never reach a URL or the page. */
export interface PendingEmailVerification {
  readonly email: string;
  readonly emailVerificationId?: string;
  /** From WorkOS, when it refused the sign-in until the address is verified. */
  readonly pendingAuthenticationToken?: string;
  readonly redirectPath: string;
  /** Held back when WorkOS signed an unverified user in; see `completeSignIn`. */
  readonly refreshToken?: string;
  readonly sentAt: number;
  readonly userId?: string;
}

const COOKIE_NAME = 'pending_email_verification';
const TTL_SECONDS = 60 * 10;
const RESEND_COOLDOWN_SECONDS = 60;

export async function createPendingEmailVerification(
  data: PendingEmailVerification,
): Promise<void> {
  const cookieStore = await cookies();
  const sealed = await sealData(data, { password: WORKOS_COOKIE_PASSWORD, ttl: TTL_SECONDS });

  cookieStore.set(COOKIE_NAME, sealed, {
    httpOnly: true,
    maxAge: TTL_SECONDS,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
}

export async function getPendingEmailVerification(): Promise<PendingEmailVerification | null> {
  const cookieStore = await cookies();
  const sealed = cookieStore.get(COOKIE_NAME)?.value;

  if (!sealed) {
    return null;
  }

  try {
    const data = await unsealData<Partial<PendingEmailVerification>>(sealed, {
      password: WORKOS_COOKIE_PASSWORD,
      ttl: TTL_SECONDS,
    });
    // An expired or forged cookie unseals to an empty object.
    return data.pendingAuthenticationToken || data.refreshToken
      ? (data as PendingEmailVerification)
      : null;
  } catch {
    return null;
  }
}

export async function clearPendingEmailVerification(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

/** Seconds until a new code may be requested; 0 when it may be requested now. */
export function getResendDelay(sentAt: number, now: number = Date.now()): number {
  return Math.max(0, Math.ceil((sentAt - now) / 1000) + RESEND_COOLDOWN_SECONDS);
}
