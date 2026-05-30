import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow an isolated build dir so a preview/diagnostic dev server can run
  // alongside the main one without fighting over `.next`. No-op unless set.
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  images: {
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/media/**',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '8000',
        pathname: '/media/**',
      },
      {
        protocol: 'http',
        hostname: '10.99.0.48',
        port: '8000',
        pathname: '/media/**',
      },
      {
        protocol: 'https',
        hostname: 'api.settleau.com',
        pathname: '/media/**',
      },
      {
        protocol: 'https',
        hostname: 'settleau-media-storage-production.s3.ap-southeast-2.amazonaws.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'settleau-media-storage-production.s3.amazonaws.com',
        pathname: '/**',
      }
    ],
  },
};

export default nextConfig;
