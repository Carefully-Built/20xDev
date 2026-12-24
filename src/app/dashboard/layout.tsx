import { redirect } from 'next/navigation';

import { DashboardShell } from './_components/dashboard-shell';

import { syncAuthenticatedUser } from '@/lib/convex-user-sync';
import { getActiveOrganizationId, listUserOrganizations } from '@/lib/organization-memberships';
import { getSession } from '@/lib/session';
import { isSuperAdminEmailAllowed } from '@/lib/super-admin-access';
import { ConvexClientProvider, OrganizationProvider, UserProvider } from '@/providers';

interface DashboardLayoutProps {
  readonly children: React.ReactNode;
}

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: DashboardLayoutProps): Promise<React.ReactElement> {
  const session = await getSession();

  if (!session?.user) {
    redirect('/login');
  }

  const memberships = await listUserOrganizations(session.user.id).catch((error: unknown) => {
    console.error('Error loading organizations:', error);
    return null;
  });

  // Only when WorkOS answered: an outage must not ask for a second organization.
  if (memberships?.length === 0) {
    redirect('/onboarding');
  }

  const organizations = memberships ?? [];
  const organizationId = getActiveOrganizationId(organizations, session.organizationId);

  const isCreator = organizations.find(({ id }) => id === organizationId)?.isCreator;

  await syncAuthenticatedUser(session.user, organizationId, isCreator);

  const name =
    `${session.user.firstName ?? ''} ${session.user.lastName ?? ''}`.trim() || session.user.email;
  const canAccessSuperAdmin = isSuperAdminEmailAllowed(session.user.email);

  return (
    <ConvexClientProvider>
      <OrganizationProvider initialOrganizationId={organizationId ?? undefined}>
        <UserProvider
          initialUser={{
            email: session.user.email,
            firstName: session.user.firstName ?? undefined,
            id: session.user.id,
            imageUrl: session.user.profilePictureUrl ?? undefined,
            lastName: session.user.lastName ?? undefined,
            name,
            organizationId: organizationId ?? undefined,
          }}
        >
          <DashboardShell
            canAccessSuperAdmin={canAccessSuperAdmin}
            initialOrganizationId={organizationId}
            initialOrganizations={organizations}
          >
            {children}
          </DashboardShell>
        </UserProvider>
      </OrganizationProvider>
    </ConvexClientProvider>
  );
}
