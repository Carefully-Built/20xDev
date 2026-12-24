'use client';

import { AuthSignupPage } from '@carefully-built/saas-kit/auth-pages/pages';

import { followNextStep } from '../_lib/follow-next-step';
import { useReturnPath, type SignInPageProps } from '../_lib/use-return-path';
import { signUp } from '../actions';

import { withReturnPath } from '@/lib/return-path';

export default function SignUpPage({ searchParams }: SignInPageProps): React.ReactElement {
  const returnPath = useReturnPath(searchParams);

  return (
    <AuthSignupPage
      signUp={followNextStep(signUp, returnPath)}
      loginHref={withReturnPath('/login/email', returnPath)}
      title="Create your account"
      loginPromptText="Already have an account?"
      loginLinkText="Sign in"
    />
  );
}
