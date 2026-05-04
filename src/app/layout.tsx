// src/app/layout.tsx
import type { Metadata, Viewport } from 'next';
import '@/styles/globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL ?? 'https://shopsee.me'),
  title: {
    default:  'ShopSeeMe — Fashion for Bangladesh',
    template: '%s | ShopSeeMe',
  },
  description:
    'Discover the best clothing deals in Bangladesh. Shop ethnic wear, western fashion, and more with fast delivery across Dhaka, Chittagong & all 64 districts.',
  keywords: [
    'online shopping Bangladesh',
    'clothing Bangladesh',
    'kurti online',
    'saree online',
    'panjabi online',
    'fashion Bangladesh',
    'ShopSeeMe',
  ],
  authors:   [{ name: 'ShopSeeMe', url: 'https://shopsee.me' }],
  creator:   'ShopSeeMe',
  publisher: 'ShopSeeMe',
  openGraph: {
    type:            'website',
    locale:          'en_BD',
    alternateLocale: 'bn_BD',
    url:             'https://shopsee.me',
    siteName:        'ShopSeeMe',
    title:           'ShopSeeMe — Fashion for Bangladesh',
    description:     'Best clothing deals in Bangladesh with fast delivery.',
    images: [
      {
        url:    '/og-image.png',
        width:  1200,
        height: 630,
        alt:    'ShopSeeMe — Bangladesh Fashion Destination',
      },
    ],
  },
  twitter: {
    card:        'summary_large_image',
    title:       'ShopSeeMe — Fashion for Bangladesh',
    description: 'Best clothing deals in Bangladesh with fast delivery.',
    images:      ['/og-image.png'],
    creator:     '@shopsee_me',
  },
  robots: {
    index:     true,
    follow:    true,
    googleBot: {
      index:               true,
      follow:              true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet':       -1,
    },
  },
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico',              sizes: 'any',        type: 'image/x-icon' },
      { url: '/icons/favicon-16x16.png',  sizes: '16x16',      type: 'image/png'   },
      { url: '/icons/favicon-32x32.png',  sizes: '32x32',      type: 'image/png'   },
      { url: '/icons/favicon-48x48.png',  sizes: '48x48',      type: 'image/png'   },
      { url: '/icons/icon-192x192.png',   sizes: '192x192',    type: 'image/png'   },
      { url: '/icons/icon-512x512.png',   sizes: '512x512',    type: 'image/png'   },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: [
      { url: '/icons/favicon-32x32.png' },
    ],
  },
  category:    'shopping',
  classification: 'Fashion & Clothing',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FD4DA1' },
    { media: '(prefers-color-scheme: dark)',  color: '#FD4DA1' },
  ],
  width:        'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Preconnect to critical origins */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap"
          rel="stylesheet"
        />

        {/* JSON-LD Organization structured data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type':    'Organization',
              name:       'ShopSeeMe',
              url:        'https://shopsee.me',
              logo:       'https://shopsee.me/icons/logo.png',
              image:      'https://shopsee.me/og-image.png',
              description: "Bangladesh's premier online clothing store.",
              contactPoint: {
                '@type':        'ContactPoint',
                telephone:      '+880-1700-000000',
                contactType:    'customer service',
                areaServed:     'BD',
                availableLanguage: ['English', 'Bengali'],
              },
              address: {
                '@type':           'PostalAddress',
                addressLocality:   'Dhaka',
                addressCountry:    'BD',
              },
              sameAs: [
                'https://www.facebook.com/shopsee.me',
                'https://www.instagram.com/shopsee.me',
              ],
            }),
          }}
        />

        {/* WebSite structured data for sitelinks searchbox */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context':    'https://schema.org',
              '@type':       'WebSite',
              url:           'https://shopsee.me',
              name:          'ShopSeeMe',
              potentialAction: {
                '@type':       'SearchAction',
                target:        'https://shopsee.me/search?q={search_term_string}',
                'query-input': 'required name=search_term_string',
              },
            }),
          }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
