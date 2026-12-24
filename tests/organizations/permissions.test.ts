import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { DELETE, PATCH } from '@/app/api/organizations/[id]/route';
import { POST } from '@/app/api/organizations/route';

const mocks = vi.hoisted(() => ({
  canManageOrganization: vi.fn(),
  createOrganization: vi.fn(),
  deleteOrganization: vi.fn(),
  getOrganization: vi.fn(),
  listOrganizationMemberships: vi.fn(),
  sync: vi.fn(),
  updateOrganization: vi.fn(),
}));

vi.mock('@/lib/session', () => ({
  getSession: () => Promise.resolve({ user: { id: 'user_1' } }),
  refreshSession: vi.fn(),
}));
vi.mock('@/lib/convex-server', () => ({
  canManageOrganization: mocks.canManageOrganization,
  convexServer: null,
}));
vi.mock('@/lib/convex-user-sync', () => ({ syncAuthenticatedUser: mocks.sync }));
vi.mock('@/lib/workos', () => ({
  workos: {
    organizations: {
      createOrganization: mocks.createOrganization,
      deleteOrganization: mocks.deleteOrganization,
      getOrganization: mocks.getOrganization,
      updateOrganization: mocks.updateOrganization,
    },
    userManagement: {
      createOrganizationMembership: vi.fn(),
      listOrganizationMemberships: mocks.listOrganizationMemberships,
    },
  },
}));

function memberWithWorkOSRole(slug: string): void {
  mocks.listOrganizationMemberships.mockResolvedValue({
    data: [{ organizationId: 'org_1', role: { slug } }],
  });
}

const context = (id = 'org_1') => ({ params: Promise.resolve({ id }) });
const request = (method: string): NextRequest =>
  new NextRequest('https://app.example.com/api/organizations/org_1', {
    body: JSON.stringify({ name: 'New name' }),
    method,
  });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getOrganization.mockResolvedValue({ id: 'org_1', metadata: {}, name: 'Acme' });
});

describe('changing an organization', () => {
  test('an app admin may, even as a plain member in WorkOS', async () => {
    memberWithWorkOSRole('member');
    mocks.canManageOrganization.mockResolvedValue(true);

    expect((await PATCH(request('PATCH'), context())).status).toBe(200);
    expect((await DELETE(request('DELETE'), context())).status).toBe(200);
    expect(mocks.canManageOrganization).toHaveBeenCalledWith('user_1', 'org_1');
  });

  test('an app member may not, even as an admin in WorkOS', async () => {
    memberWithWorkOSRole('admin');
    mocks.canManageOrganization.mockResolvedValue(false);

    expect((await PATCH(request('PATCH'), context())).status).toBe(403);
    expect((await DELETE(request('DELETE'), context())).status).toBe(403);
    expect(mocks.updateOrganization).not.toHaveBeenCalled();
    expect(mocks.deleteOrganization).not.toHaveBeenCalled();
  });

  test('a stored admin role is worth nothing after leaving the organization', async () => {
    mocks.listOrganizationMemberships.mockResolvedValue({ data: [] });
    mocks.canManageOrganization.mockResolvedValue(true);

    expect((await PATCH(request('PATCH'), context())).status).toBe(403);
  });
});

test('creating an organization records its creator', async () => {
  mocks.createOrganization.mockResolvedValue({ id: 'org_1', name: 'Acme' });

  expect((await POST(request('POST'))).status).toBe(200);
  expect(mocks.createOrganization).toHaveBeenCalledWith({
    metadata: { app_creator_id: 'user_1' },
    name: 'New name',
  });
  expect(mocks.sync).toHaveBeenCalledWith({ id: 'user_1' }, 'org_1', true);
});
