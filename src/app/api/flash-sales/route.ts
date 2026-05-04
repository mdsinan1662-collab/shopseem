// src/app/api/flash-sales/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET() {
  const admin = createAdminClient();
  const now   = new Date().toISOString();

  const { data, error } = await admin
    .from('flash_sales')
    .select(`
      id, name, discount_type, discount_value, starts_at, ends_at,
      products:flash_sale_products(
        id, max_qty, sold_qty,
        product:products(
          id, name_en, name_bn, slug, base_price, sale_price, avg_rating, review_count, badges,
          media:product_media(url, is_primary, type),
          variants:product_variants(id, size, color, color_hex, inventory:inventory(quantity, reserved))
        )
      )
    `)
    .eq('is_active', true)
    .lte('starts_at', now)
    .gt('ends_at', now)
    .order('ends_at', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data }, {
    headers: { 'Cache-Control': 'public, s-maxage=60' },
  });
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (!['admin', 'super_admin'].includes(profile?.role ?? '')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const admin  = createAdminClient();
  const { products: productItems, ...saleData } = await req.json();

  const { data: sale, error } = await admin
    .from('flash_sales')
    .insert(saleData)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  if (Array.isArray(productItems) && productItems.length > 0) {
    await admin.from('flash_sale_products').insert(
      productItems.map((p: any) => ({ ...p, flash_sale_id: sale.id }))
    );
  }

  return NextResponse.json({ data: sale }, { status: 201 });
}
