import { api } from '@convex/_generated/api';
import {
  MANAGE_ORGANIZATION_PURPOSE,
  signServerPayload,
  SYNC_USER_PURPOSE,
} from '@convex/lib/server_proof';
import { ConvexHttpClient } from 'convex/browser';

import type { Id } from '@convex/_generated/dataModel';

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

export const convexServer = convexUrl ? new ConvexHttpClient(convexUrl) : null;

interface SyncUserParams {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  profilePictureUrl?: string | null;
}

async function syncConvexUser(
  user: SyncUserParams,
  organizationId?: string,
  isOrganizationCreator?: boolean,
): Promise<Id<'users'> | null> {
  const secret = process.env.WORKOS_API_KEY;
  if (!convexServer || !secret) {
    console.warn('Convex or WorkOS not configured - skipping user sync');
    return null;
  }

  const payload = {
    workosId: user.id,
    email: user.email,
    firstName: user.firstName ?? undefined,
    lastName: user.lastName ?? undefined,
    imageUrl: user.profilePictureUrl ?? undefined,
    organizationId,
    isOrganizationCreator,
  };

  return convexServer.action(api.functions.users.actions.syncFromServer, {
    user: payload,
    proof: await signServerPayload(secret, SYNC_USER_PURPOSE, payload),
  });
}

export async function syncWorkOSUserToConvex(
  user: SyncUserParams,
  organizationId?: string,
  isOrganizationCreator?: boolean,
): Promise<Id<'users'> | null> {
  const syncedUser = await syncConvexUser(user);
  if (!organizationId) {
    return syncedUser;
  }
  return syncConvexUser(user, organizationId, isOrganizationCreator);
}

/** Reads the app's own role, never the WorkOS one. False when it cannot be read. */
export async function canManageOrganization(
  userId: string,
  organizationId: string,
): Promise<boolean> {
  const secret = process.env.WORKOS_API_KEY;
  if (!convexServer || !secret) {
    return false;
  }

  const subject = { organizationId, userId };
  return convexServer.action(api.functions.organizations.actions.canManageFromServer, {
    subject,
    proof: await signServerPayload(secret, MANAGE_ORGANIZATION_PURPOSE, subject),
  });
}
