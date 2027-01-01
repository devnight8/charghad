import type { NextConfig } from 'next';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const configDir = path.dirname(fileURLToPath(import.meta.url));
const isStandalone = process.env.STANDALONE_BUILD === '1';
const publicApiOrigin = (() => {
  try {
    const raw = (process.env.NEXT_PUBLIC_API_URL || '').trim();
    return /^https?:\/\//i.test(raw) ? new URL(raw).origin : '';
  } catch {
    return '';
  }
})();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(isStandalone
    ? {
        output: 'standalone',
        outputFileTracingRoot: path.join(configDir, '../../'),
      }
    : {}),
  async redirects() {
    return [
      // Single-hop HTTPS 301 redirect from www to apex domain (replaces Liara's 2-hop http redirect)
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.charghadhejab.com' }],
        destination: 'https://charghadhejab.com/:path*',
        statusCode: 301,
      },
      { source: '/abaya-manto', destination: '/abaya-manteau', permanent: true },
      { source: '/wedding-chador', destination: '/wedding', permanent: true },
      { source: '/hijab-style', destination: '/women-style', permanent: true },
      { source: '/mag/chador-size-guide', destination: '/mag/black-chador-models-size-guide', permanent: true },
      { source: '/mag/wedding-hijab-trends-1405', destination: '/mag/best-black-chador-fabric', permanent: true },
      // Legacy WooCommerce / WordPress redirects (preserve Google SEO equity)
      // Note: /product-category/* and /category/* are handled in proxy.ts (301 to live English slugs or 410 Gone)
      { source: '/cart-2', destination: '/cart', permanent: true },
      { source: '/checkout-2', destination: '/checkout', permanent: true },
      { source: '/my-account-2', destination: '/my-account', permanent: true },
      { source: '/blog/:slug', destination: '/mag/:slug', permanent: true },
      // Retired /v2 preview route — permanent 301 to homepage
      { source: '/v2', destination: '/', statusCode: 301 },
      { source: '/v2/:path*', destination: '/', statusCode: 301 },
    ];
  },
  async rewrites() {
    const apiOrigin = process.env.PREVIEW_API_ORIGIN;
    if (!apiOrigin && process.env.NODE_ENV === 'development') {
      const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
      if (/^https?:\/\//.test(api)) {
        return [{ source: '/api/v1/:path*', destination: `${api.replace(/\/$/, '')}/:path*` }];
      }
    }
    return apiOrigin ? [{ source: '/api/v1/:path*', destination: `${apiOrigin}/api/v1/:path*` }] : [];
  },
  async headers() {
    const securityHeaders = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
      {
        key: 'Content-Security-Policy',
        value:
          `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://trustseal.enamad.ir https://www.googletagmanager.com https://www.google-analytics.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https: http:; font-src 'self' data: https:; media-src 'self' blob: https:; connect-src 'self' ${publicApiOrigin ? `${publicApiOrigin} ` : ''}https://api-v2.charghadhejab.com https://charghadhejab.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com; frame-src 'self' https://trustseal.enamad.ir; form-action 'self' ${publicApiOrigin ? `${publicApiOrigin} ` : ''}https://api-v2.charghadhejab.com https://sepehr.shaparak.ir https://mabna.shaparak.ir; frame-ancestors 'self'; base-uri 'self'; object-src 'none';`,
      },
      ...(process.env.NEXT_PUBLIC_PREVIEW === 'true'
        ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]
        : []),
    ];
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/fonts/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/robots.txt',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400' }],
      },
      {
        source: '/sitemap.xml',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600' }],
      },
    ];
  },
  transpilePackages: ['@charghad/shared'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'charghadhejab.com',
      },
    ],
  },
};

export default nextConfig;
