import { v } from 'convex/values';

import { internalMutation, mutation } from '../../_generated/server';
import { requireOrganizationUser } from '../../lib/organization_user';
import { upsertUserRecord } from '../../lib/workos_user_sync';
import { integrationPreferencesValidator, syncedUserValidator } from '../../tables/users';

/**
 * Writes a user row, its organization and its admin role, so it must not be
 * public.
 */
export const syncFromWorkOS = internalMutation({
  args: syncedUserValidator,
  handler: async (ctx, { isOrganizationAdmin, organizationId, ...user }) => {
    return upsertUserRecord(ctx, user, organizationId, isOrganizationAdmin);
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
