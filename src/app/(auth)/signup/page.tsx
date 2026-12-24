'use client';

import { AuthSignupPage } from '@carefully-built/saas-kit/auth-pages/pages';

import { signUp } from '../actions';

export default function SignUpPage(): React.ReactElement {
  return (
    <AuthSignupPage
      signUp={signUp}
      title="Create your account"
      loginPromptText="Already have an account?"
      loginLinkText="Sign in"
    />
  );
}
