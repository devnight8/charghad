import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const API_BASE = process.env.SERVER_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

// In-memory 60s redirect cache so navigation has ZERO per-request network latency
let redirectMap = new Map<string, { toPath: string; statusCode: number }>();
let lastFetchedAt = 0;
const CACHE_TTL_MS = 60_000;

async function getRedirectMap() {
  const now = Date.now();
  if (now - lastFetchedAt < CACHE_TTL_MS && lastFetchedAt > 0) {
    return redirectMap;
  }
  lastFetchedAt = now;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 400);
    const res = await fetch(`${API_BASE}/site-config/redirects`, {
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timer);
    if (res.ok) {
      const rows = (await res.json()) as Array<{
        fromPath: string;
        toPath: string;
        statusCode: number;
      }>;
      const nextMap = new Map<string, { toPath: string; statusCode: number }>();
      for (const r of rows) {
        nextMap.set(r.fromPath, { toPath: r.toPath, statusCode: r.statusCode });
      }
      redirectMap = nextMap;
    }
  } catch {
    // Keep existing cached map if API is temporarily unreachable
  }
  return redirectMap;
}

export async function middleware(request: NextRequest) {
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

  const map = await getRedirectMap();
  const match = map.get(pathname);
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
