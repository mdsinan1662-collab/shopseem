// src/app/api/search/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const admin = createAdminClient();
  const url = new URL(req.url);
  const q = url.searchParams.get('q')?.trim();
  const type = url.searchParams.get('type') ?? 'products'; // 'products' | 'autocomplete' | 'trending'
  const limit = Math.min(parseInt(url.searchParams.get('limit') ?? '8'), 20);

  // Trending queries (no search term needed)
  if (type === 'trending') {
    try {
      await admin.rpc('refresh_trending_searches').catch(() => {});
    } catch {}
    const { data } = await admin
      .from('trending_searches' as any)
      .select('query, count')
      .limit(10);
    return NextResponse.json({ data }, { headers: { 'Cache-Control': 'public, s-maxage=300' } });
  }

  if (!q || q.length < 2) {
    return NextResponse.json({ data: [] });
  }

  // Autocomplete — quick product name suggestions
  if (type === 'autocomplete') {
    const { data } = await admin
      .from('products')
      .select('id, name_en, name_bn, slug, base_price, sale_price, media:product_media(url, is_primary)')
      .or(`name_en.ilike.%${q}%,name_bn.ilike.%${q}%,brand.ilike.%${q}%`)
      .eq('is_active', true)
      .eq('is_archived', false)
      .limit(limit);

    // Log search
    await admin.from('search_queries').insert({ query: q, results_count: data?.length ?? 0 }).catch(() => {});

    return NextResponse.json({ data }, { headers: { 'Cache-Control': 'public, s-maxage=30' } });
  }

  // Full search with FTS + fallback
  const { data: ftsResults, count } = await admin
    .from('products')
    .select(`
      id, name_en, name_bn, slug, base_price, sale_price, dynamic_price,
      avg_rating, review_count, total_sold, badges, brand,
      media:product_media(url, is_primary, type),
      variants:product_variants(id, size, color, color_hex, inventory:inventory(quantity, reserved))
    `, { count: 'exact' })
    .textSearch('search_vector', q, { type: 'websearch', config: 'english' })
    .eq('is_active', true)
    .eq('is_archived', false)
    .limit(limit);

  let results = ftsResults ?? [];

  // Fallback to ILIKE if FTS returns too few
  if (results.length < 3) {
    const { data: fallback } = await admin
      .from('products')
      .select(`
        id, name_en, name_bn, slug, base_price, sale_price, dynamic_price,
        avg_rating, review_count, total_sold, badges, brand,
        media:product_media(url, is_primary, type),
        variants:product_variants(id, size, color, color_hex, inventory:inventory(quantity, reserved))
      `)
      .or(`name_en.ilike.%${q}%,name_bn.ilike.%${q}%,brand.ilike.%${q}%,tags.cs.{${q}}`)
      .eq('is_active', true)
      .eq('is_archived', false)
      .limit(limit);

    // Merge and deduplicate
    const ids = new Set(results.map(r => r.id));
    results = [...results, ...(fallback ?? []).filter(r => !ids.has(r.id))].slice(0, limit);
  }

  await admin.from('search_queries').insert({ query: q, results_count: count ?? results.length }).catch(() => {});

  return NextResponse.json({ data: results, total: count ?? results.length });
}
