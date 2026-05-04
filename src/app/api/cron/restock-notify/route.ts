// src/app/api/cron/restock-notify/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { sendRestockAlertEmail } from '@/lib/email';

export async function GET(req: NextRequest) {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '');
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();

  // Find variants that are back in stock with pending alerts
  const { data: alerts } = await admin
    .from('restock_alerts')
    .select(`
      id, email, user_id,
      variant:product_variants(
        id, size, color,
        product:products(name_en, slug)
      )
    `)
    .eq('notified', false);

  if (!alerts || alerts.length === 0) {
    return NextResponse.json({ message: 'No pending alerts', sent: 0 });
  }

  let sent = 0;
  const processed: string[] = [];

  for (const alert of alerts) {
    const variant  = alert.variant as any;
    const product  = variant?.product;
    if (!product) continue;

    // Check if actually in stock now
    const { data: inv } = await admin
      .from('inventory')
      .select('quantity, reserved')
      .eq('variant_id', variant.id)
      .single();

    if (!inv || (inv.quantity - inv.reserved) <= 0) continue;

    const variantInfo = [variant.color, variant.size].filter(Boolean).join(' / ');
    const ok = await sendRestockAlertEmail({
      to:           alert.email,
      product_name: product.name_en,
      product_slug: product.slug,
      variant_info: variantInfo || undefined,
    });

    if (ok) {
      processed.push(alert.id);
      sent++;

      // Also create in-app notification if registered user
      if (alert.user_id) {
        await admin.from('notifications').insert({
          user_id: alert.user_id,
          type:    'restock',
          title:   `${product.name_en} is back in stock! 🎉`,
          body:    variantInfo ? `Size/Color: ${variantInfo}` : 'Limited quantities available.',
          data:    { product_slug: product.slug, variant_id: variant.id },
        });
      }
    }
  }

  // Mark as notified
  if (processed.length > 0) {
    await admin
      .from('restock_alerts')
      .update({ notified: true, notified_at: new Date().toISOString() })
      .in('id', processed);
  }

  return NextResponse.json({ message: 'Restock alerts sent', sent, total: alerts.length });
}
