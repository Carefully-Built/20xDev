import { createSuperAdminPage } from '@carefully-built/saas-kit/next';
import { api } from '@convex/_generated/api';

import { convexServer } from '@/lib/convex-server';
import { syncAuthenticatedUser } from '@/lib/convex-user-sync';
import { createSession, getSession } from '@/lib/session';
import { SUPER_ADMIN_EMAILS_ENV } from '@/lib/super-admin-access';
import { WORKOS_CLIENT_ID, WORKOS_REDIRECT_URI, workos } from '@/lib/workos';

async function getOrganizationLogoUrl(organizationId: string): Promise<string | null> {
  if (!convexServer) {
    return null;
  }

  const organization = await convexServer.query(api.functions.organizations.queries.getByWorkosId, {
    workosId: organizationId,
  });

  return organization?.logoUrl ?? null;
}

/**
 * The kit builds the single sign-on URL itself and cannot attach a state. Point
 * it at the route that does; everything else is the real client. The getters
 * keep the client lazy: the build loads this module without credentials.
 */
const superAdminWorkos = {
  get organizations(): typeof workos.organizations {
    return workos.organizations;
  },
  get userManagement(): typeof workos.userManagement {
    return new Proxy(workos.userManagement, {
      get(target, property): unknown {
        if (property === 'getAuthorizationUrl') {
          return ({ organizationId = '' }: { organizationId?: string }): string =>
            `/api/auth/authorize?${new URLSearchParams({ organization_id: organizationId }).toString()}`;
        }
        const value: unknown = Reflect.get(target, property);
        return typeof value === 'function' ? (value.bind(target) as unknown) : value;
      },
    });
  },
};

const SuperAdminPage = createSuperAdminPage({
  access: {
    allowedEmailsEnv: SUPER_ADMIN_EMAILS_ENV,
    fallbackPath: '/dashboard',
    loginPath: '/login',
  },
  basePath: '/super-admin',
  enterPath: '/dashboard',
  getOrganizationLogoUrl,
  getRedirectUri: () => Promise.resolve(WORKOS_REDIRECT_URI),
  session: {
    createSession,
    getSession,
  },
  syncUser: async (user, organizationId) => {
    await syncAuthenticatedUser(user, organizationId);
  },
  workos: superAdminWorkos,
  workosClientId: WORKOS_CLIENT_ID,
});

export const dynamic = 'force-dynamic';

export default SuperAdminPage;
