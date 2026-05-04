// src/app/api/admin/algolia/reindex/route.ts
// Full product reindex into Algolia
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';
import { indexProductsInAlgolia } from '@/lib/algolia';

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single();
  if (!['admin', 'super_admin'].includes(profile?.role ?? '')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data: products } = await admin
    .from('products')
    .select(`
      id, name_en, name_bn, slug, brand, base_price, sale_price, dynamic_price,
      avg_rating, review_count, total_sold, badges, tags, is_active,
      category:categories(name_en),
      media:product_media(url, is_primary, type),
      variants:product_variants(size, color)
    `)
    .eq('is_archived', false);

  if (!products) return NextResponse.json({ error: 'No products found' }, { status: 404 });

  const records = products.map(p => ({
    objectID:      p.id,
    name_en:       p.name_en,
    name_bn:       p.name_bn,
    slug:          p.slug,
    brand:         p.brand,
    category:      (p.category as any)?.name_en ?? null,
    base_price:    p.base_price,
    sale_price:    p.sale_price,
    dynamic_price: p.dynamic_price,
    avg_rating:    p.avg_rating,
    review_count:  p.review_count,
    total_sold:    p.total_sold,
    badges:        p.badges ?? [],
    tags:          p.tags ?? [],
    image_url:     (p.media as any[])?.find((m: any) => m.is_primary && m.type === 'image')?.url ?? null,
    sizes:         [...new Set((p.variants as any[])?.map((v: any) => v.size).filter(Boolean))] as string[],
    colors:        [...new Set((p.variants as any[])?.map((v: any) => v.color).filter(Boolean))] as string[],
    is_active:     p.is_active,
  }));

  const result = await indexProductsInAlgolia(records);
  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({
    message: `Indexed ${records.length} products into Algolia`,
    count:   records.length,
  });
}
