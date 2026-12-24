import { v } from 'convex/values';

import { mutation } from '../../_generated/server';
import { assertOurEnvironment, assertRowBelongsToUs } from '../../lib/organization_environment';
import { requireCurrentUser, requireOrganizationManager } from '../../lib/organization_user';
import { claimUpload, deleteUpload } from '../../lib/uploads';

// ============================================================
// GENERATE UPLOAD URL
// Creates a URL for uploading a logo to Convex storage
// ============================================================

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireCurrentUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

// ============================================================
// SAVE LOGO
// Links an uploaded file to an organization
// Creates the organization record if it doesn't exist
// ============================================================

export const saveLogo = mutation({
  args: {
    workosId: v.string(),
    storageId: v.id('_storage'),
  },
  handler: async (ctx, args) => {
    const currentUser = await requireOrganizationManager(ctx, args.workosId);
    const env = assertOurEnvironment();
    const { clientId, appSlug } = env;
    await claimUpload(ctx, args.storageId, args.workosId, currentUser);
    const now = Date.now();

    // Check if organization exists
    const existing = await ctx.db
      .query('organizations')
      .withIndex('by_workos_id', (q) => q.eq('workosId', args.workosId))
      .unique();

    if (existing) {
      // If the existing record was tagged for a different app, refuse to
      // mutate it. Better to fail loudly than to silently overwrite.
      assertRowBelongsToUs(existing, env, 'mutate', args.workosId);

      // Delete old logo if exists
      if (existing.logoId) {
        await deleteUpload(ctx, existing.logoId);
      }

      // Update with new logo + lazily backfill the env-isolation fields when
      // missing (rows created before this guard landed don't have them).
      await ctx.db.patch(existing._id, {
        logoId: args.storageId,
        updatedAt: now,
        ...(existing.workosClientId ? {} : { workosClientId: clientId }),
        ...(appSlug && !existing.appSlug ? { appSlug } : {}),
      });

      return existing._id;
    }

    // Create new organization record — populate env-isolation fields.
    const id = await ctx.db.insert('organizations', {
      workosId: args.workosId,
      workosClientId: clientId,
      ...(appSlug ? { appSlug } : {}),
      logoId: args.storageId,
      createdAt: now,
      updatedAt: now,
    });

    return id;
  },
});

// ============================================================
// DELETE LOGO
// Removes the logo from an organization
// ============================================================

export const deleteLogo = mutation({
  args: { workosId: v.string() },
  handler: async (ctx, args) => {
    await requireOrganizationManager(ctx, args.workosId);
    const env = assertOurEnvironment();
    const org = await ctx.db
      .query('organizations')
      .withIndex('by_workos_id', (q) => q.eq('workosId', args.workosId))
      .unique();

    if (!org?.logoId) {
      return false;
    }

    // Refuse to delete data tagged for another app.
    assertRowBelongsToUs(org, env, 'delete the logo of', args.workosId);

    // Delete from storage
    await deleteUpload(ctx, org.logoId);

    // Update organization
    await ctx.db.patch(org._id, {
      logoId: undefined,
      updatedAt: Date.now(),
    });

    return true;
  },
});
