import { syncAuthenticatedUser, type SyncableWorkOSUser } from './convex-user-sync';

/**
 * The dashboard layout syncs the signed-in user on every full page load, and
 * nearly every load finds nothing new: Convex calls that cost money and hold the
 * page back. A server instance therefore remembers what it already sent.
 *
 * The key holds everything the sync writes, so a changed profile, organization
 * or creator is sent at once. The time limit only covers rows changed from
 * elsewhere. Sign-in, organization creation and organization switch call
 * `syncAuthenticatedUser` directly and always sync.
 */
export const VISIT_SYNC_TTL_MS = 5 * 60_000;
const MAX_ENTRIES = 1000;

const syncedAt = new Map<string, number>();

export async function syncUserOnVisit(
  user: SyncableWorkOSUser,
  organizationId?: string | null,
  isOrganizationCreator?: boolean,
): Promise<void> {
  const key = JSON.stringify([
    user.id,
    user.email,
    user.firstName ?? null,
    user.lastName ?? null,
    user.profilePictureUrl ?? null,
    organizationId ?? null,
    isOrganizationCreator ?? false,
  ]);
  const now = Date.now();
  const last = syncedAt.get(key);
  if (last !== undefined && now - last < VISIT_SYNC_TTL_MS) {
    return;
  }

  // A failed sync is not remembered: the next load tries again.
  if (!(await syncAuthenticatedUser(user, organizationId, isOrganizationCreator))) {
    return;
  }

  syncedAt.delete(key);
  syncedAt.set(key, now);
  if (syncedAt.size > MAX_ENTRIES) {
    const oldest = syncedAt.keys().next().value;
    if (oldest !== undefined) {
      syncedAt.delete(oldest);
    }
  }
}
