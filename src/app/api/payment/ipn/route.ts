// src/app/api/payment/ipn/route.ts
// Instant Payment Notification — server-to-server callback from SSLCommerz
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { validateSSLCommerzTransaction, verifyIPNHash } from '@/lib/sslcommerz';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const data = Object.fromEntries(formData.entries()) as Record<string, string>;

    // Verify IPN hash
    if (!verifyIPNHash(data)) {
      console.error('IPN hash verification failed');
      return NextResponse.json({ error: 'Invalid IPN signature' }, { status: 400 });
    }

    const { tran_id: order_id, val_id, status, amount } = data;

    const admin = createAdminClient();

    // Get order
    const { data: order } = await admin
      .from('orders').select('id, total_amount, payment_status, status, user_id, order_number')
      .eq('id', order_id).single();

    if (!order) {
      console.error('IPN: Order not found', order_id);
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Skip if already processed
    if (order.payment_status === 'paid') {
      return NextResponse.json({ message: 'Already processed' });
    }

    if (status === 'VALID' || status === 'VALIDATED') {
      // Server-side validation
      const validation = await validateSSLCommerzTransaction(val_id);
      if (!validation.valid) {
        console.error('IPN validation failed:', val_id);
        return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
      }

      const paidAmount = parseFloat(amount);
      if (Math.abs(paidAmount - order.total_amount) > 1) {
        console.error('IPN amount mismatch:', { paid: paidAmount, expected: order.total_amount });
        await admin.from('orders').update({ payment_status: 'failed', admin_note: `IPN amount mismatch: paid ${paidAmount}, expected ${order.total_amount}` }).eq('id', order_id);
        return NextResponse.json({ error: 'Amount mismatch' }, { status: 400 });
      }

      // Update order
      await admin.from('orders').update({
        status: 'confirmed',
        payment_status: 'paid',
        payment_ref: val_id,
        payment_gateway_data: data,
        confirmed_at: new Date().toISOString(),
      }).eq('id', order_id);

      // Deduct inventory
      const { data: orderItems } = await admin
        .from('order_items').select('variant_id, product_id, quantity').eq('order_id', order_id);

      if (orderItems) {
        await Promise.all(orderItems.map(item =>
          admin.rpc('deduct_inventory', {
            p_variant_id: item.variant_id || item.product_id,
            p_qty: item.quantity,
            p_order_id: order_id,
          })
        ));
      }

      // Notify user
      if (order.user_id) {
        await admin.from('notifications').insert({
          user_id: order.user_id,
          type: 'order_update',
          title: 'Payment Confirmed ✅',
          body: `Payment for order ${order.order_number} confirmed!`,
          data: { order_id },
        });
      }

      // Payment confirmed — logged via notifications table
    } else if (status === 'FAILED') {
      await admin.from('orders').update({
        payment_status: 'failed',
        status: 'cancelled',
        payment_gateway_data: data,
      }).eq('id', order_id);

      // Release inventory
      const { data: orderItems } = await admin
        .from('order_items').select('variant_id, product_id, quantity').eq('order_id', order_id);

      if (orderItems) {
        await Promise.all(orderItems.map(item =>
          admin.rpc('release_inventory', {
            p_variant_id: item.variant_id || item.product_id,
            p_qty: item.quantity,
            p_reason: 'payment_failed_ipn',
          })
        ));
      }
    }

    return NextResponse.json({ message: 'IPN processed' });
  } catch (err) {
    console.error('IPN handler error:', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
