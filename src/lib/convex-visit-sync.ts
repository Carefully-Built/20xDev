import { syncAuthenticatedUser, type SyncableWorkOSUser } from './convex-user-sync';

/**
 * The dashboard layout syncs the signed-in user on every full page load, and
 * nearly every load finds nothing new: Convex calls that cost money and hold the
 * page back. A server instance therefore remembers what it already sent.
 *
 * `sent` holds everything the sync writes, so a changed profile, organization
 * or creator is sent at once. The time limit only covers rows changed from
 * elsewhere. Sign-in, organization creation and organization switch call
 * `syncAuthenticatedUser` directly and always sync.
 */
export const VISIT_SYNC_TTL_MS = 5 * 60_000;
const MAX_ENTRIES = 1000;

/** User and organization → the last thing sent for them. */
const lastSync = new Map<string, { sent: string; at: number }>();

export async function syncUserOnVisit(
  user: SyncableWorkOSUser,
  organizationId?: string | null,
  isOrganizationCreator?: boolean,
): Promise<void> {
  const key = JSON.stringify([user.id, organizationId ?? null]);
  const sent = JSON.stringify([
    user.email,
    user.firstName ?? null,
    user.lastName ?? null,
    user.profilePictureUrl ?? null,
    isOrganizationCreator ?? false,
  ]);
  const now = Date.now();
  const last = lastSync.get(key);
  if (last?.sent === sent && now - last.at < VISIT_SYNC_TTL_MS) {
    return;
  }

  // A failed sync is not remembered: the next load tries again.
  if (!(await syncAuthenticatedUser(user, organizationId, isOrganizationCreator))) {
    return;
  }

  lastSync.delete(key);
  lastSync.set(key, { sent, at: now });
  if (lastSync.size > MAX_ENTRIES) {
    const oldest = lastSync.keys().next().value;
    if (oldest !== undefined) {
      lastSync.delete(oldest);
    }
  }
}
