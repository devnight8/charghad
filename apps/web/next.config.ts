import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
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
