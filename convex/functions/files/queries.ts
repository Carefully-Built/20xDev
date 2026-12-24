import { v } from 'convex/values';

import { query } from '../../_generated/server';
import { getOrganizationUser } from '../../lib/organization_user';

import type { Doc } from '../../_generated/dataModel';
import type { QueryCtx } from '../../_generated/server';

type FileWithUrl = Omit<Doc<'files'>, 'storageId'> & { url: string | null };

/** The storage id stays on the server: clients need the URL only. */
async function withUrl(
  ctx: QueryCtx,
  { storageId, ...file }: Doc<'files'>,
): Promise<FileWithUrl> {
  return { ...file, url: await ctx.storage.getUrl(storageId) };
}

/**
 * Get all files for an organization with URLs
 */
export const listByOrganization = query({
  args: { organizationId: v.string() },
  handler: async (ctx, args) => {
    if (!(await getOrganizationUser(ctx, args.organizationId))) {
      return [];
    }

    const files = await ctx.db
      .query('files')
      .withIndex('by_organization', (q) => q.eq('organizationId', args.organizationId))
      .order('desc')
      .collect();

    // Get URLs for all files
    return Promise.all(
      files.map((file) => withUrl(ctx, file))
    );
  },
});

/**
 * Get a single file by ID with URL
 */
export const getById = query({
  args: { id: v.id('files') },
  handler: async (ctx, args) => {
    const file = await ctx.db.get(args.id);
    if (!file || !(await getOrganizationUser(ctx, file.organizationId))) {
      return null;
    }

    return withUrl(ctx, file);
  },
});

/**
 * Get files by type (images, documents, etc.)
 */
export const listByType = query({
  args: { 
    organizationId: v.string(),
    mimeTypePrefix: v.string(), // e.g., 'image/', 'application/pdf'
  },
  handler: async (ctx, args) => {
    if (!(await getOrganizationUser(ctx, args.organizationId))) {
      return [];
    }

    const allFiles = await ctx.db
      .query('files')
      .withIndex('by_organization', (q) => q.eq('organizationId', args.organizationId))
      .collect();

    const filtered = allFiles.filter((f) => f.mimeType.startsWith(args.mimeTypePrefix));

    return Promise.all(
      filtered.map((file) => withUrl(ctx, file))
    );
  },
});
