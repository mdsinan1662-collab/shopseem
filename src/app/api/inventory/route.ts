// src/app/api/inventory/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

// GET /api/inventory — List inventory with low stock alerts
export async function GET(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const admin = createAdminClient();
    const url = new URL(req.url);
    const low_stock = url.searchParams.get('low_stock') === 'true';
    const product_id = url.searchParams.get('product_id');

    let query = admin
      .from('inventory')
      .select(`
        id, quantity, reserved, reorder_point, reorder_qty, last_restocked,
        variant:product_variants(
          id, sku, size, color,
          product:products(id, name_en, slug)
        )
      `)
      .order('quantity', { ascending: true });

    if (low_stock) {
      // quantity - reserved <= reorder_point
      query = query.filter('quantity', 'lte', 'reorder_point');
    }

    if (product_id) {
      query = query.eq('variant.product_id', product_id);
    }

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const enriched = (data ?? []).map(inv => ({
      ...inv,
      available: inv.quantity - inv.reserved,
      is_low_stock: (inv.quantity - inv.reserved) <= inv.reorder_point,
      is_out_of_stock: (inv.quantity - inv.reserved) <= 0,
    }));

    return NextResponse.json({ data: enriched });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/inventory — Update stock (admin/warehouse)
export async function PATCH(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const admin = createAdminClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { variant_id, quantity, reason = 'manual_adjustment' } = await req.json();
    if (!variant_id || quantity === undefined) {
      return NextResponse.json({ error: 'variant_id and quantity required' }, { status: 400 });
    }

    const { data: current } = await admin
      .from('inventory')
      .select('quantity')
      .eq('variant_id', variant_id)
      .single();

    const change = quantity - (current?.quantity ?? 0);

    const { data, error } = await admin
      .from('inventory')
      .update({
        quantity,
        last_restocked: change > 0 ? new Date().toISOString() : undefined,
        updated_at: new Date().toISOString(),
      })
      .eq('variant_id', variant_id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Log the change
    await admin.from('inventory_log').insert({
      variant_id,
      change,
      reason,
      created_by: user.id,
    });

    // If restocked, trigger restock alerts
    if (change > 0) {
      const { data: alerts } = await admin
        .from('restock_alerts')
        .select('id, email, user_id')
        .eq('variant_id', variant_id)
        .eq('notified', false);

      if (alerts && alerts.length > 0) {
        // Trigger emails (would call email service in production)
        await admin
          .from('restock_alerts')
          .update({ notified: true, notified_at: new Date().toISOString() })
          .eq('variant_id', variant_id)
          .eq('notified', false);

        // Create notifications for registered users
        const userAlerts = alerts.filter(a => a.user_id);
        if (userAlerts.length > 0) {
          const { data: variant } = await admin
            .from('product_variants')
            .select('product:products(name_en)')
            .eq('id', variant_id)
            .single();

          await admin.from('notifications').insert(
            userAlerts.map(a => ({
              user_id: a.user_id,
              type: 'restock',
              title: 'Back in Stock! 🎉',
              body: `${(variant as any)?.product?.name_en} is back in stock!`,
              data: { variant_id },
            }))
          );
        }
      }
    }

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/inventory/bulk — Bulk update
export async function POST(req: NextRequest) {
  try {
    const admin = createAdminClient();
    const { updates } = await req.json();
    // updates: Array<{ variant_id: string, quantity: number, reason: string }>
    
    if (!Array.isArray(updates)) {
      return NextResponse.json({ error: 'updates array required' }, { status: 400 });
    }

    const results = await Promise.allSettled(
      updates.map(async ({ variant_id, quantity, reason }) => {
        const { data: current } = await admin
          .from('inventory')
          .select('quantity')
          .eq('variant_id', variant_id)
          .single();

        const change = quantity - (current?.quantity ?? 0);
        
        await admin.from('inventory').upsert({
          variant_id,
          quantity,
          updated_at: new Date().toISOString(),
        });

        await admin.from('inventory_log').insert({
          variant_id,
          change,
          reason: reason || 'bulk_update',
        });

        return { variant_id, quantity, change };
      })
    );

    const succeeded = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    return NextResponse.json({
      data: { succeeded, failed, total: updates.length },
    });
  } catch (error) {
    return NextResponse.json({ error: 'Bulk update failed' }, { status: 500 });
  }
}
