import { afterEach, beforeEach, expect, it, vi } from 'vitest';

interface PageOptions {
  workos: {
    userManagement: { getAuthorizationUrl: (options: { organizationId: string }) => string };
  };
}

const createSuperAdminPage = vi.hoisted(() => vi.fn((_options: unknown) => () => null));

vi.mock('server-only', () => ({}));
vi.mock('@carefully-built/saas-kit/next', () => ({ createSuperAdminPage }));
vi.mock('@/lib/convex-server', () => ({ convexServer: null }));
vi.mock('@/lib/convex-user-sync', () => ({ syncAuthenticatedUser: vi.fn() }));
vi.mock('@/lib/session', () => ({ createSession: vi.fn(), getSession: vi.fn() }));

beforeEach(() => {
  vi.resetModules();
  createSuperAdminPage.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it('loads without WorkOS credentials, as the build does', async () => {
  vi.stubEnv('WORKOS_API_KEY', '');
  await expect(import('@/app/super-admin/[[...path]]/page')).resolves.toBeDefined();
});

it('enters a single sign-on organization through the authorize route', async () => {
  vi.stubEnv('WORKOS_API_KEY', 'sk_test_example');
  await import('@/app/super-admin/[[...path]]/page');
  const { workos } = createSuperAdminPage.mock.calls[0]?.[0] as PageOptions;

  expect(workos.userManagement.getAuthorizationUrl({ organizationId: 'org_1' })).toBe(
    '/api/auth/authorize?organization_id=org_1',
  );
});
