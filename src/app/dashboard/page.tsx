import { EmptyStateCard } from '@carefully-built/saas-kit';
import { DashboardPageLayout } from '@carefully-built/saas-kit/app-shell';
import { getGT } from 'gt-next/server';
import { LayoutDashboard } from 'lucide-react';

export default async function DashboardPage(): Promise<React.ReactElement> {
  const gt = await getGT();

  return (
    <DashboardPageLayout fillViewport={false} title={gt('Dashboard')}>
      <EmptyStateCard
        icon={<LayoutDashboard className="size-7" />}
        title={gt('Set up your dashboard')}
        subtitle={gt('Nothing here yet. Add the widgets your product needs.')}
      />
    </DashboardPageLayout>
  );
}
