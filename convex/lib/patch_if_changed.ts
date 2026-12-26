import type { Doc } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';

type UserFields = Partial<Omit<Doc<'users'>, '_id' | '_creationTime' | 'updatedAt'>>;

/**
 * Patches a user row only when a field really changes, and stamps `updatedAt`
 * with it. A Convex write re-runs every live query that read the document, in
 * every open tab, even when the new values equal the old ones. Every
 * authenticated query reads the `users` row, so a write nobody needed is paid
 * once per open query.
 *
 * Fields are compared by identity: pass scalars, not objects or arrays.
 */
export async function patchUserIfChanged(
  ctx: MutationCtx,
  existing: Doc<'users'>,
  fields: UserFields,
): Promise<boolean> {
  const current: Record<string, unknown> = existing;
  if (Object.entries(fields).every(([key, value]) => Object.is(current[key], value))) {
    return false;
  }
  await ctx.db.patch(existing._id, { ...fields, updatedAt: Date.now() });
  return true;
}
