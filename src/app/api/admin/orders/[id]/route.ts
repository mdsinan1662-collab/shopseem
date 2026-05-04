// src/app/api/admin/orders/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (!['admin', 'super_admin', 'warehouse_staff'].includes(profile?.role ?? '')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const admin = createAdminClient();
  const body  = await req.json();
  const { status, tracking_number, tracking_url, courier, admin_note } = body;

  const updates: Record<string, any> = {};
  if (status)          updates.status          = status;
  if (tracking_number) updates.tracking_number  = tracking_number;
  if (tracking_url)    updates.tracking_url     = tracking_url;
  if (courier)         updates.courier          = courier;
  if (admin_note)      updates.admin_note       = admin_note;

  const { data, error } = await admin.from('orders')
    .update(updates).eq('id', params.id).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Notify customer of status change
  if (status && data.user_id) {
    const statusMessages: Record<string, string> = {
      confirmed:        'Your order has been confirmed! 🎉',
      packed:           'Your order is packed and ready to ship! 📦',
      shipped:          `Your order is on the way! 🚚${tracking_number ? ` Tracking: ${tracking_number}` : ''}`,
      out_for_delivery: 'Your order is out for delivery! 🛵',
      delivered:        'Your order has been delivered! ❤️ Enjoy!',
      cancelled:        'Your order has been cancelled.',
    };
    if (statusMessages[status]) {
      await admin.from('notifications').insert({
        user_id: data.user_id,
        type: 'order_update',
        title: statusMessages[status],
        body: `Order ${data.order_number}`,
        data: { order_id: params.id, status },
      });
    }
  }

  return NextResponse.json({ data });
}
