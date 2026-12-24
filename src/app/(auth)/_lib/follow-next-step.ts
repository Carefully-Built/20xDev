import type { AuthResult } from './auth-result';

import { RETURN_PARAM } from '@/lib/return-path';

type AuthAction = (formData: FormData) => Promise<AuthResult>;

/**
 * The kit's forms know success and error only. This adds the page to return to
 * and, when the answer names a page, opens it. The form stays in its loading
 * state meanwhile.
 */
export function followNextStep(action: AuthAction, returnPath: string): AuthAction {
  return async (formData) => {
    formData.set(RETURN_PARAM, returnPath);
    const result = await action(formData);

    if (!result.nextPath) {
      return result;
    }

    globalThis.location.assign(result.nextPath);
    return new Promise<never>(() => undefined);
  };
}
