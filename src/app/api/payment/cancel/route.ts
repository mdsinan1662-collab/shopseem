// src/app/api/payment/cancel/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const data = Object.fromEntries(formData.entries()) as Record<string, string>;
  const order_id = data.tran_id || data.value_a;

  if (order_id) {
    const admin = createAdminClient();

    // Release inventory reservations
    const { data: orderItems } = await admin
      .from('order_items').select('variant_id, product_id, quantity').eq('order_id', order_id);

    if (orderItems) {
      await Promise.all(orderItems.map(item =>
        admin.rpc('release_inventory', {
          p_variant_id: item.variant_id || item.product_id,
          p_qty: item.quantity,
          p_reason: 'payment_cancelled',
        })
      ));
    }

    await admin.from('orders').update({
      payment_status: 'failed',
      status: 'cancelled',
    }).eq('id', order_id);
  }

  return NextResponse.redirect(
    `${process.env.NEXT_PUBLIC_BASE_URL}/checkout/failed?reason=cancelled&order_id=${order_id}`
  );
}

// GET handler for when user manually navigates away
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const order_id = url.searchParams.get('order_id');
  return NextResponse.redirect(
    `${process.env.NEXT_PUBLIC_BASE_URL}/checkout/failed?reason=cancelled${order_id ? `&order_id=${order_id}` : ''}`
  );
}
