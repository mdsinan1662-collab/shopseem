// src/app/api/sitemap/route.ts
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

export async function GET() {
  const admin   = createAdminClient();
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://shopsee.me';

  const [{ data: products }, { data: categories }] = await Promise.all([
    admin.from('products').select('slug, updated_at').eq('is_active', true).limit(5000),
    admin.from('categories').select('slug').eq('is_active', true),
  ]);

  const staticPages = [
    { url: '', priority: '1.0', changefreq: 'daily' },
    { url: '/products', priority: '0.9', changefreq: 'hourly' },
    { url: '/auth/login', priority: '0.3', changefreq: 'monthly' },
    { url: '/about', priority: '0.4', changefreq: 'monthly' },
    { url: '/contact', priority: '0.4', changefreq: 'monthly' },
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticPages.map(p => `  <url>
    <loc>${baseUrl}${p.url}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`).join('\n')}
${(categories ?? []).map(c => `  <url>
    <loc>${baseUrl}/products?category=${c.slug}</loc>
    <changefreq>daily</changefreq>
    <priority>0.7</priority>
  </url>`).join('\n')}
${(products ?? []).map(p => `  <url>
    <loc>${baseUrl}/products/${p.slug}</loc>
    <lastmod>${new Date(p.updated_at).toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`).join('\n')}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
