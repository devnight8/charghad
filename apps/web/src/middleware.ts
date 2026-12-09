import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip static assets, API, Next internals, and admin panel
  if (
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

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 500);
    const res = await fetch(
      `${API_BASE}/site-config/redirect?path=${encodeURIComponent(pathname)}`,
      { signal: controller.signal, cache: 'no-store' },
    );
    clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as {
        match?: boolean;
        toPath?: string;
        statusCode?: number;
      };
      if (data.match && data.toPath && data.toPath !== pathname) {
        const target = new URL(data.toPath, request.url);
        return NextResponse.redirect(target, data.statusCode === 302 ? 302 : 301);
      }
    }
  } catch {
    // Never block storefront rendering if redirect check times out
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
