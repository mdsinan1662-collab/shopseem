// src/app/api/admin/customers/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (!['admin', 'super_admin'].includes(p?.role ?? '')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin    = createAdminClient();
  const url      = new URL(req.url);
  const page     = parseInt(url.searchParams.get('page')     ?? '1');
  const per_page = parseInt(url.searchParams.get('per_page') ?? '25');
  const q        = url.searchParams.get('q');

  let query = admin
    .from('profiles')
    .select('id, full_name, phone, preferred_lang, is_verified, created_at', { count: 'exact' })
    .eq('role', 'customer')
    .order('created_at', { ascending: false })
    .range((page - 1) * per_page, page * per_page - 1);

  if (q) query = query.or(`full_name.ilike.%${q}%,phone.ilike.%${q}%`);

  const { data, error, count } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Enrich with order stats
  const enriched = await Promise.all((data ?? []).map(async (customer) => {
    const { data: orders } = await admin
      .from('orders')
      .select('total_amount')
      .eq('user_id', customer.id)
      .eq('payment_status', 'paid');
    return {
      ...customer,
      order_count:  orders?.length ?? 0,
      total_spent:  orders?.reduce((s, o) => s + Number(o.total_amount), 0) ?? 0,
    };
  }));

  return NextResponse.json({ data: enriched, total: count ?? 0, page, per_page });
}
