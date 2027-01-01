import { NextResponse } from 'next/server';
import type { NextFetchEvent, NextRequest } from 'next/server';
import { readStorefront } from './lib/storefront-read';
import {
  DEFAULT_MAINTENANCE_SETTINGS,
  renderMaintenanceHtml,
  resolveMaintenanceSettings,
  signPreviewToken,
  verifyPreviewToken,
  type MaintenanceContactLink,
  type MaintenanceSettings,
} from './lib/maintenance';

const EPHEMERAL_PREVIEW_SECRET = Array.from(crypto.getRandomValues(new Uint8Array(16)))
  .map((b) => b.toString(16).padStart(2, '0'))
  .join('');

function getPreviewSigningSecret(revision = ''): string {
  return (
    process.env.MAINTENANCE_PREVIEW_SECRET ||
    process.env.PREVIEW_SIGNING_SECRET ||
    process.env.JWT_SECRET ||
    EPHEMERAL_PREVIEW_SECRET
  ) + ':' + revision;
}

const API_BASE = (
  process.env.SERVER_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'https://api-v2.charghadhejab.com/api/v1'
).replace(/\/+$/, '');

const PUBLIC_API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  'https://api-v2.charghadhejab.com/api/v1'
).replace(/\/+$/, '');

const ADMIN_BYPASS_COOKIE = 'charghad_admin_bypass';
const PREVIEW_COOKIE = 'charghad_maint_preview';

// Redirects cache
let redirectMap = new Map<string, { toPath: string; statusCode: number }>();
let redirectsRefreshedAt = 0;
let redirectsRetryAfter = 0;
let redirectsRefreshing: Promise<void> | undefined;
const REDIRECT_TTL = 60_000;
const REDIRECT_MAX_STALE = 300_000;

// Maintenance cache (short TTL so toggling ON/OFF applies quickly)
let maintState: {
  settings: MaintenanceSettings;
  brandName: string;
  phone: string;
  socials: MaintenanceContactLink[];
} = {
  settings: DEFAULT_MAINTENANCE_SETTINGS,
  brandName: 'حجاب‌سرای چارقد',
  phone: '',
  socials: [],
};
let maintRefreshedAt = 0;
let maintRefreshing: Promise<void> | undefined;
const MAINT_TTL = 15_000;

// Bounded per-token admin verification cache (only consulted when maintenance mode is ON)
const verifiedAdminCache = new Map<string, { ok: boolean; exp: number }>();
const VERIFIED_ADMIN_CACHE_MAX = 200;

function setVerifiedAdminCache(token: string, entry: { ok: boolean; exp: number }) {
  const now = Date.now();
  if (verifiedAdminCache.size >= VERIFIED_ADMIN_CACHE_MAX) {
    for (const [k, v] of verifiedAdminCache) {
      if (v.exp <= now) verifiedAdminCache.delete(k);
    }
    while (verifiedAdminCache.size >= VERIFIED_ADMIN_CACHE_MAX) {
      const oldestKey = verifiedAdminCache.keys().next().value;
      if (oldestKey === undefined) break;
      verifiedAdminCache.delete(oldestKey);
    }
  }
  verifiedAdminCache.set(token, entry);
}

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
    redirectsRetryAfter = Date.now() + 5000;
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
  redirectsRefreshedAt = Date.now();
}

async function getRedirectMap(event: NextFetchEvent) {
  const now = Date.now();
  const age = now - redirectsRefreshedAt;
  if (age < REDIRECT_TTL) return redirectMap;
  if (now >= redirectsRetryAfter) {
    redirectsRefreshing ??= refreshRedirects().finally(() => { redirectsRefreshing = undefined; });
    if (age < REDIRECT_MAX_STALE) event.waitUntil(redirectsRefreshing);
    else await redirectsRefreshing;
  }
  return Date.now() - redirectsRefreshedAt < REDIRECT_MAX_STALE ? redirectMap : undefined;
}

async function refreshMaintenance() {
  const result = await readStorefront<{ settings?: Record<string, Record<string, unknown>> }>(
    'settings', '/site-config', { budgetMs: 1800 },
  );
  if (!result.ok || !result.data?.settings) {
    maintRefreshedAt = Date.now() - MAINT_TTL + 5000;
    return;
  }
  const st = result.data.settings;
  const general = st.general || {};
  const footer = st.footer || {};
  const socials: MaintenanceContactLink[] = Array.isArray(footer.socialLinks)
    ? footer.socialLinks
        .filter((item): item is { name?: string; url?: string; isActive?: boolean } =>
          Boolean(item && typeof item === 'object' && (item as { isActive?: boolean }).isActive !== false && (item as { url?: string }).url),
        )
        .map((item) => ({ label: item.name || 'شبکه اجتماعی', href: String(item.url || '') }))
    : [];

  maintState = {
    settings: resolveMaintenanceSettings(st.storefrontUx?.maintenance),
    brandName: typeof general.brandName === 'string' && general.brandName.trim() ? general.brandName : 'حجاب‌سرای چارقد',
    phone: typeof general.phonePrimary === 'string' ? general.phonePrimary : '',
    socials,
  };
  maintRefreshedAt = Date.now();
}

