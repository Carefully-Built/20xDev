import type { AuthResult } from './auth-result';

type AuthAction = (formData: FormData) => Promise<AuthResult>;

/**
 * The kit's forms know success and error only. When WorkOS asks for one more
 * step, go to its page and leave the form in its loading state meanwhile.
 */
export function followNextStep(action: AuthAction): AuthAction {
  return async (formData) => {
    const result = await action(formData);

    if (!result.nextPath) {
      return result;
    }

    globalThis.location.assign(result.nextPath);
    return new Promise<never>(() => undefined);
  };
}
