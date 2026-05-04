// src/app/api/orders/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';
import { initSSLCommerzPayment } from '@/lib/sslcommerz';
import type { CheckoutPayload, CartItemEnriched } from '@/types';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const admin = createAdminClient();
    const body: CheckoutPayload = await req.json();

    // 1. Get current user (optional for guest)
    const { data: { user } } = await supabase.auth.getUser();

    // 2. Get cart items
    let cartQuery = admin.from('carts')
      .select(`
        id, coupon_id,
        items:cart_items(
          id, product_id, variant_id, quantity, saved_for_later,
          product:products(id, name_en, slug, base_price, sale_price, dynamic_price, weight_grams,
            media:product_media(url, is_primary, type)
          ),
          variant:product_variants(id, sku, size, color, price_offset)
        )
      `)
      .eq('saved_for_later', false);

    if (user) {
      cartQuery = cartQuery.eq('user_id', user.id);
    } else if (body.session_id || body.cart_id) {
      cartQuery = body.cart_id
        ? cartQuery.eq('id', body.cart_id)
        : cartQuery.eq('session_id', body.session_id);
    } else {
      return NextResponse.json({ error: 'No cart found' }, { status: 400 });
    }

    const { data: cart, error: cartError } = await cartQuery.single();
    if (cartError || !cart) {
      return NextResponse.json({ error: 'Cart not found' }, { status: 404 });
    }

    const activeItems = (cart.items as any[]).filter(i => !i.saved_for_later);
    if (activeItems.length === 0) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    // 3. Check inventory & calculate prices
    const itemChecks = await Promise.all(
      activeItems.map(async (item) => {
        const { data: inv } = await admin
          .from('inventory')
          .select('quantity, reserved')
          .eq('variant_id', item.variant_id || item.product_id)
          .single();

        const available = inv ? inv.quantity - inv.reserved : 0;
        const product = item.product;
        const variant = item.variant;
        
        const unit_price = product.dynamic_price 
          ?? product.sale_price 
          ?? product.base_price + (variant?.price_offset ?? 0);

        return {
          ...item,
          unit_price,
          line_total: unit_price * item.quantity,
          in_stock: available >= item.quantity,
          available,
        };
      })
    );

    const outOfStock = itemChecks.filter(i => !i.in_stock);
    if (outOfStock.length > 0) {
      return NextResponse.json({
        error: 'Some items are out of stock',
        items: outOfStock.map(i => ({
          product_id: i.product_id,
          available: i.available,
          requested: i.quantity,
        })),
      }, { status: 400 });
    }

    // 4. Calculate subtotal
    const subtotal = itemChecks.reduce((sum, i) => sum + i.line_total, 0);

    // 5. Validate & apply coupon
    let discount_amount = 0;
    let coupon_id = cart.coupon_id;
    let coupon_code = null;

    if (coupon_id || body.coupon_code) {
      const code = body.coupon_code;
      const userId = user?.id;

      if (code && userId) {
        const { data: validation } = await admin.rpc('validate_coupon', {
          p_code: code,
          p_user_id: userId,
          p_order_amount: subtotal,
        });

        if (validation?.valid) {
          const v = validation;
          if (v.type === 'percentage') {
            discount_amount = (subtotal * v.value) / 100;
            if (v.max_cap) discount_amount = Math.min(discount_amount, v.max_cap);
          } else if (v.type === 'fixed') {
            discount_amount = Math.min(v.value, subtotal);
          }
          coupon_id = v.coupon_id;
          coupon_code = code;
        }
      }
    }

    // 6. Get delivery zone & calculate shipping
    const { data: zone } = await admin
      .from('delivery_zones')
      .select('*')
      .eq('id', body.delivery_zone_id)
      .single();

    let shipping_fee = zone?.base_fee ?? 120;
    if (zone?.free_above && (subtotal - discount_amount) >= zone.free_above) {
      shipping_fee = 0;
    }

    // Weight-based addition
    const totalWeightGrams = itemChecks.reduce((sum, i) => {
      return sum + (i.product.weight_grams ?? 500) * i.quantity;
    }, 0);
    if (totalWeightGrams > 1000 && zone?.per_kg_fee) {
      shipping_fee += Math.floor(totalWeightGrams / 1000) * zone.per_kg_fee;
    }

    // 7. Calculate tax (15% VAT)
    const taxable = subtotal - discount_amount;
    const tax_amount = Math.round(taxable * 0.15 * 100) / 100;
    const total_amount = taxable + shipping_fee + tax_amount;

    // 8. Reserve inventory (atomic)
    const reservations = await Promise.all(
      itemChecks.map(async (item) => {
        const { data } = await admin.rpc('reserve_inventory', {
          p_variant_id: item.variant_id || item.product_id,
          p_qty: item.quantity,
        });
        return { ...item, reserved: data };
      })
    );

    const failedReservations = reservations.filter(r => !r.reserved);
    if (failedReservations.length > 0) {
      // Release all successful reservations
      await Promise.all(
        reservations
          .filter(r => r.reserved)
          .map(r => admin.rpc('release_inventory', {
            p_variant_id: r.variant_id,
            p_qty: r.quantity,
            p_reason: 'checkout_failed',
          }))
      );
      return NextResponse.json({ error: 'Inventory reservation failed' }, { status: 409 });
    }

    // 9. Create order
    const { data: order, error: orderError } = await admin
      .from('orders')
      .insert({
        user_id: user?.id ?? null,
        guest_email: body.guest_email,
        guest_phone: body.guest_phone,
        subtotal,
        discount_amount,
        shipping_fee,
        tax_amount,
        total_amount,
        status: 'pending',
        payment_method: body.payment_method,
        payment_status: body.payment_method === 'cod' ? 'pending' : 'pending',
        coupon_id: coupon_id ?? null,
        coupon_code,
        shipping_address: body.shipping_address,
        billing_address: body.billing_same_as_shipping
          ? body.shipping_address
          : (body.billing_address ?? body.shipping_address),
        delivery_zone_id: body.delivery_zone_id,
        is_cod: body.payment_method === 'cod',
        customer_note: body.customer_note,
      })
      .select()
      .single();

    if (orderError || !order) {
      // Release reservations on failure
      await Promise.all(
        itemChecks.map(i => admin.rpc('release_inventory', {
          p_variant_id: i.variant_id,
          p_qty: i.quantity,
          p_reason: 'order_creation_failed',
        }))
      );
      return NextResponse.json({ error: 'Order creation failed', details: orderError }, { status: 500 });
    }

    // 10. Create order items
    const orderItems = itemChecks.map(item => ({
      order_id: order.id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      product_name: item.product.name_en,
      variant_info: {
        size: item.variant?.size,
        color: item.variant?.color,
        sku: item.variant?.sku,
      },
      image_url: item.product.media?.find((m: any) => m.is_primary && m.type === 'image')?.url,
      quantity: item.quantity,
      unit_price: item.unit_price,
      total_price: item.line_total,
    }));

    await admin.from('order_items').insert(orderItems);

    // 11. Update coupon usage
    if (coupon_id && user?.id) {
      await admin.from('coupon_usage').insert({
        coupon_id,
        user_id: user.id,
        order_id: order.id,
      });
      await admin.from('coupons')
        .update({ used_count: admin.rpc('increment', { count: 1 }) })
        .eq('id', coupon_id);
    }

    // 12. Update product total_sold (async, non-blocking)
    Promise.all(
      itemChecks.map(i =>
        admin.rpc('increment_product_sold', {
          p_product_id: i.product_id,
          p_qty: i.quantity,
        }).catch(console.error)
      )
    );

    // 13. Create invoice record
    const invoiceNumber = `INV-${order.order_number}`;
    await admin.from('invoices').insert({
      order_id: order.id,
      invoice_number: invoiceNumber,
    });

    // 14. Send notification
    if (user?.id) {
      await admin.from('notifications').insert({
        user_id: user.id,
        type: 'order_update',
        title: 'Order Placed Successfully! 🎉',
        body: `Your order ${order.order_number} has been placed. Total: ৳${total_amount.toLocaleString()}`,
        data: { order_id: order.id, order_number: order.order_number },
      });
    }

    // 15. For SSLCommerz, initiate payment
    if (body.payment_method === 'sslcommerz') {
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || `https://${req.headers.get('host')}`;
      const paymentResult = await initSSLCommerzPayment({
        order_id: order.id,
        amount: total_amount,
        customer: {
          name: body.shipping_address.recipient_name,
          email: body.guest_email || user?.email || 'customer@shopsee.me',
          phone: body.shipping_address.phone,
          address: body.shipping_address.address_line1,
          city: body.shipping_address.city,
        },
        shipping: {
          name: body.shipping_address.recipient_name,
          address: body.shipping_address.address_line1,
          city: body.shipping_address.city,
        },
        product_name: 'ShopSeeMe Order',
        product_category: 'Clothing',
        base_url: baseUrl,
      });

      if (!paymentResult.success) {
        // Mark order as payment failed
        await admin.from('orders').update({
          payment_status: 'failed',
          status: 'cancelled',
        }).eq('id', order.id);

        return NextResponse.json({
          error: 'Payment initiation failed',
          details: paymentResult.error,
        }, { status: 500 });
      }

      // Clear cart
      await admin.from('carts').delete().eq('id', cart.id);

      return NextResponse.json({
        data: {
          order_id: order.id,
          order_number: order.order_number,
          total_amount,
          payment_url: paymentResult.payment_url,
          is_cod: false,
        },
      });
    }

    // 16. COD order — confirm immediately
    await admin.from('orders').update({
      status: 'confirmed',
      payment_status: 'pending',
    }).eq('id', order.id);

    // Clear cart
    await admin.from('carts').delete().eq('id', cart.id);

    return NextResponse.json({
      data: {
        order_id: order.id,
        order_number: order.order_number,
        total_amount,
        is_cod: true,
      },
    });

  } catch (error) {
    console.error('Order creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// GET /api/orders — list user's orders
export async function GET(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const per_page = parseInt(url.searchParams.get('per_page') || '10');
    const status = url.searchParams.get('status');

    let query = supabase
      .from('orders')
      .select(`
        id, order_number, status, payment_status, payment_method,
        total_amount, created_at, is_cod, tracking_number,
        items:order_items(
          id, product_name, quantity, unit_price, image_url,
          variant_info
        )
      `, { count: 'exact' })
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range((page - 1) * per_page, page * per_page - 1);

    if (status) query = query.eq('status', status);

    const { data, error, count } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({
      data,
      total: count ?? 0,
      page,
      per_page,
      total_pages: Math.ceil((count ?? 0) / per_page),
    });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
