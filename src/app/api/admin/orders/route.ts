// src/app/api/admin/orders/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

async function requireAdmin(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (!['admin', 'super_admin'].includes(profile?.role ?? '')) return null;
  return user;
}

export async function GET(req: NextRequest) {
  const user = await requireAdmin(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = createAdminClient();
  const url   = new URL(req.url);
  const page     = parseInt(url.searchParams.get('page')     ?? '1');
  const per_page = parseInt(url.searchParams.get('per_page') ?? '20');
  const status   = url.searchParams.get('status');
  const q        = url.searchParams.get('q');

  let query = admin.from('orders')
    .select(`
      id, order_number, status, payment_method, payment_status, total_amount,
      subtotal, discount_amount, shipping_fee, tax_amount,
      shipping_address, customer_note, tracking_number, tracking_url,
      is_cod, guest_email, created_at, confirmed_at, shipped_at, delivered_at,
      items:order_items(id, product_name, quantity, unit_price, total_price, image_url, variant_info)
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range((page - 1) * per_page, page * per_page - 1);

  if (status) query = query.eq('status', status);
  if (q) query = query.or(`order_number.ilike.%${q}%,guest_email.ilike.%${q}%`);

  const { data, error, count } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ data, total: count ?? 0, page, per_page });
}
