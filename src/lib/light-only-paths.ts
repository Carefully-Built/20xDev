import { siteConfig } from '@/config/site';

/** The contact page is drawn on light artwork, whoever uses it. */
const ALWAYS_LIGHT_PATHS = ['/contact'];
const MARKETING_PATHS = ['/about', '/blog', '/pricing'];

function isUnder(pathname: string, paths: readonly string[]): boolean {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * The marketing site is designed for light mode only. Forcing the theme there
 * leaves the visitor's stored preference untouched, so the app still follows it.
 * A project that turns the marketing site off gets both themes on its home and
 * pricing pages.
 */
export function isLightOnlyPath(
  pathname: string,
  marketingSite: boolean = siteConfig.features.marketingSite,
): boolean {
  return (
    isUnder(pathname, ALWAYS_LIGHT_PATHS) ||
    (marketingSite && (pathname === '/' || isUnder(pathname, MARKETING_PATHS)))
  );
}
