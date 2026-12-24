'use client';

import { AuthEmailLoginPage } from '@carefully-built/saas-kit/auth-pages/pages';

import { followNextStep } from '../../_lib/follow-next-step';
import { signIn } from '../../actions';

const submit = followNextStep(signIn);

export default function LoginEmailPage(): React.ReactElement {
  return (
    <AuthEmailLoginPage
      signIn={submit}
      title="Sign in with email"
      signupPromptText="Don't have an account?"
      signupLinkText="Sign up"
    />
  );
}
