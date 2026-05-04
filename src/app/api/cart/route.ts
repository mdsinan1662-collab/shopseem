// src/app/api/cart/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';
import { v4 as uuidv4 } from 'uuid';

const CART_SESSION_COOKIE = 'ssm_cart_session';

async function getOrCreateCart(
  supabase: ReturnType<typeof createAdminClient>,
  userId: string | null,
  sessionId: string | null
) {
  if (userId) {
    const { data: cart } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', userId)
      .single();
    
    if (cart) return cart.id;
    
    const { data: newCart } = await supabase
      .from('carts')
      .insert({ user_id: userId })
      .select('id')
      .single();
    
    return newCart?.id;
  }
  
  if (sessionId) {
    const { data: cart } = await supabase
      .from('carts')
      .select('id')
      .eq('session_id', sessionId)
      .single();
    
    if (cart) return cart.id;
    
    const { data: newCart } = await supabase
      .from('carts')
      .insert({ session_id: sessionId })
      .select('id')
      .single();
    
    return newCart?.id;
  }
  
  return null;
}

// GET /api/cart
export async function GET(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const admin = createAdminClient();
    const cookieStore = await cookies();
    
    const { data: { user } } = await supabase.auth.getUser();
    const sessionId = cookieStore.get(CART_SESSION_COOKIE)?.value;

    let query = admin
      .from('carts')
      .select(`
        id, coupon_id,
        coupon:coupons(id, code, type, value, description),
        items:cart_items(
          id, quantity, saved_for_later, added_at,
          product:products(
            id, name_en, slug, base_price, sale_price, dynamic_price,
            currency, is_active,
            media:product_media(url, is_primary, type)
          ),
          variant:product_variants(
            id, sku, size, color, color_hex, price_offset,
            inventory:inventory(quantity, reserved)
          )
        )
      `);

    if (user) {
      query = query.eq('user_id', user.id);
    } else if (sessionId) {
      query = query.eq('session_id', sessionId);
    } else {
      return NextResponse.json({ data: null, items: [] });
    }

    const { data: cart } = await query.single();

    if (!cart) return NextResponse.json({ data: null, items: [] });

    // Enrich items with computed pricing
    const items = (cart.items as any[]).map(item => {
      const product = item.product;
      const variant = item.variant;
      const inv = variant?.inventory;
      
      const unit_price = 
        product.dynamic_price ?? 
        product.sale_price ?? 
        (product.base_price + (variant?.price_offset ?? 0));
      
      const available = inv ? (inv.quantity - inv.reserved) : 0;
      
      return {
        ...item,
        unit_price,
        line_total: unit_price * item.quantity,
        in_stock: available >= item.quantity,
        available,
      };
    });

    const activeItems = items.filter(i => !i.saved_for_later);
    const subtotal = activeItems.reduce((s, i) => s + i.line_total, 0);

    return NextResponse.json({
      data: {
        id: cart.id,
        coupon: cart.coupon,
        items,
        saved_items: items.filter(i => i.saved_for_later),
        summary: {
          item_count: activeItems.reduce((s, i) => s + i.quantity, 0),
          subtotal,
        },
      },
    });
  } catch (error) {
    console.error('GET cart error:', error);
    return NextResponse.json({ error: 'Failed to fetch cart' }, { status: 500 });
  }
}