async function getMaintenanceState(event: NextFetchEvent) {
  const now = Date.now();
  if (now - maintRefreshedAt < MAINT_TTL) return maintState;
  maintRefreshing ??= refreshMaintenance().finally(() => { maintRefreshing = undefined; });
  if (maintRefreshedAt > 0 && now - maintRefreshedAt < 120_000) {
    event.waitUntil(maintRefreshing);
  } else {
    await maintRefreshing;
  }
  return maintState;
}

async function isVerifiedAdminCookie(token: string): Promise<boolean> {
  if (!token || token.length < 16 || token.length > 4096) return false;
  const now = Date.now();
  const cached = verifiedAdminCache.get(token);
  if (cached && cached.exp > now) return cached.ok;
  try {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) {
      setVerifiedAdminCache(token, { ok: false, exp: now + 15_000 });
      return false;
    }
    const data = (await res.json().catch(() => null)) as { role?: string; user?: { role?: string } } | null;
    const role = data?.role || data?.user?.role;
    const ok = role === 'ADMIN' || role === 'STAFF';
    setVerifiedAdminCache(token, { ok, exp: now + 60_000 });
    return ok;
  } catch {
    return false;
  }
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

function handleLegacyWooCommerce(pathname: string, searchParams: URLSearchParams, requestUrl: string): NextResponse | null {
  let decodedPath = pathname;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    decodedPath = pathname;
  }

  // Normalize trailing slash (except root)
  const cleanPath = decodedPath.length > 1 ? decodedPath.replace(/\/+$/, '') : decodedPath;

  // Check if URL is legacy WooCommerce category or WordPress blog category
  const isProductCategory = cleanPath === '/product-category' || cleanPath.startsWith('/product-category/');
  const isWpCategory = cleanPath === '/category' || cleanPath.startsWith('/category/');

  // Single retired Persian product slug spotted in GSC 404 report
  if (cleanPath === '/product/مانتو') {
    return NextResponse.redirect(new URL('/abaya-manteau', requestUrl), 301);
  }

  if (isWpCategory) {
    return goneResponse();
  }

  if (!isProductCategory) {
    return null;
  }

  // Any WooCommerce faceted filter/sort/layout parameter combination -> 410 Gone
  // (Prevents Googlebot from re-crawling 1,800+ spammy filter URLs reported as 404/5xx/Duplicate)
  for (const key of searchParams.keys()) {
    if (
      key === 'min_price' ||
      key === 'max_price' ||
      key === 'orderby' ||
      key === 'per_page' ||
      key === 'per_row' ||
      key === 'shop_view' ||
      key === 'stock_status' ||
      key === 'add-to-cart' ||
      key.startsWith('filter_') ||
      key.startsWith('query_type_')
    ) {
      return goneResponse();
    }
  }

  // Map clean legacy /product-category/... slugs to live populated English categories (301)
  const segments = cleanPath
    .slice('/product-category'.length)
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 0) {
    return NextResponse.redirect(new URL('/shop', requestUrl), 301);
  }

  const LEGACY_CAT_MAP: Record<string, string> = {
    'چادر-مشکی': '/black-chador',
    'چادر-مشکی-مجلسی': '/black-chador',
    'چادر-مشکی-چادر-مشکی': '/black-chador',
    'چادر-مشکی-سنتی-و-مدلدار': '/black-chador',
    'چادر-مشکی-مدل-دار': '/black-chador',
    'چادر-مشکی-کودک-و-نوجوان': '/black-chador',
    'چادر': '/chador',
    'چادر-رنگی-سنتی-و-مدلدار': '/chador',
    'مانتو-عبایی': '/abaya-manteau',
    'مانتو': '/abaya-manteau',
    'کت-تک': '/blazer',
    'کت-و-شلوار': '/women-style',
    'کت': '/women-style',
    'chador': '/chador',
    'black-chador': '/black-chador',
    'abaya-manteau': '/abaya-manteau',
    'women-style': '/women-style',
    'blazer': '/blazer',
  };

  const leaf = segments[segments.length - 1];
  const dest = LEGACY_CAT_MAP[leaf];
  if (dest) {
    return NextResponse.redirect(new URL(dest, requestUrl), 301);
  }

  // Retired or non-existent legacy categories -> 410 Gone (stops crawl-budget waste)
  return goneResponse();
}

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname, searchParams } = request.nextUrl;

  // Always skip static assets, API, admin panel, and critical verification files
  // (Do NOT skip maintenance/redirect enforcement on forgeable prefetch headers!)
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/fonts') ||
    pathname.startsWith('/videos') ||
    pathname.startsWith('/admin') ||
    pathname === '/favicon.ico' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/sitemap.xml' ||
    pathname === '/robots.txt' ||
    pathname === '/llms.txt'
  ) {
    return NextResponse.next();
  }

  // 1. Maintenance / Coming Soon Mode check
  const maint = await getMaintenanceState(event);
  if (maint.settings.enabled) {
    const isAuthPage = pathname === '/my-account' || pathname.startsWith('/my-account/');
    const isOrderCallback =
      pathname === '/checkout/result' ||
      pathname.startsWith('/checkout/result/') ||
      (pathname === '/checkout' && searchParams.has('payment')) ||
      (maint.settings.allowTrackOrder &&
        (pathname === '/track-order' || pathname.startsWith('/track-order/')));

    if (!isAuthPage && !isOrderCallback) {
      // Verify ?preview=<secret> against server endpoint (never compare hashes client-side or store raw secrets)
      const previewParam = (searchParams.get('preview') || '').trim();
      if (previewParam && previewParam.length <= 256) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        try {
          const verifyRes = await fetch(`${API_BASE}/maintenance/verify-preview`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ key: previewParam }),
            signal: controller.signal,
            cache: 'no-store',
          });
          if (verifyRes.ok) {
            const verifyData = (await verifyRes.json().catch(() => null)) as { valid?: boolean; revision?: string } | null;
            if (verifyData?.valid === true) {
              const signedCookie = await signPreviewToken(
              getPreviewSigningSecret(verifyData.revision || maint.settings.previewRevision),
                Date.now() + 7 * 24 * 60 * 60 * 1000,
              );
              const cleanUrl = request.nextUrl.clone();
              cleanUrl.searchParams.delete('preview');
              const isHttps =
                request.nextUrl.protocol === 'https:' ||
                request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() === 'https';
              const res = NextResponse.redirect(cleanUrl, 302);
              res.cookies.set(PREVIEW_COOKIE, signedCookie, {
                httpOnly: true,
                sameSite: 'lax',
                secure: process.env.NODE_ENV === 'production' && isHttps,
                path: '/',
                maxAge: 60 * 60 * 24 * 7,
              });
              return res;
            }
          }
        } catch {
          // Ignore verification timeout and fall through to maintenance screen
        } finally {
          clearTimeout(timer);
        }
      }

      const previewCookie = (request.cookies.get(PREVIEW_COOKIE)?.value || '').trim();
      const hasPreviewAccess = Boolean(
        previewCookie.length > 0 &&
          previewCookie.length <= 256 &&
          (await verifyPreviewToken(getPreviewSigningSecret(maint.settings.previewRevision), previewCookie)),
      );

      if (!hasPreviewAccess) {
        const adminToken = request.cookies.get(ADMIN_BYPASS_COOKIE)?.value || '';
        const isAdmin = await isVerifiedAdminCookie(adminToken);
        if (!isAdmin) {
          const html = renderMaintenanceHtml({
            settings: maint.settings,
            brandName: maint.brandName,
            phone: maint.phone,
            socials: maint.socials,
            apiBase: PUBLIC_API_BASE,
          });
          const isComingSoon = maint.settings.mode === 'coming_soon';
          return new NextResponse(html, {
            status: isComingSoon ? 200 : 503,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'X-Robots-Tag': 'noindex, nofollow',
              'Cache-Control': 'no-store, no-cache, must-revalidate',
              ...(isComingSoon ? {} : { 'Retry-After': String(maint.settings.retryAfterSeconds || 3600) }),
            },
          });
        }
      }
    }
  }

  // 1.5 Legacy WooCommerce / WordPress 410 & 301 cleanup (0ms, zero API calls)
  const legacyRes = handleLegacyWooCommerce(pathname, searchParams, request.url);
  if (legacyRes) return legacyRes;

  // 2. Dynamic SEO redirects (301/302/307/308/410)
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
