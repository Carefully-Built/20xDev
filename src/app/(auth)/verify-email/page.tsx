import { redirect } from 'next/navigation';

import { EmailVerified } from './_components/email-verified';
import { VerifyEmailForm } from './_components/verify-email-form';

import type { Metadata } from 'next';

import { getPendingEmailVerification, getResendDelay } from '@/lib/pending-email-verification';
import { getSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Verify your email',
};

export default async function VerifyEmailPage(): Promise<React.ReactElement> {
  const pending = await getPendingEmailVerification();

  if (!pending) {
    // Next renders this page again once the code is accepted. A redirect here
    // would race the form, which is already loading the next page.
    if (await getSession()) {
      return <EmailVerified />;
    }
    redirect('/login/email');
  }

  return (
    <VerifyEmailForm email={pending.email} initialRetryAfter={getResendDelay(pending.sentAt)} />
  );
}
