// src/app/products/[slug]/page.tsx
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/layout/Navbar';
import { ProductDetail } from '@/components/product/ProductDetail';
import { ProductCard } from '@/components/product/ProductCard';
import type { Product } from '@/types';

interface Props {
  params: { slug: string };
}

async function getProduct(slug: string): Promise<Product | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('products')
    .select(`
      *, 
      category:categories(id, name_en, name_bn, slug),
      media:product_media(id, url, type, is_primary, alt_text, sort_order, variant_id),
      variants:product_variants(
        id, sku, size, color, color_hex, price_offset, is_active, sort_order,
        inventory:inventory(quantity, reserved, reorder_point)
      )
    `)
    .eq('slug', slug)
    .eq('is_active', true)
    .single();
  return data as Product | null;
}

async function getRelatedProducts(product: Product): Promise<Product[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('products')
    .select(`
      id, name_en, slug, base_price, sale_price, dynamic_price, avg_rating, review_count, badges, brand,
      media:product_media(url, is_primary, type),
      variants:product_variants(id, size, color, color_hex, inventory:inventory(quantity, reserved))
    `)
    .eq('category_id', product.category_id ?? '')
    .eq('is_active', true)
    .neq('id', product.id)
    .limit(8);
  return (data ?? []) as Product[];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct(params.slug);
  if (!product) return { title: 'Product Not Found' };
  return {
    title: product.meta_title ?? product.name_en,
    description: product.meta_desc ?? product.description_en?.slice(0, 160) ?? `Buy ${product.name_en} at best price in Bangladesh. Fast delivery.`,
    keywords: product.meta_keywords ?? [...(product.tags ?? []), product.brand ?? '', 'buy online Bangladesh'],
    openGraph: {
      title: product.name_en,
      description: product.description_en?.slice(0, 200) ?? '',
      images: product.media?.filter(m => m.is_primary && m.type === 'image').map(m => ({ url: m.url })) ?? [],
    },
  };
}

export const revalidate = 300; // ISR 5 min

export async function generateStaticParams() {
  const admin = createAdminClient();
  const { data } = await admin.from('products').select('slug').eq('is_active', true).limit(100);
  return (data ?? []).map(p => ({ slug: p.slug }));
}

export default async function ProductDetailPage({ params }: Props) {
  const [product, supabase] = await Promise.all([
    getProduct(params.slug),
    createServerSupabaseClient(),
  ]);

  if (!product) notFound();

  const [relatedProducts, { data: { user } }] = await Promise.all([
    getRelatedProducts(product),
    supabase.auth.getUser(),
  ]);

  // Track view (non-blocking)
  if (user?.id) {
    createAdminClient()
      .from('recently_viewed')
      .upsert({ user_id: user.id, product_id: product.id, viewed_at: new Date().toISOString() }, { onConflict: 'user_id,product_id' })
      .then(() => {});

    createAdminClient()
      .from('products')
      .update({ view_count: product.view_count + 1 })
      .eq('id', product.id)
      .then(() => {});
  }

  // JSON-LD structured data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name_en,
    description: product.description_en,
    brand: { '@type': 'Brand', name: product.brand ?? 'ShopSeeMe' },
    image: product.media?.filter(m => m.type === 'image').map(m => m.url) ?? [],
    offers: {
      '@type': 'Offer',
      price: product.dynamic_price ?? product.sale_price ?? product.base_price,
      priceCurrency: 'BDT',
      availability: 'https://schema.org/InStock',
      seller: { '@type': 'Organization', name: 'ShopSeeMe' },
    },
    aggregateRating: product.review_count > 0 ? {
      '@type': 'AggregateRating',
      ratingValue: product.avg_rating,
      reviewCount: product.review_count,
    } : undefined,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navbar user={user} />
      <ProductDetail product={product} lang="en" />

      {/* Related products */}
      {relatedProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <h2 className="font-display font-bold text-2xl mb-8">You May Also Like</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {relatedProducts.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </>
  );
}
