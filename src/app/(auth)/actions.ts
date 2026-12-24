'use server';

import { redirect } from 'next/navigation';

import type { AuthResult } from './_lib/auth-result';

import { syncAuthenticatedUser } from '@/lib/convex-user-sync';
import { startPendingStep } from '@/lib/pending-authentication';
import { createSession, deleteSession } from '@/lib/session';
import { WORKOS_CLIENT_ID, WORKOS_REDIRECT_URI, workos } from '@/lib/workos';

export async function getGoogleAuthUrl(): Promise<string> {
  return await Promise.resolve(workos.userManagement.getAuthorizationUrl({
    clientId: WORKOS_CLIENT_ID,
    provider: 'GoogleOAuth',
    redirectUri: WORKOS_REDIRECT_URI,
    state: '/dashboard',
  }));
}

/** Signs in with a password, or names the step WorkOS asks for first. */
async function authenticate(
  email: string,
  password: string,
  userId?: string,
): Promise<AuthResult> {
  try {
    const { user, accessToken, refreshToken } =
      await workos.userManagement.authenticateWithPassword({
        clientId: WORKOS_CLIENT_ID,
        email,
        password,
      });

    await createSession({ accessToken, refreshToken, user });
    await syncAuthenticatedUser(user);

    return { success: true };
  } catch (error) {
    const nextPath = await startPendingStep(error, { redirectPath: '/dashboard', userId });
    if (!nextPath) {
      throw error;
    }
    // `error` serves callers that do not follow `nextPath`.
    return { success: false, error: 'One more step is needed to sign in.', nextPath };
  }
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
    return await authenticate(email, password, id);
  } catch (error) {
    console.error('Sign up error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create account',
    };
  }
}

export async function signIn(formData: FormData): Promise<AuthResult> {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  try {
    return await authenticate(email, password);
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
