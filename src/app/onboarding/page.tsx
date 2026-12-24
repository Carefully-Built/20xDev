import { redirect } from 'next/navigation';

import { OnboardingForm } from './_components/onboarding-form';

import type { Metadata } from 'next';

import { listUserOrganizations } from '@/lib/organization-memberships';
import { getReturnPath, HOME_PATH, RETURN_PARAM, withReturnPath } from '@/lib/return-path';
import { getSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Create your organization',
};

interface OnboardingPageProps {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** A user without an organization creates one here, then opens the page they asked for. */
export default async function OnboardingPage({
  searchParams,
}: OnboardingPageProps): Promise<React.ReactElement> {
  const from = (await searchParams)[RETURN_PARAM];
  const returnPath = getReturnPath(typeof from === 'string' ? from : null);
  const session = await getSession();

  if (!session?.user) {
    redirect(withReturnPath('/login', returnPath));
  }

  const organizations = await listUserOrganizations(session.user.id);

  if (organizations.length > 0) {
    // A page that sent the user here for want of an organization in the session
    // would send them back again, so only the dashboard is safe then.
    redirect(session.organizationId ? returnPath : HOME_PATH);
  }

  return (
    <main className="bg-background flex min-h-screen items-center justify-center px-4">
      <div className="border-border bg-card w-full max-w-sm space-y-6 rounded-lg border p-6 shadow-sm">
        <header className="space-y-1 text-center">
          <h1 className="text-2xl font-semibold">Create your organization</h1>
          <p className="text-muted-foreground text-sm">
            Your data lives in an organization. You can invite teammates later.
          </p>
        </header>
        <OnboardingForm returnPath={returnPath} />
        <p className="text-muted-foreground text-center text-xs">
          Signed in as <strong>{session.user.email}</strong>
        </p>
      </div>
    </main>
  );
}
