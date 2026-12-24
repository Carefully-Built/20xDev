import { siteConfig } from '@/config/site';

const LIGHT_ONLY_PATHS = ['/about', '/blog', '/contact', '/pricing'];

/**
 * The marketing site is designed for light mode only. Forcing the theme there
 * leaves the visitor's stored preference untouched, so the app still follows it.
 * A project that turns the marketing site off gets both themes on every page.
 */
export function isLightOnlyPath(
  pathname: string,
  marketingSite: boolean = siteConfig.features.marketingSite,
): boolean {
  return (
    marketingSite &&
    (pathname === '/' ||
      LIGHT_ONLY_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`)))
  );
}
