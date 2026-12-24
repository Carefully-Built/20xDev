import { NextResponse } from 'next/server';

import type { NextRequest } from 'next/server';

import { createOAuthState } from '@/lib/oauth-state';
import { getReturnPath } from '@/lib/return-path';
import { WORKOS_CLIENT_ID, WORKOS_REDIRECT_URI, workos } from '@/lib/workos';

/**
 * Every sign-in that leaves the app starts here: Google, single sign-on, and the
 * ones WorkOS begins (set this URL as "Initiate login URI" in WorkOS).
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const { origin, searchParams } = request.nextUrl;
  const connectionId = searchParams.get('connection_id');
  const provider = searchParams.get('provider') === 'google' ? 'GoogleOAuth' : 'authkit';

  try {
    const state = await createOAuthState({
      invitationToken: searchParams.get('invitation_token') ?? undefined,
      returnPath: getReturnPath(searchParams.get('return_to'), origin),
    });

    return NextResponse.redirect(
      workos.userManagement.getAuthorizationUrl({
        clientId: WORKOS_CLIENT_ID,
        redirectUri: WORKOS_REDIRECT_URI,
        state,
        ...(connectionId
          ? { connectionId }
          : { organizationId: searchParams.get('organization_id') ?? undefined, provider }),
      }),
    );
  } catch (error) {
    console.error('Could not start the sign-in:', error);
    return NextResponse.redirect(new URL('/login?error=sign_in_unavailable', origin));
  }
}
