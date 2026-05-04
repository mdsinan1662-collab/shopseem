// src/app/api/bundles/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const admin = createAdminClient();
  const url   = new URL(req.url);
  const slug  = url.searchParams.get('slug');

  const now = new Date().toISOString();

  let query = admin
    .from('bundles')
    .select(`
      id, name_en, name_bn, description, slug, image_url,
      discount_type, discount_value, starts_at, expires_at,
      items:bundle_items(
        id, quantity,
        product:products(
          id, name_en, slug, base_price, sale_price,
          media:product_media(url, is_primary, type)
        ),
        variant:product_variants(id, size, color, color_hex)
      )
    `)
    .eq('is_active', true)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`expires_at.is.null,expires_at.gt.${now}`);

  if (slug) query = (query as any).eq('slug', slug);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Compute bundle price
  const enriched = (data ?? []).map((bundle: any) => {
    const originalTotal = bundle.items.reduce((sum: number, item: any) => {
      const price = item.product?.sale_price ?? item.product?.base_price ?? 0;
      return sum + price * item.quantity;
    }, 0);

    let discountedTotal = originalTotal;
    if (bundle.discount_type === 'percentage') {
      discountedTotal = originalTotal * (1 - bundle.discount_value / 100);
    } else if (bundle.discount_type === 'fixed') {
      discountedTotal = Math.max(0, originalTotal - bundle.discount_value);
    }

    return {
      ...bundle,
      original_total:   Math.round(originalTotal),
      discounted_total: Math.round(discountedTotal),
      savings:          Math.round(originalTotal - discountedTotal),
    };
  });

  if (slug) return NextResponse.json({ data: enriched[0] ?? null });
  return NextResponse.json({ data: enriched }, {
    headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
  });
}

// POST /api/bundles — create bundle (admin)
export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (!['admin', 'super_admin'].includes(profile?.role ?? '')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const admin = createAdminClient();
  const { items, ...bundleData } = await req.json();

  const { data: bundle, error } = await admin
    .from('bundles').insert(bundleData).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  if (Array.isArray(items) && items.length > 0) {
    await admin.from('bundle_items').insert(
      items.map((i: any) => ({ ...i, bundle_id: bundle.id }))
    );
  }

  return NextResponse.json({ data: bundle }, { status: 201 });
}
