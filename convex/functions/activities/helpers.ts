import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';

/** A private activity is for its author, its assignee and its participants. */
export function canSeeActivity(activity: Doc<'activities'>, user: Doc<'users'>): boolean {
  return (
    activity.visibility === 'public' ||
    [activity.createdBy, activity.assignedUserId, ...activity.participantUserIds].includes(user._id)
  );
}

export async function getScopedActivity(
  ctx: MutationCtx | QueryCtx,
  id: Doc<'activities'>['_id'],
  organizationId: string,
  user: Doc<'users'>,
): Promise<Doc<'activities'>> {
  const activity = await ctx.db.get(id);

  if (activity?.organizationId !== organizationId || !canSeeActivity(activity, user)) {
    throw new Error('Activity not found');
  }

  return activity;
}

/** An activity must not point at a user row of another organization. */
export async function assertOrganizationMembers(
  ctx: MutationCtx,
  organizationId: string,
  userIds: readonly Id<'users'>[],
): Promise<void> {
  const users = await Promise.all([...new Set(userIds)].map((id) => ctx.db.get(id)));

  if (users.some((user) => user?.organizationId !== organizationId)) {
    throw new Error('User not found');
  }
}

export async function listUsersById(
  ctx: QueryCtx,
  ids: readonly Doc<'users'>['_id'][],
): Promise<Map<string, Doc<'users'>>> {
  const users = await Promise.all(ids.map((id) => ctx.db.get(id)));
  return new Map(users.flatMap((user) => (user ? [[String(user._id), user]] : [])));
}

export function formatUserName(user: Doc<'users'> | undefined): string {
  return user?.name ?? user?.email ?? 'User';
}
