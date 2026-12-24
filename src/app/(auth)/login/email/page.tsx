'use client';

import { AuthEmailLoginPage } from '@carefully-built/saas-kit/auth-pages/pages';

import { followNextStep } from '../../_lib/follow-next-step';
import { useReturnPath, type SignInPageProps } from '../../_lib/use-return-path';
import { signIn } from '../../actions';

import { withReturnPath } from '@/lib/return-path';

export default function LoginEmailPage({ searchParams }: SignInPageProps): React.ReactElement {
  const returnPath = useReturnPath(searchParams);

  return (
    <AuthEmailLoginPage
      signIn={followNextStep(signIn, returnPath)}
      signupHref={withReturnPath('/signup/email', returnPath)}
      title="Sign in with email"
      signupPromptText="Don't have an account?"
      signupLinkText="Sign up"
    />
  );
}
