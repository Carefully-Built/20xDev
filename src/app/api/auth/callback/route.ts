import { NextResponse } from 'next/server';

import type { NextRequest } from 'next/server';

import { consumeOAuthState } from '@/lib/oauth-state';
import { startPendingStep } from '@/lib/pending-authentication';
import { withReturnPath } from '@/lib/return-path';
import { completeSignIn } from '@/lib/sign-in';
import { WORKOS_CLIENT_ID, workos } from '@/lib/workos';

export async function GET(request: NextRequest): Promise<Response> {
  const { origin, searchParams } = request.nextUrl;
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  if (!code) {
    return NextResponse.redirect(new URL('/login?error=missing_code', origin));
  }

  // WorkOS began this sign-in (an invitation, an identity provider). The code
  // could be anyone's, so drop it and start again from this browser. The new
  // request always has a state, so this cannot loop.
  if (!state) {
    return NextResponse.redirect(new URL('/api/auth/authorize', origin));
  }

  const oauthRequest = await consumeOAuthState(state);

  if (!oauthRequest) {
    return NextResponse.redirect(new URL('/login?error=sign_in_expired', origin));
  }

  const { invitationToken, returnPath } = oauthRequest;

  try {
    const authentication = await workos.userManagement.authenticateWithCode({
      clientId: WORKOS_CLIENT_ID,
      code,
      invitationToken,
    });

    return NextResponse.redirect(new URL(await completeSignIn(authentication, returnPath), origin));
  } catch (error) {
    const nextPath = await startPendingStep(error, { redirectPath: returnPath });

    if (nextPath) {
      return NextResponse.redirect(new URL(nextPath, origin));
    }

    console.error('Auth callback failed:', error);
    return NextResponse.redirect(
      new URL(withReturnPath('/login?error=oauth_callback_failed', returnPath), origin),
    );
  }
}
