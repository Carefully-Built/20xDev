import { NextResponse } from 'next/server';

import type { NextRequest } from 'next/server';

import { getReturnPath } from '@/lib/return-path';
import { clearPendingOrganizationSelection, getPendingOrganizationSelection } from '@/lib/session';
import { completeSignIn } from '@/lib/sign-in';
import { WORKOS_CLIENT_ID, workos } from '@/lib/workos';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const organizationId = request.nextUrl.searchParams.get('organizationId');

  if (!organizationId) {
    return NextResponse.redirect(new URL('/login?error=missing_organization', request.url));
  }

  const pending = await getPendingOrganizationSelection();

  if (!pending) {
    return NextResponse.redirect(
      new URL('/login?error=organization_selection_expired', request.url),
    );
  }

  const isAllowedOrganization = pending.organizations.some(
    (organization) => organization.id === organizationId,
  );

  if (!isAllowedOrganization) {
    await clearPendingOrganizationSelection();
    return NextResponse.redirect(
      new URL('/login?error=invalid_organization_selection', request.url),
    );
  }

  try {
    const authentication = await workos.userManagement.authenticateWithOrganizationSelection({
      clientId: WORKOS_CLIENT_ID,
      organizationId,
      pendingAuthenticationToken: pending.pendingAuthenticationToken,
    });
    const returnPath = getReturnPath(pending.redirectPath, request.nextUrl.origin);

    return NextResponse.redirect(
      new URL(await completeSignIn(authentication, returnPath), request.url),
    );
  } catch (error) {
    console.error('WorkOS organization selection error:', error);
    await clearPendingOrganizationSelection();
    return NextResponse.redirect(
      new URL('/login?error=organization_selection_failed', request.url),
    );
  }
}
