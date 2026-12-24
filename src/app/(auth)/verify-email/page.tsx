import { redirect } from 'next/navigation';

import { VerifyEmailForm } from './_components/verify-email-form';

import type { Metadata } from 'next';

import { getPendingEmailVerification, getResendDelay } from '@/lib/pending-email-verification';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Verify your email',
};

export default async function VerifyEmailPage(): Promise<React.ReactElement> {
  const pending = await getPendingEmailVerification();

  if (!pending) {
    redirect('/login/email');
  }

  return (
    <VerifyEmailForm email={pending.email} initialRetryAfter={getResendDelay(pending.sentAt)} />
  );
}
