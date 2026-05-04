// src/app/api/restock/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const admin = createAdminClient();
    const { variant_id, email } = await req.json();
    if (!variant_id || !email) {
      return NextResponse.json({ error: 'variant_id and email required' }, { status: 400 });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 });
    }

    // Check variant exists
    const { data: variant } = await admin
      .from('product_variants').select('id, product:products(name_en)').eq('id', variant_id).single();
    if (!variant) return NextResponse.json({ error: 'Variant not found' }, { status: 404 });

    // Check current stock - if in stock, no need to subscribe
    const { data: inv } = await admin.from('inventory').select('quantity, reserved').eq('variant_id', variant_id).single();
    if (inv && (inv.quantity - inv.reserved) > 0) {
      return NextResponse.json({ message: 'This item is currently in stock!' });
    }

    const { data, error } = await admin.from('restock_alerts').upsert(
      { variant_id, email, notified: false },
      { onConflict: 'variant_id,email' }
    ).select().single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({
      data,
      message: `We'll notify you at ${email} when this item is back in stock!`,
    });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = createAdminClient();
  const url = new URL(req.url);
  const variant_id = url.searchParams.get('variant_id');
  const email = url.searchParams.get('email');
  if (!variant_id || !email) return NextResponse.json({ error: 'variant_id and email required' }, { status: 400 });

  await admin.from('restock_alerts').delete().eq('variant_id', variant_id).eq('email', email);
  return NextResponse.json({ message: 'Unsubscribed from restock alerts' });
}
