// src/app/api/admin/returns/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

async function requireAdmin(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  return ['admin', 'super_admin'].includes(p?.role ?? '') ? user : null;
}

export async function GET(req: NextRequest) {
  if (!await requireAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const admin  = createAdminClient();
  const url    = new URL(req.url);
  const status = url.searchParams.get('status');

  let query = admin.from('returns')
    .select(`
      id, status, reason, description, media_urls, refund_amount, created_at,
      order:orders(id, order_number, total_amount),
      user:profiles(id, full_name, phone)
    `)
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}
