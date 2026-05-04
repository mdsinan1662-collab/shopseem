// src/app/api/admin/returns/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';
import { sendReturnStatusEmail } from '@/lib/email';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (!['admin', 'super_admin'].includes(p?.role ?? '')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin  = createAdminClient();
  const body   = await req.json();

  // Get return with order info for notification
  const { data: ret } = await admin.from('returns')
    .select('*, order:orders(order_number, user_id), user:profiles(full_name)')
    .eq('id', params.id).single();

  const { data, error } = await admin.from('returns')
    .update({ ...body, updated_at: new Date().toISOString(), reviewed_by: user.id })
    .eq('id', params.id).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Notify customer
  if (ret?.order?.user_id) {
    await admin.from('notifications').insert({
      user_id: ret.order.user_id,
      type:    'order_update',
      title:   `Return ${body.status}: Order ${ret.order.order_number}`,
      body:    body.status === 'refunded'
        ? `Your refund of ৳${body.refund_amount?.toLocaleString() ?? 0} has been processed.`
        : `Your return request has been ${body.status}.`,
      data: { return_id: params.id },
    });
  }

  return NextResponse.json({ data });
}
