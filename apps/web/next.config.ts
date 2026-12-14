import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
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
    return process.env.NEXT_PUBLIC_PREVIEW === 'true'
      ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
      : [];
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
