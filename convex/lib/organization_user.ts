import type { Doc } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import type { UserIdentity } from 'convex/server';
import { requireUserInOrganization } from '@carefully-built/saas-kit/convex-multitenant';

type OrganizationCtx = MutationCtx | QueryCtx;

function getAuthOrganizationId(identity: UserIdentity | null): string | null {
  const organizationId = identity?.org_id;
  return typeof organizationId === 'string' && organizationId ? organizationId : null;
}

export async function getOrganizationUser(
  ctx: OrganizationCtx,
  organizationId: string
): Promise<Doc<'users'> | null> {
  const identity = await ctx.auth.getUserIdentity();
  const authOrganizationId = getAuthOrganizationId(identity);
  if (!identity || authOrganizationId !== organizationId) {
    return null;
  }

  return ctx.db
    .query('users')
    .withIndex('by_workos_id_and_organization', (q) => (
      q.eq('workosId', identity.subject).eq('organizationId', organizationId)
    ))
    .unique();
}

export async function requireOrganizationUser(
  ctx: OrganizationCtx,
  organizationId: string
): Promise<Doc<'users'>> {
  const user = await getOrganizationUser(ctx, organizationId);
  if (!user) {
    throw new Error('Forbidden');
  }
  await requireUserInOrganization(ctx, user._id, organizationId);
  return user;
}

/** Like `requireOrganizationUser`, for changes only the app's `admin` role may make. */
export async function requireOrganizationAdmin(
  ctx: OrganizationCtx,
  organizationId: string
): Promise<Doc<'users'>> {
  const user = await requireOrganizationUser(ctx, organizationId);
  if (user.role !== 'admin') {
    throw new Error('Forbidden');
  }
  return user;
}

/** The caller's user in the organization their session is scoped to. */
export async function requireCurrentUser(ctx: OrganizationCtx): Promise<Doc<'users'>> {
  const organizationId = getAuthOrganizationId(await ctx.auth.getUserIdentity());
  if (!organizationId) {
    throw new Error('Forbidden');
  }
  return requireOrganizationUser(ctx, organizationId);
}
