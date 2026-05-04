// src/app/api/products/recommendations/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const url        = new URL(req.url);
  const product_id = url.searchParams.get('product_id');
  const type       = url.searchParams.get('type') ?? 'related'; // 'related' | 'also_bought'
  const limit      = Math.min(parseInt(url.searchParams.get('limit') ?? '8'), 20);

  if (!product_id) return NextResponse.json({ data: [] });

  const admin = createAdminClient();

  if (type === 'also_bought') {
    // Find products frequently purchased together:
    // 1. Get orders that contain this product
    // 2. Find other products in those orders
    const { data: orderItems } = await admin
      .from('order_items')
      .select('order_id')
      .eq('product_id', product_id)
      .limit(100);

    if (!orderItems || orderItems.length === 0) {
      return NextResponse.json({ data: [] });
    }

    const orderIds = [...new Set(orderItems.map(oi => oi.order_id))];

    const { data: coItems } = await admin
      .from('order_items')
      .select('product_id')
      .in('order_id', orderIds)
      .neq('product_id', product_id)
      .limit(200);

    if (!coItems || coItems.length === 0) {
      return NextResponse.json({ data: [] });
    }

    // Count frequency
    const freq = coItems.reduce((acc: Record<string, number>, item) => {
      acc[item.product_id] = (acc[item.product_id] ?? 0) + 1;
      return acc;
    }, {});

    const topIds = Object.entries(freq)
      .sort(([, a], [, b]) => b - a)
      .slice(0, limit)
      .map(([id]) => id);

    if (topIds.length === 0) return NextResponse.json({ data: [] });

    const { data: products } = await admin
      .from('products')
      .select(`
        id, name_en, name_bn, slug, base_price, sale_price, dynamic_price,
        avg_rating, review_count, badges, brand,
        media:product_media(url, is_primary, type),
        variants:product_variants(id, size, color, color_hex, inventory:inventory(quantity, reserved))
      `)
      .in('id', topIds)
      .eq('is_active', true)
      .eq('is_archived', false);

    return NextResponse.json({ data: products ?? [] }, {
      headers: { 'Cache-Control': 'public, s-maxage=300' },
    });
  }

  // Default: related products by same category + tags
  const { data: product } = await admin
    .from('products')
    .select('category_id, tags, brand')
    .eq('id', product_id)
    .single();

  if (!product) return NextResponse.json({ data: [] });

  const { data: related } = await admin
    .from('products')
    .select(`
      id, name_en, name_bn, slug, base_price, sale_price, dynamic_price,
      avg_rating, review_count, badges, brand,
      media:product_media(url, is_primary, type),
      variants:product_variants(id, size, color, color_hex, inventory:inventory(quantity, reserved))
    `)
    .eq('category_id', product.category_id ?? '')
    .eq('is_active', true)
    .eq('is_archived', false)
    .neq('id', product_id)
    .order('total_sold', { ascending: false })
    .limit(limit);

  return NextResponse.json({ data: related ?? [] }, {
    headers: { 'Cache-Control': 'public, s-maxage=300' },
  });
}
