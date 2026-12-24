'use client';

import dynamic from 'next/dynamic';

import { resetPassword } from '../actions';

// The kit reads the reset token from the URL while it renders, which the server
// cannot do. Rendering in the browser only avoids a hydration mismatch.
const AuthUpdatePasswordPage = dynamic(
  async () => (await import('@carefully-built/saas-kit/auth-pages/pages')).AuthUpdatePasswordPage,
  { ssr: false },
);

export default function UpdatePasswordPage(): React.ReactElement {
  return (
    <AuthUpdatePasswordPage
      resetPassword={resetPassword}
      subtitle="Enter your new password."
      title="Set a new password"
    />
  );
}
