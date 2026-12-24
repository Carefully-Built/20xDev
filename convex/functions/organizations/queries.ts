import { v } from 'convex/values';

import { internalQuery, query } from '../../_generated/server';
import { canManageOrganization, getOrganizationUser } from '../../lib/organization_user';

// ============================================================
// GET ORGANIZATION BY WORKOS ID
// Public by design: the server reads logos before a Convex token exists, for
// every organization the user can switch to. It returns the logo and nothing
// else from the row.
// ============================================================

export const getByWorkosId = query({
  args: { workosId: v.string() },
  handler: async (ctx, args) => {
    const org = await ctx.db
      .query('organizations')
      .withIndex('by_workos_id', (q) => q.eq('workosId', args.workosId))
      .unique();

    if (!org) {
      return null;
    }

    // Get the logo URL if we have a logo
    let logoUrl: string | null = null;
    if (org.logoId) {
      logoUrl = await ctx.storage.getUrl(org.logoId);
    }

    return { workosId: org.workosId, logoUrl };
  },
});

/** Whether the signed-in user may change this organization. */
export const canManage = query({
  args: { workosId: v.string() },
  handler: async (ctx, args) =>
    canManageOrganization(await getOrganizationUser(ctx, args.workosId)),
});

/** The same answer for a user the server names; see `canManageFromServer`. */
export const canUserManage = internalQuery({
  args: { organizationId: v.string(), userId: v.string() },
  handler: async (ctx, { organizationId, userId }) =>
    canManageOrganization(
      await ctx.db
        .query('users')
        .withIndex('by_workos_id_and_organization', (q) =>
          q.eq('workosId', userId).eq('organizationId', organizationId),
        )
        .unique(),
    ),
});
