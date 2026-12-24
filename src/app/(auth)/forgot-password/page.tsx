'use client';

import { AuthForgotPasswordPage } from '@carefully-built/saas-kit/auth-pages/pages';

import { sendPasswordResetEmail } from '../actions';

export default function ForgotPasswordPage(): React.ReactElement {
  return (
    <AuthForgotPasswordPage
      sendPasswordResetEmail={sendPasswordResetEmail}
      subtitle="Enter your email address and we will send you a link to reset your password."
      title="Forgot your password?"
    />
  );
}
