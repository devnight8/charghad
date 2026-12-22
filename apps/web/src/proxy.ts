import { NextResponse } from 'next/server';
import type { NextFetchEvent, NextRequest } from 'next/server';
import { readStorefront } from './lib/storefront-read';

let redirectMap = new Map<string, { toPath: string; statusCode: number }>();
let refreshedAt = 0;
let retryAfter = 0;
let refreshing: Promise<void> | undefined;
const CACHE_TTL = 60_000;
const MAX_STALE = 300_000;

async function refreshRedirects() {
  const result = await readStorefront<Array<{ fromPath: string; toPath: string; statusCode: number }>>(
    'redirects', '/site-config/redirects', { budgetMs: 1800 },
  );
  if (!result.ok || !Array.isArray(result.data)) {
    retryAfter = Date.now() + 5000;
    return;
  }
  const next = new Map<string, { toPath: string; statusCode: number }>();
  for (const row of result.data) {
    if (row?.fromPath && row.toPath) next.set(row.fromPath, { toPath: row.toPath, statusCode: row.statusCode });
  }
  redirectMap = next;
  refreshedAt = Date.now();
}

async function getRedirectMap(event: NextFetchEvent) {
  const now = Date.now();
  const age = now - refreshedAt;
  if (age < CACHE_TTL) return redirectMap;
  if (now >= retryAfter) {
    // Concurrent cold requests share a single read, even for an empty list.
    refreshing ??= refreshRedirects().finally(() => { refreshing = undefined; });
    if (age < MAX_STALE) event.waitUntil(refreshing);
    else await refreshing;
  }
  return Date.now() - refreshedAt < MAX_STALE ? redirectMap : undefined;
}

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;

  // Skip RSC prefetches, static assets, API, and admin panel
  if (
    request.headers.get('next-router-prefetch') ||
    request.headers.get('purpose') === 'prefetch' ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/fonts') ||
    pathname.startsWith('/videos') ||
    pathname.startsWith('/admin') ||
    pathname === '/favicon.ico' ||
    pathname === '/sitemap.xml' ||
    pathname === '/robots.txt'
  ) {
    return NextResponse.next();
  }

  const map = await getRedirectMap(event);
  const match = map?.get(pathname);
  if (match && match.toPath && match.toPath !== pathname) {
    if (!match.toPath.startsWith('/') || match.toPath.startsWith('//')) return NextResponse.next();
    const target = new URL(match.toPath, request.url);
    if (target.origin !== new URL(request.url).origin) return NextResponse.next();
    return NextResponse.redirect(target, match.statusCode === 302 ? 302 : 301);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
