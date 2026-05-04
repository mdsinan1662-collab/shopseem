// src/app/api/orders/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('orders')
    .select(`
      *,
      items:order_items(*),
      status_history:order_status_history(*)
    `)
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single();

  if (error) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  return NextResponse.json({ data });
}

// PATCH — cancel order (customer)
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin  = createAdminClient();
  const body   = await req.json();
  const { action } = body;

  if (action !== 'cancel') {
    return NextResponse.json({ error: 'Only cancel action is supported' }, { status: 400 });
  }

  // Get order
  const { data: order } = await admin
    .from('orders')
    .select('id, status, user_id, order_number')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single();

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  // Can only cancel pending or confirmed orders
  if (!['pending', 'confirmed'].includes(order.status)) {
    return NextResponse.json({
      error: `Cannot cancel order with status "${order.status}". Contact support for help.`,
    }, { status: 400 });
  }

  // Update status
  await admin.from('orders').update({
    status:       'cancelled',
    cancelled_at: new Date().toISOString(),
    admin_note:   `Cancelled by customer via self-service`,
  }).eq('id', params.id);

  // Release inventory
  const { data: orderItems } = await admin
    .from('order_items')
    .select('variant_id, product_id, quantity')
    .eq('order_id', params.id);

  if (orderItems) {
    await Promise.all(
      orderItems.map(item =>
        admin.rpc('release_inventory', {
          p_variant_id: item.variant_id || item.product_id,
          p_qty:        item.quantity,
          p_reason:     'customer_cancelled',
        })
      )
    );
  }

  // Notify
  await admin.from('notifications').insert({
    user_id: user.id,
    type:    'order_update',
    title:   `Order ${order.order_number} Cancelled`,
    body:    'Your order has been cancelled. Any payment will be refunded within 5–7 business days.',
    data:    { order_id: params.id },
  });

  return NextResponse.json({ message: 'Order cancelled successfully' });
}
