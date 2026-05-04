// src/app/api/orders/[id]/reorder/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = createAdminClient();

  // Get original order items
  const { data: orderItems } = await admin
    .from('order_items')
    .select('product_id, variant_id, quantity')
    .eq('order_id', params.id);

  if (!orderItems || orderItems.length === 0) {
    return NextResponse.json({ error: 'Order items not found' }, { status: 404 });
  }

  // Get or create cart
  let { data: cart } = await admin
    .from('carts')
    .select('id')
    .eq('user_id', user.id)
    .single();

  if (!cart) {
    const { data: newCart } = await admin
      .from('carts')
      .insert({ user_id: user.id })
      .select('id')
      .single();
    cart = newCart;
  }

  if (!cart) return NextResponse.json({ error: 'Failed to create cart' }, { status: 500 });

  // Add items to cart (upsert)
  const addedItems: string[] = [];
  const unavailable: string[] = [];

  for (const item of orderItems) {
    // Check stock
    const { data: inv } = await admin
      .from('inventory')
      .select('quantity, reserved')
      .eq('variant_id', item.variant_id || item.product_id)
      .single();

    const available = inv ? inv.quantity - inv.reserved : 0;

    if (available <= 0) {
      unavailable.push(item.product_id);
      continue;
    }

    const { error } = await admin.from('cart_items').upsert({
      cart_id:    cart.id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity:   Math.min(item.quantity, available),
    }, { onConflict: 'cart_id,product_id,variant_id' });

    if (!error) addedItems.push(item.product_id);
  }

  return NextResponse.json({
    data: {
      added:       addedItems.length,
      unavailable: unavailable.length,
      cart_id:     cart.id,
    },
    message: unavailable.length > 0
      ? `${addedItems.length} items added to cart. ${unavailable.length} items are out of stock.`
      : `${addedItems.length} items added to cart successfully!`,
  });
}
