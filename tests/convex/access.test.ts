/// <reference types="vite/client" />
import { convexTest, type TestConvex } from 'convex-test';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { api, internal } from '@convex/_generated/api';
import { signServerPayload, SYNC_USER_PURPOSE } from '@convex/lib/server_proof';
import schema from '@convex/schema';

import type { Id } from '@convex/_generated/dataModel';

const modules = import.meta.glob([
  '../../convex/**/*.{js,ts}',
  '!../../convex/**/*.d.ts',
  '!../../convex/convex.config.ts',
]);
const secret = 'test-server-key';
const user = { workosId: 'user_a', email: 'a@example.com', organizationId: 'org_a' };

type Backend = TestConvex<typeof schema>;

let t: Backend;
let userA: Id<'users'>;
let userB: Id<'users'>;

/** A signed-in browser: the token carries the user and the active organization. */
function as(subject: string, organizationId: string): ReturnType<Backend['withIdentity']> {
  return t.withIdentity({ subject, org_id: organizationId });
}

beforeEach(async () => {
  vi.stubEnv('WORKOS_API_KEY', secret);
  vi.stubEnv('WORKOS_CLIENT_ID', 'client_test');
  t = convexTest(schema, modules);
  userA = await t.mutation(internal.functions.users.mutations.syncFromWorkOS, user);
  userB = await t.mutation(internal.functions.users.mutations.syncFromWorkOS, {
    workosId: 'user_b',
    email: 'b@example.com',
    organizationId: 'org_b',
  });
});

describe('sign-in sync', () => {
  const { syncFromServer } = api.functions.users.actions;

  test('writes a member when the server signed the payload', async () => {
    const payload = { ...user, workosId: 'user_c', firstName: undefined };
    const proof = await signServerPayload(secret, SYNC_USER_PURPOSE, payload);
    const id = await t.action(syncFromServer, { user: payload, proof });
    const row = await t.run(async (ctx) => ctx.db.get(id));
    expect(row).toMatchObject({ workosId: 'user_c', organizationId: 'org_a', role: 'member' });
  });

  test('refuses a payload changed after signing', async () => {
    const proof = await signServerPayload(secret, SYNC_USER_PURPOSE, user);
    await expect(
      t.action(syncFromServer, { user: { ...user, organizationId: 'org_b' }, proof }),
    ).rejects.toThrow('Unauthorized');
  });

  test.each([
    ['another key', async () => signServerPayload('other', SYNC_USER_PURPOSE, user)],
    ['another purpose', async () => signServerPayload(secret, 'other', user)],
    [
      'an expired proof',
      async () => signServerPayload(secret, SYNC_USER_PURPOSE, user, Date.now() - 120_000),
    ],
    [
      'a far-future proof',
      async () => signServerPayload(secret, SYNC_USER_PURPOSE, user, Date.now() + 600_000),
    ],
    ['a malformed signature', () => ({ expiresAt: Date.now() + 1000, signature: 'zz' })],
  ])('refuses %s', async (_name, createProof) => {
    await expect(t.action(syncFromServer, { user, proof: await createProof() })).rejects.toThrow(
      'Unauthorized',
    );
  });

  test('refuses everything when the deployment has no key', async () => {
    const proof = await signServerPayload(secret, SYNC_USER_PURPOSE, user);
    vi.stubEnv('WORKOS_API_KEY', '');
    await expect(t.action(syncFromServer, { user, proof })).rejects.toThrow('Unauthorized');
  });

  test('the admin role follows the signed flag, and nothing else', async () => {
    const roleAfter = async (current: 'member' | 'viewer' | 'admin', flag?: boolean) => {
      await t.run(async (ctx) => ctx.db.patch(userA, { role: current }));
      const payload = { ...user, isOrganizationAdmin: flag };
      const proof = await signServerPayload(secret, SYNC_USER_PURPOSE, payload);
      await t.action(syncFromServer, { user: payload, proof });
      return t.run(async (ctx) => (await ctx.db.get(userA))?.role);
    };
    expect(await roleAfter('member', true)).toBe('admin');
    expect(await roleAfter('admin', false)).toBe('member');
    expect(await roleAfter('viewer', false)).toBe('viewer');

    const proof = await signServerPayload(secret, SYNC_USER_PURPOSE, user);
    await expect(
      t.action(syncFromServer, { user: { ...user, isOrganizationAdmin: true }, proof }),
    ).rejects.toThrow('Unauthorized');
  });

  test('keeps the role of an existing row', async () => {
    await t.run(async (ctx) => ctx.db.patch(userA, { role: 'admin' }));
    await t.mutation(internal.functions.users.mutations.syncFromWorkOS, user);
    expect(await t.run(async (ctx) => (await ctx.db.get(userA))?.role)).toBe('admin');
  });
});

