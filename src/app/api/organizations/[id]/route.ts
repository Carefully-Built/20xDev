import { NextResponse } from 'next/server';

import type { NextRequest } from 'next/server';

import { canManageOrganization } from '@/lib/convex-server';
import { listUserOrganizations } from '@/lib/organization-memberships';
import { getSession } from '@/lib/session';
import { workos } from '@/lib/workos';

interface UpdateOrgBody {
  name: string;
}

interface RouteParams {
  params: Promise<{ id: string }>;
}

/** A current member whose role in the app allows it. The WorkOS role does not count. */
async function mayChange(userId: string, organizationId: string): Promise<boolean> {
  const organizations = await listUserOrganizations(userId);

  return (
    organizations.some(({ id }) => id === organizationId) &&
    (await canManageOrganization(userId, organizationId))
  );
}

export async function PATCH(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = (await request.json()) as Partial<UpdateOrgBody>;

    if (!(await mayChange(session.user.id, id))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (typeof body.name !== 'string' || !body.name.trim()) {
      return NextResponse.json({ error: 'Organization name required' }, { status: 400 });
    }

    const org = await workos.organizations.updateOrganization({
      organization: id,
      name: body.name.trim(),
    });

    return NextResponse.json({ success: true, organization: org });
  } catch (err) {
    console.error('Error updating organization:', err);
    return NextResponse.json({ error: 'Failed to update organization' }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    if (!(await mayChange(session.user.id, id))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await workos.organizations.deleteOrganization(id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error deleting organization:', err);
    return NextResponse.json({ error: 'Failed to delete organization' }, { status: 500 });
  }
}
