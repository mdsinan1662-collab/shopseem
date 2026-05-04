// src/app/api/cron/cleanup-carts/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

// Remove guest carts older than 30 days
export async function GET(req: NextRequest) {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '');
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const { data: oldCarts } = await admin
    .from('carts')
    .select('id')
    .is('user_id', null)
    .lt('updated_at', cutoff);

  if (oldCarts && oldCarts.length > 0) {
    const ids = oldCarts.map(c => c.id);
    await admin.from('cart_items').delete().in('cart_id', ids);
    await admin.from('carts').delete().in('id', ids);
  }

  return NextResponse.json({ message: `Cleaned ${oldCarts?.length ?? 0} stale guest carts` });
}
