import { v } from 'convex/values';

import { internal } from '../../_generated/api';
import { action } from '../../_generated/server';
import { isValidServerProof, MANAGE_ORGANIZATION_PURPOSE } from '../../lib/server_proof';

/**
 * Whether a user may change an organization, for the app's server only. API
 * routes ask it before they change anything in WorkOS.
 */
export const canManageFromServer = action({
  args: {
    subject: v.object({ organizationId: v.string(), userId: v.string() }),
    proof: v.object({ expiresAt: v.number(), signature: v.string() }),
  },
  handler: async (ctx, { proof, subject }): Promise<boolean> => {
    const isTrusted = await isValidServerProof(
      process.env.WORKOS_API_KEY,
      MANAGE_ORGANIZATION_PURPOSE,
      subject,
      proof,
    );

    if (!isTrusted) {
      throw new Error('Unauthorized');
    }

    return ctx.runQuery(internal.functions.organizations.queries.canUserManage, subject);
  },
});
