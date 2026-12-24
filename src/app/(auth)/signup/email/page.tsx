'use client';

import { AuthSignupPage } from '@carefully-built/saas-kit/auth-pages/pages';

import { followNextStep } from '../../_lib/follow-next-step';
import { signUp } from '../../actions';

const submit = followNextStep(signUp);

export default function SignUpWithEmailPage(): React.ReactElement {
  return (
    <AuthSignupPage
      signUp={submit}
      title="Sign up with email"
      loginPromptText="Already have an account?"
      loginLinkText="Sign in"
    />
  );
}