describe('user preferences', () => {
  const { updateIntegrationPreferences } = api.functions.users.mutations;

  test('a user can change their own row only', async () => {
    const colleague = await t.mutation(internal.functions.users.mutations.syncFromWorkOS, {
      ...user,
      workosId: 'user_c',
    });
    const args = { organizationId: 'org_a', integrationPreferences: {} };
    await expect(
      as('user_a', 'org_a').mutation(updateIntegrationPreferences, { ...args, id: colleague }),
    ).rejects.toThrow('Forbidden');
    await expect(
      as('user_a', 'org_a').mutation(updateIntegrationPreferences, { ...args, id: userA }),
    ).resolves.toMatchObject({ _id: userA });
  });
});

describe('files', () => {
  const { mutations, queries } = api.functions.files;

  async function insertFile(): Promise<Id<'files'>> {
    return t.run(async (ctx) => {
      const storageId = await ctx.storage.store(new Blob(['content']));
      return ctx.db.insert('files', {
        name: 'a.txt',
        mimeType: 'text/plain',
        size: 7,
        storageId,
        organizationId: 'org_a',
        uploadedBy: userA,
        createdAt: 1,
      });
    });
  }

  test('members read and rename the files of their organization', async () => {
    const id = await insertFile();
    const member = as('user_a', 'org_a');
    expect(
      await member.query(queries.listByOrganization, { organizationId: 'org_a' }),
    ).toHaveLength(1);
    await member.mutation(mutations.rename, { id, name: 'b.txt' });
    expect(await member.query(queries.getById, { id })).toMatchObject({ name: 'b.txt' });
    await expect(member.mutation(mutations.generateUploadUrl, {})).resolves.toBeTypeOf('string');
  });

  test('nobody else can read, rename, remove or upload', async () => {
    const id = await insertFile();
    for (const caller of [t, as('user_b', 'org_b'), as('user_b', 'org_a')]) {
      expect(await caller.query(queries.listByOrganization, { organizationId: 'org_a' })).toEqual(
        [],
      );
      expect(await caller.query(queries.getById, { id })).toBeNull();
      await expect(caller.mutation(mutations.rename, { id, name: 'x' })).rejects.toThrow(
        'Forbidden',
      );
      await expect(caller.mutation(mutations.remove, { id })).rejects.toThrow('Forbidden');
    }
    await expect(t.mutation(mutations.generateUploadUrl, {})).rejects.toThrow('Forbidden');
  });
});

