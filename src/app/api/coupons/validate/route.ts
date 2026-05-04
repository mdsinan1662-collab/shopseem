// src/app/api/coupons/validate/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const admin = createAdminClient();
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { code, order_amount = 0 } = await req.json();

    if (!code) return NextResponse.json({ data: { valid: false, error: 'Code required' } });

    const { data: result } = await admin.rpc('validate_coupon', {
      p_code: code.toUpperCase().trim(),
      p_user_id: user?.id ?? '00000000-0000-0000-0000-000000000000',
      p_order_amount: order_amount,
    });

    if (result?.valid && order_amount > 0) {
      let discount = 0;
      if (result.type === 'percentage') {
        discount = (order_amount * result.value) / 100;
        if (result.max_cap) discount = Math.min(discount, result.max_cap);
      } else if (result.type === 'fixed') {
        discount = Math.min(result.value, order_amount);
      } else if (result.type === 'free_shipping') {
        discount = 0; // handled at checkout
      }
      result.discount_amount = Math.round(discount * 100) / 100;
    }

    return NextResponse.json({ data: result });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
