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

/**
 * Whether this user may change the organization itself: its name, its logo, or
 * whether it exists. The role is the app's own, stored on the user's row for
 * that organization. Never use the WorkOS membership role here: it says who
 * administers the WorkOS organization, not what the person may do in the app.
 */
export function canManageOrganization(user: Pick<Doc<'users'>, 'role'> | null): boolean {
  return user?.role === 'admin';
}

/** Like `requireOrganizationUser`, for changes to the organization itself. */
export async function requireOrganizationManager(
  ctx: OrganizationCtx,
  organizationId: string
): Promise<Doc<'users'>> {
  const user = await requireOrganizationUser(ctx, organizationId);
  if (!canManageOrganization(user)) {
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
