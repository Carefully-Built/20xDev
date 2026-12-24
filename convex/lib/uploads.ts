import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';

const CLAIM_WINDOW_MS = 60 * 60 * 1000;

async function isReferenced(ctx: MutationCtx, storageId: Id<'_storage'>): Promise<boolean> {
  const references = await Promise.all([
    ctx.db
      .query('uploads')
      .withIndex('by_storage', (q) => q.eq('storageId', storageId))
      .first(),
    // Rows written before the uploads table existed.
    ctx.db
      .query('files')
      .withIndex('by_storage', (q) => q.eq('storageId', storageId))
      .first(),
    ctx.db
      .query('organizations')
      .withIndex('by_logo', (q) => q.eq('logoId', storageId))
      .first(),
  ]);

  return references.some(Boolean);
}

/**
 * Call this before saving a storage id sent by a client. The id alone proves
 * nothing: without this check a user could attach, read and delete a blob that
 * belongs to another organization. A blob can be claimed once, soon after upload.
 */
export async function claimUpload(
  ctx: MutationCtx,
  storageId: Id<'_storage'>,
  organizationId: string,
  user: Doc<'users'>,
): Promise<void> {
  const now = Date.now();
  const blob = await ctx.db.system.get(storageId);

  if (!blob || blob._creationTime < now - CLAIM_WINDOW_MS || (await isReferenced(ctx, storageId))) {
    throw new Error('Upload not found');
  }

  await ctx.db.insert('uploads', {
    storageId,
    organizationId,
    uploadedBy: user._id,
    createdAt: now,
  });
}

/** Deletes the blob and its claim. */
export async function deleteUpload(ctx: MutationCtx, storageId: Id<'_storage'>): Promise<void> {
  const claim = await ctx.db
    .query('uploads')
    .withIndex('by_storage', (q) => q.eq('storageId', storageId))
    .first();

  if (claim) {
    await ctx.db.delete(claim._id);
  }
  await ctx.storage.delete(storageId);
}
