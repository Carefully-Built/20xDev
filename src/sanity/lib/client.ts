import { createClient } from '@sanity/client';

import type { ClientPerspective, QueryParams, SanityClient } from '@sanity/client';

/**
 * Sanity is optional. Without NEXT_PUBLIC_SANITY_PROJECT_ID the blog renders its
 * empty state instead of reading another project's content.
 */
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? '';
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET ?? 'production';

const isSanityConfigured = projectId.length > 0;

const perspective: ClientPerspective = 'published';

export const client: SanityClient | null = isSanityConfigured
  ? createClient({ projectId, dataset, apiVersion: '2024-01-01', perspective, useCdn: true })
  : null;

interface FetchOptions {
  readonly params?: QueryParams;
  readonly tags?: string[];
}

/** Runs a query, or resolves to `fallback` when Sanity is not configured. */
export async function fetchContent<Result>(
  query: string,
  fallback: Result,
  { params = {}, tags }: FetchOptions = {},
): Promise<Result> {
  if (!client) {
    return fallback;
  }

  return client.fetch<Result>(query, params, tags ? { next: { tags } } : {});
}
