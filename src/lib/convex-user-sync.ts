import { syncWorkOSUserToConvex } from './convex-server';

export interface SyncableWorkOSUser {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  profilePictureUrl?: string | null;
}

/**
 * Copies the user to Convex. A failure is logged and does not stop the sign-in:
 * the dashboard layout runs the sync again on a later visit. True when it worked.
 */
export async function syncAuthenticatedUser(
  user: SyncableWorkOSUser,
  organizationId?: string | null,
  isOrganizationCreator?: boolean,
): Promise<boolean> {
  try {
    await syncWorkOSUserToConvex(user, organizationId ?? undefined, isOrganizationCreator);
    return true;
  } catch (error) {
    console.error('Error syncing authenticated user:', error);
    return false;
  }
}
