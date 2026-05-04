// src/app/api/account/recently-viewed/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ data: [] });

  const { data } = await createAdminClient()
    .from('recently_viewed')
    .select(`
      product:products(
        id, name_en, name_bn, slug, base_price, sale_price, dynamic_price,
        avg_rating, review_count, badges,
        media:product_media(url, is_primary, type),
        variants:product_variants(id, size, color, color_hex, inventory:inventory(quantity, reserved))
      )
    `)
    .eq('user_id', user.id)
    .order('viewed_at', { ascending: false })
    .limit(12);

  const products = (data ?? []).map(r => r.product).filter(Boolean);
  return NextResponse.json({ data: products });
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false });

  const { product_id } = await req.json();
  if (!product_id) return NextResponse.json({ error: 'product_id required' }, { status: 400 });

  const admin = createAdminClient();
  await admin.from('recently_viewed').upsert(
    { user_id: user.id, product_id, viewed_at: new Date().toISOString() },
    { onConflict: 'user_id,product_id' }
  );

  return NextResponse.json({ ok: true });
}
