'use client';

import { AuthLoginPage } from '@carefully-built/saas-kit/auth-pages/pages';

import { useReturnPath, type SignInPageProps } from '../_lib/use-return-path';
import { getGoogleAuthUrl } from '../actions';

import { withReturnPath } from '@/lib/return-path';

export default function LoginPage({ searchParams }: SignInPageProps): React.ReactElement {
  const returnPath = useReturnPath(searchParams);
  const providers = [
    {
      name: 'Google',
      icon: '/images/icons/google.svg',
      action: async (invitationToken?: string): Promise<string> =>
        getGoogleAuthUrl(invitationToken, returnPath),
    },
  ];

  return (
    <AuthLoginPage
      title="Sign in"
      providers={providers}
      emailHref={withReturnPath('/login/email', returnPath)}
      emailLabel="Continue with email"
    />
  );
}
