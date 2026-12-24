export const HOME_PATH = '/dashboard';

/** Carries the page to open after signing in, on every sign-in page and link. */
export const RETURN_PARAM = 'from';

/** API routes a browser may be sent back to. They answer with a page or a redirect. */
const NAVIGABLE_API_PATHS = new Set(['/api/stripe/checkout', '/api/stripe/portal-url']);

/** Pages of the sign-in itself. Returning to one would loop. */
const SIGN_IN_PATH =
  /^\/(?:login|signup|verify-email|forgot-password|update-password|onboarding)(?:\/|$)/;

/**
 * The path to open after signing in. Browsers read `/\host` and `/<tab>/host` as
 * another site, so the value is resolved as a URL and must stay on this origin.
 * Without `origin`, only a relative path is accepted.
 */
export function getReturnPath(
  raw: string | null | undefined,
  origin = 'http://same-origin.invalid',
): string {
  if (!raw || !URL.canParse(raw, origin)) {
    return HOME_PATH;
  }

  const { hash, origin: rawOrigin, pathname, search } = new URL(raw, origin);
  const isPage = pathname.startsWith('/api/')
    ? NAVIGABLE_API_PATHS.has(pathname)
    : !pathname.startsWith('//') && !SIGN_IN_PATH.test(pathname);

  return rawOrigin === origin && isPage ? `${pathname}${search}${hash}` : HOME_PATH;
}

/** Adds the return path to a sign-in link. The default needs no parameter. */
export function withReturnPath(href: string, returnPath: string): string {
  return returnPath === HOME_PATH
    ? href
    : `${href}${href.includes('?') ? '&' : '?'}${RETURN_PARAM}=${encodeURIComponent(returnPath)}`;
}
