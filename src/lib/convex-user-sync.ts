import { syncWorkOSUserToConvex } from './convex-server';

interface SyncableWorkOSUser {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  profilePictureUrl?: string | null;
}

/**
 * Copies the user to Convex. A failure is logged and does not stop the sign-in:
 * the dashboard layout runs the sync again on every visit.
 */
export async function syncAuthenticatedUser(
  user: SyncableWorkOSUser,
  organizationId?: string | null,
  isOrganizationCreator?: boolean,
): Promise<void> {
  try {
    await syncWorkOSUserToConvex(user, organizationId ?? undefined, isOrganizationCreator);
  } catch (error) {
    console.error('Error syncing authenticated user:', error);
  }
}
