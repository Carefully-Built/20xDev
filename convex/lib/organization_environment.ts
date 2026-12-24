// Per-app environment isolation guard. The Convex deployment's env vars carry
// the identity of the app it belongs to. Every mutation that touches the
// organizations table calls this BEFORE writing — if a webhook is ever
// delivered to the wrong deployment, the mutation throws instead of silently
// corrupting another app's data.
//
// WORKOS_CLIENT_ID is required (the template already requires it for auth) and
// is the primary isolation key. The app slug is OPTIONAL extra labelling: set
// APP_SLUG or NEXT_PUBLIC_PROJECT_SLUG to have it recorded and enforced too,
// otherwise the slug checks are simply skipped.
export function assertOurEnvironment(): { clientId: string; appSlug: string | undefined } {
  const clientId = process.env.WORKOS_CLIENT_ID;
  const appSlug = process.env.NEXT_PUBLIC_PROJECT_SLUG ?? process.env.APP_SLUG;
  if (!clientId) {
    throw new Error(
      'env-isolation invariant: WORKOS_CLIENT_ID env var missing in this Convex deployment',
    );
  }
  return { clientId, appSlug };
}

// Throws when an existing row is tagged as belonging to a different app.
// Checks are presence-guarded on both sides, so rows written before this guard
// landed (and deployments with no app slug configured) are never blocked.
export function assertRowBelongsToUs(
  row: { workosClientId?: string; appSlug?: string },
  env: { clientId: string; appSlug: string | undefined },
  action: string,
  workosId: string,
): void {
  if (row.workosClientId && row.workosClientId !== env.clientId) {
    throw new Error(
      `env-isolation invariant: refusing to ${action} org ${workosId} — workosClientId mismatch`,
    );
  }
  if (env.appSlug && row.appSlug && row.appSlug !== env.appSlug) {
    throw new Error(
      `env-isolation invariant: refusing to ${action} org ${workosId} — appSlug mismatch (existing=${row.appSlug}, current=${env.appSlug})`,
    );
  }
}
