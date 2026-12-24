import { syncAuthenticatedUser } from './convex-user-sync';
import {
  clearPendingEmailVerification,
  createPendingEmailVerification,
} from './pending-email-verification';
import { HOME_PATH, withReturnPath } from './return-path';
import { clearPendingOrganizationSelection, createSession } from './session';
import { workos } from './workos';

import type { User } from '@workos-inc/node';

interface Authentication {
  readonly accessToken: string;
  readonly organizationId?: string;
  readonly refreshToken: string;
  readonly user: User;
}

/**
 * WorkOS signed the user in without checking the address, because verification
 * is off in that environment. Send the code ourselves; no session opens yet.
 */
async function startOwnVerification(
  { refreshToken, user }: Authentication,
  redirectPath: string,
): Promise<string> {
  let sentAt = Date.now();

  try {
    await workos.userManagement.sendVerificationEmail({ userId: user.id });
  } catch (error) {
    console.error('Send verification code error:', error);
    // No email went out, so the page offers a new code straight away.
    sentAt = 0;
  }

  await createPendingEmailVerification({
    email: user.email,
    redirectPath,
    refreshToken,
    sentAt,
    userId: user.id,
  });

  return '/verify-email';
}

/** Opens the session and returns the page to show next. */
export async function completeSignIn(
  authentication: Authentication,
  redirectPath: string,
): Promise<string> {
  const { accessToken, organizationId, refreshToken, user } = authentication;

  if (!user.emailVerified) {
    return startOwnVerification(authentication, redirectPath);
  }

  await createSession({ accessToken, organizationId, refreshToken, user });
  await clearPendingOrganizationSelection();
  await clearPendingEmailVerification();
  await syncAuthenticatedUser(user, organizationId);

  // The page asked for may need an organization. Onboarding creates one first, or
  // passes straight on. The dashboard makes that check itself.
  return organizationId || redirectPath === HOME_PATH
    ? redirectPath
    : withReturnPath('/onboarding', redirectPath);
}