// POST /api/cart — Add item
export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const admin = createAdminClient();
    const cookieStore = await cookies();
    
    const { data: { user } } = await supabase.auth.getUser();
    
    let sessionId = cookieStore.get(CART_SESSION_COOKIE)?.value;
    if (!sessionId && !user) {
      sessionId = uuidv4();
    }

    const { product_id, variant_id, quantity = 1 } = await req.json();

    if (!product_id) {
      return NextResponse.json({ error: 'product_id required' }, { status: 400 });
    }

    // Validate product exists and is active
    const { data: product } = await admin
      .from('products')
      .select('id, is_active')
      .eq('id', product_id)
      .single();

    if (!product || !product.is_active) {
      return NextResponse.json({ error: 'Product not available' }, { status: 404 });
    }

    // Check inventory
    if (variant_id) {
      const { data: inv } = await admin
        .from('inventory')
        .select('quantity, reserved')
        .eq('variant_id', variant_id)
        .single();
      
      if (!inv || (inv.quantity - inv.reserved) < quantity) {
        return NextResponse.json({ error: 'Insufficient stock' }, { status: 400 });
      }
    }

    const cartId = await getOrCreateCart(admin, user?.id ?? null, sessionId ?? null);
    if (!cartId) {
      return NextResponse.json({ error: 'Failed to create cart' }, { status: 500 });
    }

    // Upsert cart item
    const { data: existingItem } = await admin
      .from('cart_items')
      .select('id, quantity')
      .eq('cart_id', cartId)
      .eq('product_id', product_id)
      .eq('variant_id', variant_id || null)
      .single();

    let result;
    if (existingItem) {
      const { data, error } = await admin
        .from('cart_items')
        .update({ quantity: existingItem.quantity + quantity })
        .eq('id', existingItem.id)
        .select()
        .single();
      result = { data, error };
    } else {
      const { data, error } = await admin
        .from('cart_items')
        .insert({ cart_id: cartId, product_id, variant_id, quantity })
        .select()
        .single();
      result = { data, error };
    }

    if (result.error) {
      return NextResponse.json({ error: result.error.message }, { status: 500 });
    }

    const response = NextResponse.json({
      data: result.data,
      message: 'Added to cart',
    });

    // Set session cookie for guest
    if (!user && sessionId) {
      response.cookies.set(CART_SESSION_COOKIE, sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 30, // 30 days
        sameSite: 'lax',
      });
    }

    return response;
  } catch (error) {
    console.error('POST cart error:', error);
    return NextResponse.json({ error: 'Failed to add to cart' }, { status: 500 });
  }
}

// PATCH /api/cart — Update item quantity
export async function PATCH(req: NextRequest) {
  try {
    const admin = createAdminClient();
    const supabase = await createServerSupabaseClient();
    const cookieStore = await cookies();
    const { data: { user } } = await supabase.auth.getUser();
    const sessionId = cookieStore.get(CART_SESSION_COOKIE)?.value;

    const { item_id, quantity, saved_for_later } = await req.json();

    if (!item_id) return NextResponse.json({ error: 'item_id required' }, { status: 400 });

    // Verify ownership
    const { data: item } = await admin
      .from('cart_items')
      .select('id, cart_id, variant_id, product_id')
      .eq('id', item_id)
      .single();

    if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 });

    const { data: cart } = await admin
      .from('carts')
      .select('user_id, session_id')
      .eq('id', item.cart_id)
      .single();

    const isOwner = (user && cart?.user_id === user.id) ||
                    (!user && cart?.session_id === sessionId);
    
    if (!isOwner) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    if (quantity !== undefined && quantity <= 0) {
      await admin.from('cart_items').delete().eq('id', item_id);
      return NextResponse.json({ data: null, message: 'Item removed' });
    }

    const updates: Record<string, any> = {};
    if (quantity !== undefined) updates.quantity = quantity;
    if (saved_for_later !== undefined) updates.saved_for_later = saved_for_later;

    const { data, error } = await admin
      .from('cart_items')
      .update(updates)
      .eq('id', item_id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ data, message: 'Cart updated' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update cart' }, { status: 500 });
  }
}

// DELETE /api/cart — Remove item
export async function DELETE(req: NextRequest) {
  try {
    const admin = createAdminClient();
    const url = new URL(req.url);
    const item_id = url.searchParams.get('item_id');
    const clear_all = url.searchParams.get('clear_all') === 'true';

    if (clear_all) {
      const supabase = await createServerSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      
      const { data: cart } = await admin
        .from('carts')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (cart) {
        await admin.from('cart_items').delete().eq('cart_id', cart.id);
      }
      return NextResponse.json({ message: 'Cart cleared' });
    }

    if (!item_id) return NextResponse.json({ error: 'item_id required' }, { status: 400 });
    
    await admin.from('cart_items').delete().eq('id', item_id);
    return NextResponse.json({ message: 'Item removed' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to remove item' }, { status: 500 });
  }
}
