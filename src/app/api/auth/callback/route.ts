import { NextResponse } from 'next/server';

import type { NextRequest } from 'next/server';

import { syncAuthenticatedUser } from '@/lib/convex-user-sync';
import { startPendingStep } from '@/lib/pending-authentication';
import { clearPendingOrganizationSelection, createSession } from '@/lib/session';
import { WORKOS_CLIENT_ID, workos } from '@/lib/workos';

function getSafeRedirectPath(raw: string | null): string {
  if (!raw?.startsWith('/')) {
    return '/dashboard';
  }

  if (raw.startsWith('//')) {
    return '/dashboard';
  }

  return raw;
}

export async function GET(request: NextRequest): Promise<Response> {
  const state = request.nextUrl.searchParams.get('state');

  try {
    const code = request.nextUrl.searchParams.get('code');

    if (!code) {
      return NextResponse.redirect(new URL('/login?error=missing_code', request.url));
    }

    const { accessToken, refreshToken, user, organizationId } =
      await workos.userManagement.authenticateWithCode({
        clientId: WORKOS_CLIENT_ID,
        code,
      });

    if (!accessToken || !refreshToken) {
      throw new Error('Google auth response is missing tokens');
    }

    await createSession({
      accessToken,
      refreshToken,
      user,
      organizationId,
    });
    await clearPendingOrganizationSelection();

    await syncAuthenticatedUser(user, organizationId);

    return NextResponse.redirect(new URL(getSafeRedirectPath(state), request.url));
  } catch (error) {
    const nextPath = await startPendingStep(error, { redirectPath: getSafeRedirectPath(state) });

    if (nextPath) {
      return NextResponse.redirect(new URL(nextPath, request.url));
    }

    console.error('Auth callback failed:', error);
    return NextResponse.redirect(new URL('/login?error=oauth_callback_failed', request.url));
  }
}
