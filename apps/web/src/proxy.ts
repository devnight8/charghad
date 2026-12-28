import { NextResponse } from 'next/server';
import type { NextFetchEvent, NextRequest } from 'next/server';
import { readStorefront } from './lib/storefront-read';

let redirectMap = new Map<string, { toPath: string; statusCode: number }>();
let refreshedAt = 0;
let retryAfter = 0;
let refreshing: Promise<void> | undefined;
const CACHE_TTL = 60_000;
const MAX_STALE = 300_000;

function normalizeKeys(raw: string): string[] {
  const keys = new Set<string>();
  const trimmed = raw.trim();
  if (!trimmed) return [];
  keys.add(trimmed);
  keys.add(trimmed.toLowerCase());
  try {
    const decoded = decodeURIComponent(trimmed);
    keys.add(decoded);
    keys.add(decoded.toLowerCase());
  } catch {
    // ignore malformed percent encoding
  }
  return Array.from(keys);
}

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
    if (!row?.fromPath) continue;
    const code = Number(row.statusCode) || 301;
    if (code !== 410 && !row.toPath) continue;
    const entry = { toPath: row.toPath || '', statusCode: code };
    for (const k of normalizeKeys(row.fromPath)) {
      next.set(k, entry);
    }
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

function goneResponse() {
  const html = `<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="robots" content="noindex"/><title>صفحه حذف شده (۴۱۰) | حجاب‌سرای چارقد</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#fafaf9;font-family:Tahoma,sans-serif;color:#1c1917;padding:24px;text-align:center}.card{max-width:460px;background:#fff;border:1px solid #e7e5e4;border-radius:24px;padding:32px;box-shadow:0 8px 30px rgba(0,0,0,.04)}h1{font-size:20px;margin:12px 0 8px}p{font-size:13px;line-height:1.8;color:#57534e;margin:0 0 20px}.code{display:inline-block;background:#ffe4e6;color:#be123c;font-weight:700;font-size:12px;padding:4px 12px;border-radius:999px}a{display:inline-block;background:#e4097f;color:#fff;text-decoration:none;font-size:13px;font-weight:700;padding:10px 22px;border-radius:12px}</style></head><body><main class="card"><span class="code">HTTP 410 Gone</span><h1>این صفحه برای همیشه حذف شده است</h1><p>آدرس درخواستی دیگر در حجاب‌سرای چارقد وجود ندارد. می‌توانید جدیدترین محصولات ما را در فروشگاه ببینید.</p><a href="/shop">مشاهده فروشگاه</a></main></body></html>`;
  return new NextResponse(html, {
    status: 410,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex',
      'Cache-Control': 'public, max-age=3600',
    },
  });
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
  let match: { toPath: string; statusCode: number } | undefined;
  for (const k of normalizeKeys(pathname)) {
    match = map?.get(k);
    if (match) break;
  }
  if (!match) return NextResponse.next();

  if (match.statusCode === 410) {
    return goneResponse();
  }

  if (match.toPath && match.toPath !== pathname) {
    if (!match.toPath.startsWith('/') || match.toPath.startsWith('//')) return NextResponse.next();
    const target = new URL(match.toPath, request.url);
    if (target.origin !== new URL(request.url).origin) return NextResponse.next();
    const allowedCode = match.statusCode === 302 || match.statusCode === 307 || match.statusCode === 308 ? match.statusCode : 301;
    return NextResponse.redirect(target, allowedCode);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
