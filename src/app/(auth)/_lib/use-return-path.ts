import { use } from 'react';

import { getReturnPath, RETURN_PARAM } from '@/lib/return-path';

export interface SignInPageProps {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** The page asked for before signing in, or the dashboard. */
export function useReturnPath(searchParams: SignInPageProps['searchParams']): string {
  const from = use(searchParams)[RETURN_PARAM];
  return getReturnPath(typeof from === 'string' ? from : null);
}
