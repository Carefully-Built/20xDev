import { createNextMiddleware } from 'gt-next/middleware';
import { unsealData } from 'iron-session';
import { NextResponse } from 'next/server';

import type { NextRequest } from 'next/server';

/**
 * Session gate plus locale detection.
 *
 * Every path needs a session unless it is listed here, so a new route is private
 * by default. The home page is matched exactly in `isPublicPath`: as a prefix,
 * '/' would match every path and open the whole app.
 */
const PUBLIC_PREFIXES = [
  // Endpoints that check their own signature, secret or token. A session
  // redirect would break them: a webhook sender has no cookie.
  '/api/stripe/webhook',
  // Opened from the pricing page and links. They read the session themselves and
  // send a signed-out visitor to /login with the chosen plan; a 401 would lose it.
  '/api/stripe/checkout',
  '/api/stripe/portal-url',
  '/api/e2e',
  '/api/revalidate',
  '/api/auth',
  // Sign-in
  '/login',
  '/signup',
  '/forgot-password',
  '/update-password',
  '/verify-email',
  // Public pages
  '/about',
  '/blog',
  '/contact',
  '/cookie-policy',
  '/cookies',
  '/demo',
  '/pricing',
  '/privacy',
  '/terms',
];

/**
 * Locale: cookie, then Accept-Language, then the default. `localeRouting: false`
 * keeps URLs free of a locale prefix.
 */
const localeMiddleware = createNextMiddleware({ localeRouting: false });

export function isPublicPath(pathname: string): boolean {
  return (
    pathname === '/' ||
    PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  );
}

function isApiPath(pathname: string): boolean {
  return pathname === '/api' || pathname.startsWith('/api/');
}

/** Cheap gate only: pages and routes still read the full session themselves. */
async function hasSession(request: NextRequest): Promise<boolean> {
  const cookie = request.cookies.get(process.env.WORKOS_COOKIE_NAME ?? 'session');
  const password = process.env.WORKOS_COOKIE_PASSWORD;

  if (!cookie?.value || !password) {
    return false;
  }

  try {
    const session = await unsealData<{ accessToken?: string }>(cookie.value, { password });
    return Boolean(session.accessToken);
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest): Promise<Response> {
  const { pathname } = request.nextUrl;

  if (!isPublicPath(pathname) && !(await hasSession(request))) {
    return isApiPath(pathname)
      ? NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      : NextResponse.redirect(new URL('/login', request.url));
  }

  return isApiPath(pathname) ? NextResponse.next() : localeMiddleware(request);
}

export const config = {
  // Everything except Next.js internals, the asset folders of public/ and static
  // extensions. Both are listed so that a dot in a route does not skip the gate.
  // The value must stay a plain literal: Next.js reads it at build time.
  matcher: [
    '/((?!_next/|images/|logos/|brand/|\\.well-known/|.*\\.(?:avif|css|gif|ico|jpe?g|js|map|png|svg|txt|webmanifest|webp|woff2?|xml)$).*)',
  ],
};
