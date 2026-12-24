'use client';

import { AuthLayout } from '@carefully-built/saas-kit/auth-pages';

import { authPagesConfig } from '../../auth-page-config';

import { Button } from '@/components/ui/button';

export function EmailVerified(): React.ReactElement {
  return (
    <AuthLayout
      logo={authPagesConfig.logo}
      visual={authPagesConfig.visual}
      title="Email verified"
      subtitle="Taking you to your workspace."
    >
      <Button asChild className="h-11 w-full">
        <a href="/dashboard">Continue</a>
      </Button>
    </AuthLayout>
  );
}
