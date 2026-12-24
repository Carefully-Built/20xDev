'use client';

import { AuthLayout } from '@carefully-built/saas-kit/auth-pages';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useActionState } from 'react';

import { authPagesConfig } from '../../auth-page-config';
import { verifyEmailCode } from '../actions';

import { ResendCodeButton } from './resend-code-button';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface VerifyEmailFormProps {
  readonly email: string;
  readonly initialRetryAfter: number;
}

async function submitCode(
  _previous: string | undefined,
  formData: FormData,
): Promise<string | undefined> {
  try {
    const { error, nextPath } = await verifyEmailCode(formData);
    if (nextPath) {
      // A full load, so every provider starts from the new session.
      globalThis.location.assign(nextPath);
    }
    return error;
  } catch {
    return 'Something went wrong. Try again in a moment.';
  }
}

export function VerifyEmailForm({
  email,
  initialRetryAfter,
}: VerifyEmailFormProps): React.ReactElement {
  const [error, formAction, isPending] = useActionState(submitCode, undefined);

  return (
    <AuthLayout
      logo={authPagesConfig.logo}
      visual={authPagesConfig.visual}
      title="Verify your email"
      subtitle={`Enter the 6-digit code we sent to ${email || 'your email address'}.`}
    >
      <form action={formAction} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="code">Verification code</Label>
          <Input
            id="code"
            name="code"
            required
            autoFocus
            autoComplete="one-time-code"
            inputMode="numeric"
            maxLength={10}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'code-error' : undefined}
            className="h-11 text-center tracking-widest"
          />
          {error ? (
            <p id="code-error" role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
        </div>
        <Button type="submit" className="h-11 w-full" disabled={isPending}>
          {isPending ? <Loader2 aria-hidden className="animate-spin" /> : null}
          Verify email
        </Button>
      </form>
      <ResendCodeButton initialRetryAfter={initialRetryAfter} />
      <Button asChild variant="link" className="h-11 w-full">
        <Link href="/login/email">Back to sign in</Link>
      </Button>
    </AuthLayout>
  );
}