describe('uploads', () => {
  const { mutations, queries } = api.functions.files;

  const upload = async (): Promise<Id<'_storage'>> =>
    t.run(async (ctx) => ctx.storage.store(new Blob(['content'])));
  const details = { name: 'a.txt', mimeType: 'text/plain', size: 7 };
  const saveA = async (storageId: Id<'_storage'>): Promise<Id<'files'>> =>
    as('user_a', 'org_a').mutation(mutations.saveFile, {
      ...details,
      storageId,
      organizationId: 'org_a',
    });
  const saveB = async (storageId: Id<'_storage'>): Promise<Id<'files'>> =>
    as('user_b', 'org_b').mutation(mutations.saveFile, {
      ...details,
      storageId,
      organizationId: 'org_b',
    });

  test('a new blob is recorded for its uploader and organization', async () => {
    const storageId = await upload();
    await saveA(storageId);
    expect(await t.run(async (ctx) => ctx.db.query('uploads').collect())).toMatchObject([
      { storageId, organizationId: 'org_a', uploadedBy: userA },
    ]);
  });

  test('a blob of another organization cannot be attached as a file or a logo', async () => {
    const storageId = await upload();
    const id = await saveA(storageId);
    await t.run(async (ctx) => ctx.db.patch(userB, { role: 'admin' }));

    await expect(saveB(storageId)).rejects.toThrow('Upload not found');
    await expect(
      as('user_b', 'org_b').mutation(api.functions.organizations.mutations.saveLogo, {
        workosId: 'org_b',
        storageId,
      }),
    ).rejects.toThrow('Upload not found');
    expect(await as('user_a', 'org_a').query(queries.getById, { id })).toMatchObject({
      url: expect.any(String) as string,
    });
  });

  test('neither can one saved before uploads were recorded, or an old one', async () => {
    const [asFile, asLogo, old] = [await upload(), await upload(), await upload()];
    await t.run(async (ctx) => {
      await ctx.db.insert('files', {
        ...details,
        storageId: asFile,
        organizationId: 'org_a',
        uploadedBy: userA,
        createdAt: 1,
      });
      await ctx.db.insert('organizations', {
        workosId: 'org_a',
        logoId: asLogo,
        createdAt: 1,
        updatedAt: 1,
      });
    });
    await expect(saveB(asFile)).rejects.toThrow('Upload not found');
    await expect(saveB(asLogo)).rejects.toThrow('Upload not found');

    vi.useFakeTimers({ now: Date.now() + 2 * 60 * 60 * 1000, toFake: ['Date'] });
    await expect(saveB(old)).rejects.toThrow('Upload not found');
    vi.useRealTimers();
  });

  test('queries do not return the storage id, and removing deletes the blob', async () => {
    const storageId = await upload();
    const id = await saveA(storageId);
    const member = as('user_a', 'org_a');
    const results = [
      await member.query(queries.getById, { id }),
      ...(await member.query(queries.listByOrganization, { organizationId: 'org_a' })),
      ...(await member.query(queries.listByType, {
        organizationId: 'org_a',
        mimeTypePrefix: 'text/',
      })),
    ];
    expect(results).toHaveLength(3);
    expect(JSON.stringify(results)).not.toContain('storageId');

    await member.mutation(mutations.remove, { id });
    expect(
      await t.run(async (ctx) => [
        await ctx.storage.getUrl(storageId),
        await ctx.db.query('uploads').collect(),
      ]),
    ).toEqual([null, []]);
  });
});

