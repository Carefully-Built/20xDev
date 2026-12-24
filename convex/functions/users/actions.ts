import { v } from 'convex/values';

import { internal } from '../../_generated/api';
import { action } from '../../_generated/server';
import { isValidServerProof, SYNC_USER_PURPOSE } from '../../lib/server_proof';
import { syncedUserValidator } from '../../tables/users';

import type { Id } from '../../_generated/dataModel';

/**
 * Sign-in sync, called by the app's server only.
 *
 * It runs before the browser holds a Convex token, so there is no identity to
 * check. The signature stands in for it: without WORKOS_API_KEY nobody can write
 * a user row or attach a user to an organization.
 */
export const syncFromServer = action({
  args: {
    user: syncedUserValidator,
    proof: v.object({ expiresAt: v.number(), signature: v.string() }),
  },
  handler: async (ctx, args): Promise<Id<'users'>> => {
    const isTrusted = await isValidServerProof(
      process.env.WORKOS_API_KEY,
      SYNC_USER_PURPOSE,
      args.user,
      args.proof,
    );

    if (!isTrusted) {
      throw new Error('Unauthorized');
    }

    return ctx.runMutation(internal.functions.users.mutations.syncFromWorkOS, args.user);
  },
});
