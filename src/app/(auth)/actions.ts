'use server';

import { redirect } from 'next/navigation';

import type { AuthResult } from './_lib/auth-result';

import { startPendingStep } from '@/lib/pending-authentication';
import { getReturnPath, HOME_PATH, RETURN_PARAM } from '@/lib/return-path';
import { deleteSession } from '@/lib/session';
import { completeSignIn } from '@/lib/sign-in';
import { WORKOS_CLIENT_ID, workos } from '@/lib/workos';

export async function getGoogleAuthUrl(
  invitationToken?: string,
  returnPath?: string,
): Promise<string> {
  const query = new URLSearchParams({
    provider: 'google',
    return_to: getReturnPath(returnPath),
  });
  if (invitationToken) {
    query.set('invitation_token', invitationToken);
  }
  return Promise.resolve(`/api/auth/authorize?${query.toString()}`);
}

/** Signs in with a password, or names the step that comes first. */
async function authenticate(formData: FormData, userId?: string): Promise<AuthResult> {
  const invitationToken = formData.get('invitationToken');
  const from = formData.get(RETURN_PARAM);
  const redirectPath = getReturnPath(typeof from === 'string' ? from : null);
  let nextPath: string | null;

  try {
    const authentication = await workos.userManagement.authenticateWithPassword({
      clientId: WORKOS_CLIENT_ID,
      email: formData.get('email') as string,
      password: formData.get('password') as string,
      invitationToken: typeof invitationToken === 'string' ? invitationToken : undefined,
    });
    nextPath = await completeSignIn(authentication, redirectPath);
  } catch (error) {
    nextPath = await startPendingStep(error, { redirectPath, userId });
    if (!nextPath) {
      throw error;
    }
  }

  return nextPath === HOME_PATH
    ? { success: true }
    : // `error` serves callers that do not follow `nextPath`.
      { success: false, error: 'Continue on the next page.', nextPath };
}

/**
 * The account starts unverified: only the code WorkOS emails proves that the
 * address belongs to the person signing up. Never pass `emailVerified` here.
 */
export async function signUp(formData: FormData): Promise<AuthResult> {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  try {
    const { id } = await workos.userManagement.createUser({ email, password });
    return await authenticate(formData, id);
  } catch (error) {
    console.error('Sign up error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create account',
    };
  }
}

export async function signIn(formData: FormData): Promise<AuthResult> {
  try {
    return await authenticate(formData);
  } catch (error) {
    console.error('Sign in error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Invalid email or password',
    };
  }
}

export async function sendPasswordResetEmail(email: string): Promise<{ success: boolean; error?: string }> {
  try {
    await workos.userManagement.createPasswordReset({
      email,
    });

    return { success: true };
  } catch (error) {
    console.error('Password reset error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send reset email',
    };
  }
}

export async function resetPassword(
  token: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await workos.userManagement.resetPassword({
      token,
      newPassword,
    });

    return { success: true };
  } catch (error) {
    console.error('Password reset error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to reset password',
    };
  }
}

export async function signOutAction(): Promise<void> {
  await deleteSession();
  redirect('/login');
}
