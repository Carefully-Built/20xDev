import { v } from 'convex/values';

import { internalMutation, mutation } from '../../_generated/server';
import { requireOrganizationUser } from '../../lib/organization_user';
import { upsertUserRecord } from '../../lib/workos_user_sync';
import {
  integrationPreferencesValidator,
  syncedUserValidator,
  userRoleValidator,
} from '../../tables/users';

/**
 * Writes a user row and its organization, and makes a creator the first admin,
 * so it must not be public.
 */
export const syncFromWorkOS = internalMutation({
  args: syncedUserValidator,
  handler: async (ctx, { isOrganizationCreator, organizationId, ...user }) => {
    return upsertUserRecord(ctx, user, organizationId, isOrganizationCreator);
  },
});

/**
 * Changes a member's role in the app. Internal: run it from the Convex dashboard
 * or `convex run`, for example for an organization created in WorkOS, which has
 * no creator here and so starts without an admin.
 */
export const setRole = internalMutation({
  args: { workosId: v.string(), organizationId: v.string(), role: userRoleValidator },
  handler: async (ctx, { organizationId, role, workosId }) => {
    const user = await ctx.db
      .query('users')
      .withIndex('by_workos_id_and_organization', (q) =>
        q.eq('workosId', workosId).eq('organizationId', organizationId),
      )
      .unique();

    if (!user) {
      throw new Error('This user has not opened that organization yet');
    }
    await ctx.db.patch(user._id, { role, updatedAt: Date.now() });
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
