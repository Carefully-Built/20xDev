import { v } from 'convex/values';

import { internalMutation, mutation } from '../../_generated/server';
import { requireOrganizationUser } from '../../lib/organization_user';
import { upsertUserRecord } from '../../lib/workos_user_sync';
import { integrationPreferencesValidator, syncedUserValidator } from '../../tables/users';

/**
 * Writes a user row and its organization, so it must not be public. It takes no
 * role: a new row starts as `member` and an existing one keeps its role.
 */
export const syncFromWorkOS = internalMutation({
  args: syncedUserValidator,
  handler: async (ctx, { organizationId, ...user }) => {
    return upsertUserRecord(ctx, user, organizationId);
  },
});

export const updateIntegrationPreferences = mutation({
  args: {
    id: v.id('users'),
    organizationId: v.string(),
    integrationPreferences: integrationPreferencesValidator,
  },
  handler: async (ctx, args) => {
    const currentUser = await requireOrganizationUser(ctx, args.organizationId);

    if (currentUser._id !== args.id) {
      throw new Error('Forbidden');
    }

    await ctx.db.patch(args.id, {
      integrationPreferences: args.integrationPreferences,
      updatedAt: Date.now(),
    });

    return await ctx.db.get(args.id);
  },
});
