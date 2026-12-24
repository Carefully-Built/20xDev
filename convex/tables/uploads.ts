import { defineTable } from 'convex/server';
import { v } from 'convex/values';

/** Who a stored blob belongs to. Written by `claimUpload`, once per blob. */
export const uploadsTable = defineTable({
  storageId: v.id('_storage'),
  organizationId: v.string(),
  uploadedBy: v.id('users'),
  createdAt: v.number(),
}).index('by_storage', ['storageId']);
