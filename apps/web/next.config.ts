import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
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
      ...(process.env.NEXT_PUBLIC_PREVIEW === 'true'
        ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]
        : []),
    ];
    return [{ source: '/:path*', headers: securityHeaders }];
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
