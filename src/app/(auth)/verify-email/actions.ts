'use server';

import { startPendingStep } from '@/lib/pending-authentication';
import {
  clearPendingEmailVerification,
  createPendingEmailVerification,
  getPendingEmailVerification,
  getResendDelay,
  type PendingEmailVerification,
} from '@/lib/pending-email-verification';
import { withReturnPath } from '@/lib/return-path';
import { completeSignIn } from '@/lib/sign-in';
import { WORKOS_CLIENT_ID, workos } from '@/lib/workos';

interface VerifyEmailResult {
  readonly error?: string;
  readonly nextPath?: string;
}

interface ResendCodeResult {
  readonly error?: string;
  readonly retryAfterSeconds: number;
}

const EXPIRED = 'This verification has expired. Sign in again to get a new code.';
const UNAVAILABLE = 'Something went wrong. Try again in a moment.';

/** Statuses WorkOS uses to refuse a code; anything else is not the user's mistake. */
const REFUSED_STATUSES = new Set([400, 403, 404, 422]);

function describeVerificationError(error: unknown): string {
  const status = (error as { status?: unknown } | null)?.status;

  if (status === 429) {
    return 'Too many attempts. Wait a moment, then try again.';
  }
  if (typeof status === 'number' && REFUSED_STATUSES.has(status)) {
    return 'That code is wrong or has expired. Check it, or send a new one.';
  }
  return UNAVAILABLE;
}

/** Verifies the address of a user whose sign-in was held back, then finishes it. */
async function verifyHeldSignIn(
  { redirectPath, refreshToken = '', userId = '' }: PendingEmailVerification,
  code: string,
): Promise<string> {
  const { user } = await workos.userManagement.verifyEmail({ code, userId });

  try {
    const authentication = await workos.userManagement.authenticateWithRefreshToken({
      clientId: WORKOS_CLIENT_ID,
      refreshToken,
    });
    return await completeSignIn({ ...authentication, user }, redirectPath);
  } catch (error) {
    // The code is spent and the address is verified, so a normal sign-in works.
    console.error('Sign-in after verification failed:', error);
    await clearPendingEmailVerification();
    return withReturnPath('/login/email', redirectPath);
  }
}

/** Exchanges the code for a session and returns the page to show next. */
async function redeemCode(pending: PendingEmailVerification, code: string): Promise<string> {
  if (!pending.pendingAuthenticationToken) {
    return verifyHeldSignIn(pending, code);
  }

  const authentication = await workos.userManagement.authenticateWithEmailVerification({
    clientId: WORKOS_CLIENT_ID,
    code,
    pendingAuthenticationToken: pending.pendingAuthenticationToken,
  });
  return completeSignIn(authentication, pending.redirectPath);
}

export async function verifyEmailCode(formData: FormData): Promise<VerifyEmailResult> {
  const input = formData.get('code');
  const code = typeof input === 'string' ? input.replaceAll(/\s/g, '') : '';
  const pending = await getPendingEmailVerification();

  if (!pending) {
    return { error: EXPIRED };
  }
  if (!/^\d{6}$/.test(code)) {
    return { error: 'Enter the 6-digit code from the email.' };
  }

  try {
    return { nextPath: await redeemCode(pending, code) };
  } catch (error) {
    const nextPath = await startPendingStep(error, { redirectPath: pending.redirectPath });
    if (nextPath) {
      return { nextPath };
    }

    const message = describeVerificationError(error);
    if (message === UNAVAILABLE) {
      console.error('Email verification error:', error);
    }
    return { error: message };
  }
}

async function resolveUserId(pending: PendingEmailVerification): Promise<string | undefined> {
  if (pending.userId || !pending.emailVerificationId) {
    return pending.userId;
  }
  const verification = await workos.userManagement.getEmailVerification(
    pending.emailVerificationId,
  );
  return verification.userId;
}

export async function resendVerificationCode(): Promise<ResendCodeResult> {
  const pending = await getPendingEmailVerification();

  if (!pending) {
    return { error: EXPIRED, retryAfterSeconds: 0 };
  }

  const delay = getResendDelay(pending.sentAt);
  if (delay > 0) {
    return { retryAfterSeconds: delay };
  }

  try {
    const userId = await resolveUserId(pending);
    if (!userId) {
      return { error: EXPIRED, retryAfterSeconds: 0 };
    }

    await workos.userManagement.sendVerificationEmail({ userId });
    const sentAt = Date.now();
    await createPendingEmailVerification({ ...pending, sentAt, userId });

    return { retryAfterSeconds: getResendDelay(sentAt) };
  } catch (error) {
    console.error('Resend verification code error:', error);
    return { error: 'The email could not be sent. Try again in a moment.', retryAfterSeconds: 0 };
  }
}
