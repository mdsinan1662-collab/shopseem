// next.config.js
const withPWA = require('next-pwa')({
  dest:         'public',
  register:     true,
  skipWaiting:  true,
  disable:      process.env.NODE_ENV === 'development',
  buildExcludes: [/middleware-manifest\.json$/],
  runtimeCaching: [
    {
      // Google Fonts stylesheets
      urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
      handler:    'CacheFirst',
      options: {
        cacheName:  'google-fonts-stylesheets',
        expiration: { maxEntries: 4, maxAgeSeconds: 365 * 24 * 60 * 60 },
      },
    },
    {
      // Google Fonts webfont files
      urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
      handler:    'CacheFirst',
      options: {
        cacheName:  'google-fonts-webfonts',
        expiration: { maxEntries: 30, maxAgeSeconds: 365 * 24 * 60 * 60 },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
    {
      // Next.js optimized images
      urlPattern: /\/_next\/image\?url=.+$/i,
      handler:    'StaleWhileRevalidate',
      options: {
        cacheName:  'next-image-cache',
        expiration: { maxEntries: 200, maxAgeSeconds: 24 * 60 * 60 },
      },
    },
    {
      // Product API — network-first with cache fallback
      urlPattern: /\/api\/products/,
      handler:    'NetworkFirst',
      options: {
        cacheName:        'products-api-cache',
        networkTimeoutSeconds: 3,
        expiration: { maxEntries: 50, maxAgeSeconds: 60 },
      },
    },
    {
      // Supabase Storage assets (product images/videos)
      urlPattern: /^https:\/\/.*\.supabase\.co\/storage\/.*/i,
      handler:    'CacheFirst',
      options: {
        cacheName:  'supabase-storage',
        expiration: { maxEntries: 200, maxAgeSeconds: 7 * 24 * 60 * 60 },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
    {
      // Static pages (about, shipping, etc.)
      urlPattern: /^\/(about|shipping|size-guide|returns|privacy|terms)$/,
      handler:    'StaleWhileRevalidate',
      options: {
        cacheName:  'static-pages',
        expiration: { maxEntries: 20, maxAgeSeconds: 24 * 60 * 60 },
      },
    },
  ],
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode:  true,
  compress:         true,
  poweredByHeader:  false,

  images: {
    formats:          ['image/avif', 'image/webp'],
    minimumCacheTTL:  86400,
    deviceSizes:      [360, 414, 640, 828, 1080, 1200, 1920],
    imageSizes:       [16, 32, 48, 64, 96, 128, 256],
    remotePatterns: [
      // Supabase Storage
      { protocol: 'https', hostname: '*.supabase.co',   pathname: '/storage/**' },
      { protocol: 'https', hostname: '*.supabase.in',   pathname: '/storage/**' },
      // Sanity CDN
      { protocol: 'https', hostname: 'cdn.sanity.io' },
      // Dev only — remove before prod
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'via.placeholder.com' },
    ],
  },

  experimental: {
    optimizeCss:                      true,
    serverComponentsExternalPackages: [
      'puppeteer-core',
      '@sparticuz/chromium',
    ],
  },

  async headers() {
    return [
      {
        // Basic security for all routes
        source: '/(.*)',
        headers: [
          { key: 'X-DNS-Prefetch-Control',  value: 'on' },
          { key: 'X-Content-Type-Options',  value: 'nosniff' },
          { key: 'Referrer-Policy',         value: 'strict-origin-when-cross-origin' },
        ],
      },
      {
        // CORS for API routes
        source: '/api/(.*)',
        headers: [
          {
            key:   'Access-Control-Allow-Origin',
            value: process.env.NEXT_PUBLIC_BASE_URL ?? 'https://shopsee.me',
          },
          {
            key:   'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
          },
          {
            key:   'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization, X-Requested-With',
          },
          { key: 'Access-Control-Max-Age', value: '86400' },
        ],
      },
      {
        // Long cache for static assets
        source: '/icons/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ];
  },

  async rewrites() {
    return [
      // Bengali locale — same content, URL alias
      { source: '/bn/:path*', destination: '/:path*' },
      // Sitemap served from API
      { source: '/sitemap.xml', destination: '/api/sitemap' },
    ];
  },

  async redirects() {
    return [
      // Legacy URL redirects (add as needed)
      { source: '/shop', destination: '/products', permanent: true },
    ];
  },

  webpack(config, { isServer }) {
    // SVG as React components
    config.module.rules.push({
      test:    /\.svg$/,
      issuer:  /\.[jt]sx?$/,
      use:     ['@svgr/webpack'],
    });

    // Suppress Supabase realtime websocket warning in server builds
    if (isServer) {
      config.externals = [...(config.externals ?? []), 'bufferutil', 'utf-8-validate'];
    }

    return config;
  },
};

module.exports = withPWA(nextConfig);
