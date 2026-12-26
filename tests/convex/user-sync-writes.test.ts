import { patchUserRecords, upsertUserRecord } from '@convex/lib/workos_user_sync';
import { expect, test, vi } from 'vitest';

import type { Doc } from '@convex/_generated/dataModel';
import type { MutationCtx } from '@convex/_generated/server';

const row = {
  _id: 'row_1',
  _creationTime: 1,
  workosId: 'user_1',
  email: 'a@example.com',
  name: 'Ada',
  firstName: 'Ada',
  organizationId: 'org_1',
  role: 'admin',
  createdAt: 1,
  updatedAt: 1,
} as unknown as Doc<'users'>;

const user = { workosId: 'user_1', email: 'a@example.com', firstName: 'Ada', lastName: null };

function contextWith(existing: Doc<'users'>): {
  ctx: MutationCtx;
  patch: ReturnType<typeof vi.fn>;
} {
  const patch = vi.fn();
  const found = {
    unique: () => Promise.resolve(existing),
    collect: () => Promise.resolve([existing]),
  };
  const db = { patch, query: () => ({ withIndex: () => found }) };
  return { ctx: { db } as unknown as MutationCtx, patch };
}

test('a sync that brings nothing new writes nothing', async () => {
  const { ctx, patch } = contextWith(row);
  expect(await upsertUserRecord(ctx, user, 'org_1')).toBe('row_1');
  await patchUserRecords(ctx, user);
  expect(patch).not.toHaveBeenCalled();
});

test('a changed or removed field is written, and the role is kept', async () => {
  const { ctx, patch } = contextWith(row);
  await upsertUserRecord(ctx, { ...user, email: 'b@example.com' }, 'org_1');
  expect(patch).toHaveBeenLastCalledWith(
    'row_1',
    expect.objectContaining({ email: 'b@example.com', role: 'admin' }),
  );

  await patchUserRecords(ctx, { ...user, firstName: null });
  expect(patch).toHaveBeenLastCalledWith(
    'row_1',
    expect.objectContaining({ firstName: undefined, name: undefined }),
  );
});
