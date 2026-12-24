'use client';

import { useState, useTransition } from 'react';

import { resendVerificationCode } from '../actions';

import { useCountdown } from './use-countdown';

import { Button } from '@/components/ui/button';

interface ResendCodeButtonProps {
  readonly initialRetryAfter: number;
}

export function ResendCodeButton({ initialRetryAfter }: ResendCodeButtonProps): React.ReactElement {
  const [retryAfter, setRetryAfter] = useCountdown(initialRetryAfter);
  const [message, setMessage] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function handleResend(): void {
    startTransition(async () => {
      const result = await resendVerificationCode().catch(() => ({
        error: 'The email could not be sent. Try again in a moment.',
        retryAfterSeconds: 0,
      }));
      setRetryAfter(result.retryAfterSeconds);
      setMessage(result.error ?? 'We sent a new code. Check your inbox.');
    });
  }

  return (
    <div className="space-y-2 text-center">
      <Button
        type="button"
        variant="ghost"
        className="h-11 w-full"
        disabled={isPending || retryAfter > 0}
        onClick={handleResend}
      >
        {retryAfter > 0 ? `Send a new code in ${String(retryAfter)}s` : 'Send a new code'}
      </Button>
      <p aria-live="polite" className="text-muted-foreground text-sm">
        {message}
      </p>
    </div>
  );
}
