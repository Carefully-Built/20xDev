import { getActiveOrgRecord } from '@carefully-built/saas-kit/convex-crud';

import type { Doc } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';

/** A private note is for its author only. */
export function canSeeNote(note: Doc<'notes'>, user: Doc<'users'>): boolean {
  return note.visibility === 'public' || note.createdBy === user._id;
}

export async function getScopedNote(
  ctx: MutationCtx | QueryCtx,
  id: Doc<'notes'>['_id'],
  organizationId: string,
  user: Doc<'users'>,
): Promise<Doc<'notes'>> {
  const note = await getActiveOrgRecord<Doc<'notes'>>(ctx, id, organizationId, 'Note not found');

  if (!canSeeNote(note, user)) {
    throw new Error('Note not found');
  }

  return note;
}
