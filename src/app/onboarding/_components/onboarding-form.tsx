'use client';

import { Loader2 } from 'lucide-react';
import { useActionState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface OnboardingFormProps {
  readonly returnPath: string;
}

const FAILED = 'The organization could not be created. Try again in a moment.';

export function OnboardingForm({ returnPath }: OnboardingFormProps): React.ReactElement {
  const [error, formAction, isPending] = useActionState(
    async (_previous: string | undefined, formData: FormData): Promise<string | undefined> => {
      const name = formData.get('name');

      try {
        const response = await fetch('/api/organizations', {
          body: JSON.stringify({ name: typeof name === 'string' ? name.trim() : '' }),
          headers: { 'Content-Type': 'application/json' },
          method: 'POST',
        });
        if (!response.ok) {
          return FAILED;
        }
      } catch {
        return FAILED;
      }

      // A full load, so every provider starts from the new session.
      globalThis.location.assign(returnPath);
      return new Promise<never>(() => undefined);
    },
    undefined,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="organization-name">Organization name</Label>
        <Input
          id="organization-name"
          name="name"
          required
          autoFocus
          maxLength={80}
          pattern=".*\S.*"
          autoComplete="organization"
          placeholder="Acme, Inc."
          aria-describedby={error ? 'organization-error' : undefined}
          aria-invalid={Boolean(error)}
          data-testid="onboarding-org-name"
        />
        {error ? (
          <p id="organization-error" role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
      </div>
      <Button
        type="submit"
        className="h-11 w-full"
        disabled={isPending}
        data-testid="onboarding-submit"
      >
        {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
        Create organization
      </Button>
    </form>
  );
}
