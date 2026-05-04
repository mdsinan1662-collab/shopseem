// src/app/api/returns/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const admin = createAdminClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { order_id, reason, description, media_urls, items } = await req.json();
    if (!order_id || !reason || !items?.length) {
      return NextResponse.json({ error: 'order_id, reason, and items required' }, { status: 400 });
    }

    // Verify order belongs to user and is delivered
    const { data: order } = await admin.from('orders')
      .select('id, status, user_id')
      .eq('id', order_id)
      .eq('user_id', user.id)
      .single();

    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    if (order.status !== 'delivered') {
      return NextResponse.json({ error: 'Only delivered orders can be returned' }, { status: 400 });
    }

    // Check no existing return
    const { data: existing } = await admin.from('returns')
      .select('id')
      .eq('order_id', order_id)
      .single();
    if (existing) return NextResponse.json({ error: 'Return already requested for this order' }, { status: 409 });

    const { data: ret, error } = await admin.from('returns').insert({
      order_id, user_id: user.id, reason,
      description: description ?? null,
      media_urls: media_urls ?? [],
    }).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Insert return items
    await admin.from('return_items').insert(
      items.map((i: any) => ({
        return_id: ret.id,
        order_item_id: i.order_item_id,
        quantity: i.quantity,
        reason: i.reason ?? null,
      }))
    );

    // Notify user
    await admin.from('notifications').insert({
      user_id: user.id,
      type: 'order_update',
      title: 'Return Request Received 📦',
      body: 'Your return request has been submitted and is under review.',
      data: { return_id: ret.id, order_id },
    });

    return NextResponse.json({ data: ret, message: 'Return requested successfully' }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data, error } = await supabase
      .from('returns')
      .select('*, items:return_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
