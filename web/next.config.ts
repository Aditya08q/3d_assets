import type { NextConfig } from 'next';

// Headers that do not depend on the per-request nonce (CSP lives in proxy.ts).
const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  // Loaded from node_modules at run time. PGlite is a development dependency: a
  // live server installed without those cannot start the test database at all.
  serverExternalPackages: ['pg', '@electric-sql/pglite'],
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Shipped photos and models change only with a deploy: browsers and a CDN may
      // keep them for a day, and refresh them in the background for a week more.
      { source: '/shop-assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
    ];
  },
};

export default nextConfig;
