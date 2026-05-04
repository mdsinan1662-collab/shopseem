// src/app/api/payment/success/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { validateSSLCommerzTransaction } from '@/lib/sslcommerz';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const data = Object.fromEntries(formData.entries()) as Record<string, string>;
    
    const { val_id, tran_id: order_id, amount, status } = data;

    if (status !== 'VALID' && status !== 'VALIDATED') {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_BASE_URL}/checkout/failed?reason=invalid_status`
      );
    }

    // Server-side validation
    const validation = await validateSSLCommerzTransaction(val_id);
    if (!validation.valid) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_BASE_URL}/checkout/failed?reason=validation_failed`
      );
    }

    const admin = createAdminClient();

    // Get order
    const { data: order } = await admin
      .from('orders')
      .select('id, status, total_amount, user_id')
      .eq('id', order_id)
      .single();

    if (!order) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_BASE_URL}/checkout/failed?reason=order_not_found`
      );
    }

    // Verify amount matches
    const paidAmount = parseFloat(amount);
    if (Math.abs(paidAmount - order.total_amount) > 1) {
      console.error('Amount mismatch:', { paid: paidAmount, expected: order.total_amount });
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_BASE_URL}/checkout/failed?reason=amount_mismatch`
      );
    }

    // Update order to confirmed + paid
    await admin.from('orders').update({
      status: 'confirmed',
      payment_status: 'paid',
      payment_ref: val_id,
      payment_gateway_data: validation.data,
      confirmed_at: new Date().toISOString(),
    }).eq('id', order_id);

    // Deduct inventory (reserved → actual deduction)
    const { data: orderItems } = await admin
      .from('order_items')
      .select('variant_id, product_id, quantity')
      .eq('order_id', order_id);

    if (orderItems) {
      await Promise.all(
        orderItems.map(item =>
          admin.rpc('deduct_inventory', {
            p_variant_id: item.variant_id || item.product_id,
            p_qty: item.quantity,
            p_order_id: order_id,
          })
        )
      );
    }

    // Notify user
    if (order.user_id) {
      const { data: orderData } = await admin
        .from('orders')
        .select('order_number')
        .eq('id', order_id)
        .single();

      await admin.from('notifications').insert({
        user_id: order.user_id,
        type: 'order_update',
        title: 'Payment Confirmed ✅',
        body: `Payment for order ${orderData?.order_number} confirmed successfully!`,
        data: { order_id },
      });
    }

    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_BASE_URL}/orders/${order_id}?payment=success`
    );
  } catch (error) {
    console.error('Payment success handler error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_BASE_URL}/checkout/failed?reason=server_error`
    );
  }
}
