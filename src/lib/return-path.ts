const DEFAULT_PATH = '/dashboard';

/**
 * The path to open after signing in. Browsers read `/\host` and `/<tab>/host` as
 * another site, so the value is resolved as a URL and must stay on this origin.
 */
export function getReturnPath(raw: string | null | undefined, origin: string): string {
  if (!raw || !URL.canParse(raw, origin)) {
    return DEFAULT_PATH;
  }

  const url = new URL(raw, origin);
  const isPage =
    url.origin === origin && !url.pathname.startsWith('//') && !url.pathname.startsWith('/api/');

  return isPage ? `${url.pathname}${url.search}${url.hash}` : DEFAULT_PATH;
}
