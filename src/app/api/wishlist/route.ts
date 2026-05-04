// src/app/api/wishlist/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('wishlist')
    .select(`
      id, added_at,
      product:products(id, name_en, slug, base_price, sale_price, dynamic_price, avg_rating,
        media:product_media(url, is_primary, type),
        variants:product_variants(id, size, color, inventory:inventory(quantity, reserved))
      ),
      variant:product_variants(id, size, color, color_hex)
    `)
    .eq('user_id', user.id)
    .order('added_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { product_id, variant_id } = await req.json();
  if (!product_id) return NextResponse.json({ error: 'product_id required' }, { status: 400 });

  const admin = createAdminClient();
  const { data, error } = await admin.from('wishlist').upsert(
    { user_id: user.id, product_id, variant_id: variant_id ?? null },
    { onConflict: 'user_id,product_id' }
  ).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data, message: 'Added to wishlist' });
}

export async function DELETE(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const url = new URL(req.url);
  const product_id = url.searchParams.get('product_id');
  if (!product_id) return NextResponse.json({ error: 'product_id required' }, { status: 400 });

  await supabase.from('wishlist').delete().eq('user_id', user.id).eq('product_id', product_id);
  return NextResponse.json({ message: 'Removed from wishlist' });
}