describe('private records', () => {
  const { activities, notes } = api.functions;
  const args = { organizationId: 'org_a' };
  let colleague: Id<'users'>;

  beforeEach(async () => {
    colleague = await t.mutation(internal.functions.users.mutations.syncFromWorkOS, {
      ...user,
      workosId: 'user_c',
    });
  });

  test('a private note is for its author only', async () => {
    const [author, other] = [as('user_a', 'org_a'), as('user_c', 'org_a')];
    const data = { body: 'secret', title: 'Note' };
    const id = await author.mutation(notes.mutations.create, {
      ...args,
      data: { ...data, visibility: 'private' },
    });
    await author.mutation(notes.mutations.create, { ...args, data });

    expect(await author.query(notes.queries.listByOrganization, args)).toHaveLength(2);
    expect(await other.query(notes.queries.listByOrganization, args)).toHaveLength(1);
    for (const attempt of [
      other.query(notes.queries.getById, { ...args, id }),
      other.mutation(notes.mutations.update, { ...args, id, data: { visibility: 'public' } }),
      other.mutation(notes.mutations.remove, { ...args, id }),
    ]) {
      await expect(attempt).rejects.toThrow('Note not found');
    }
    expect(await author.query(notes.queries.getById, { ...args, id })).toMatchObject(data);
  });

  test('a private activity is for its author, assignee and participants', async () => {
    const [author, other] = [as('user_a', 'org_a'), as('user_c', 'org_a')];
    const id = await author.mutation(activities.mutations.create, {
      ...args,
      data: {
        assignedUserId: userA,
        participantUserIds: [userA],
        title: 'Call',
        visibility: 'private',
      },
    });

    expect(await other.query(activities.queries.listByOrganization, args)).toEqual([]);
    for (const attempt of [
      other.mutation(activities.mutations.update, { ...args, id, data: { title: 'x' } }),
      other.mutation(activities.mutations.attachGoogleCalendarEvent, {
        ...args,
        id,
        googleCalendarEventId: 'x',
      }),
      other.mutation(activities.mutations.remove, { ...args, id }),
    ]) {
      await expect(attempt).rejects.toThrow('Activity not found');
    }

    await author.mutation(activities.mutations.update, {
      ...args,
      id,
      data: { participantUserIds: [colleague] },
    });
    expect(await other.query(activities.queries.listByOrganization, args)).toHaveLength(1);
  });
});

describe('organization logo', () => {
  const { mutations, queries } = api.functions.organizations;

  beforeEach(async () => {
    await t.run(async (ctx) => ctx.db.patch(userA, { role: 'admin' }));
  });

  test('a member who is not an admin cannot change it', async () => {
    const storageId = await t.run(async (ctx) => {
      await ctx.db.patch(userA, { role: 'member' });
      return ctx.storage.store(new Blob(['logo']));
    });
    const member = as('user_a', 'org_a');
    await expect(
      member.mutation(mutations.saveLogo, { workosId: 'org_a', storageId }),
    ).rejects.toThrow('Forbidden');
    await expect(member.mutation(mutations.deleteLogo, { workosId: 'org_a' })).rejects.toThrow(
      'Forbidden',
    );
  });

  test('admins save it, others cannot, and the public query returns the logo only', async () => {
    const storageId = await t.run(async (ctx) => ctx.storage.store(new Blob(['logo'])));
    await expect(
      as('user_b', 'org_b').mutation(mutations.saveLogo, { workosId: 'org_a', storageId }),
    ).rejects.toThrow('Forbidden');
    await expect(t.mutation(mutations.deleteLogo, { workosId: 'org_a' })).rejects.toThrow(
      'Forbidden',
    );
    await as('user_a', 'org_a').mutation(mutations.saveLogo, { workosId: 'org_a', storageId });
    const logo = await t.query(queries.getByWorkosId, { workosId: 'org_a' });
    expect(Object.keys(logo ?? {}).sort()).toEqual(['logoUrl', 'workosId']);
  });

  test('refuses a row that belongs to another application', async () => {
    const storageId = await t.run(async (ctx) => {
      await ctx.db.insert('organizations', {
        workosId: 'org_a',
        workosClientId: 'client_other',
        createdAt: 1,
        updatedAt: 1,
      });
      return ctx.storage.store(new Blob(['logo']));
    });
    await expect(
      as('user_a', 'org_a').mutation(mutations.saveLogo, { workosId: 'org_a', storageId }),
    ).rejects.toThrow('workosClientId mismatch');
  });
});

describe('activities', () => {
  test('refuse users of another organization', async () => {
    const { create } = api.functions.activities.mutations;
    const args = (participant: Id<'users'>) => ({
      organizationId: 'org_a',
      data: { title: 'Call', assignedUserId: userA, participantUserIds: [participant] },
    });
    await expect(as('user_a', 'org_a').mutation(create, args(userB))).rejects.toThrow(
      'User not found',
    );
    await expect(as('user_a', 'org_a').mutation(create, args(userA))).resolves.toBeTypeOf('string');
  });
});
