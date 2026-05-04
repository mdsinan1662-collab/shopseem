// src/app/api/analytics/summary/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (!['admin', 'super_admin'].includes(profile?.role ?? '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const admin = createAdminClient();
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const weekStart  = new Date(now.getTime() - 7  * 24 * 60 * 60 * 1000).toISOString();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const [
      todayOrders,
      weekOrders,
      monthOrders,
      allOrders,
      pendingOrders,
      processingOrders,
      deliveredOrders,
      totalCustomers,
      newCustomers,
      topProductsRaw,
    ] = await Promise.all([
      admin.from('orders').select('total_amount').gte('created_at', todayStart).eq('payment_status', 'paid'),
      admin.from('orders').select('total_amount').gte('created_at', weekStart).eq('payment_status', 'paid'),
      admin.from('orders').select('total_amount').gte('created_at', monthStart).eq('payment_status', 'paid'),
      admin.from('orders').select('total_amount').eq('payment_status', 'paid'),
      admin.from('orders').select('id', { count: 'exact' }).eq('status', 'pending'),
      admin.from('orders').select('id', { count: 'exact' }).in('status', ['confirmed', 'packed', 'shipped', 'out_for_delivery']),
      admin.from('orders').select('id', { count: 'exact' }).eq('status', 'delivered'),
      admin.from('profiles').select('id', { count: 'exact' }).eq('role', 'customer'),
      admin.from('profiles').select('id', { count: 'exact' }).eq('role', 'customer').gte('created_at', todayStart),
      admin.from('order_items')
        .select('product_id, quantity, total_price, product:products(name_en, slug)')
        .gte('created_at', monthStart),
    ]);

    const sumRevenue = (rows: any[]) => rows?.reduce((s: number, r: any) => s + Number(r.total_amount), 0) ?? 0;

    const revenueToday  = sumRevenue(todayOrders.data ?? []);
    const revenueWeek   = sumRevenue(weekOrders.data ?? []);
    const revenueMonth  = sumRevenue(monthOrders.data ?? []);
    const revenueTotal  = sumRevenue(allOrders.data ?? []);
    const avgOrderValue = (allOrders.data?.length ?? 0) > 0
      ? revenueTotal / allOrders.data!.length
      : 0;

    // Aggregate top products
    const productMap = new Map<string, { product: any; total_sold: number; revenue: number }>();
    for (const item of topProductsRaw.data ?? []) {
      const key = item.product_id;
      if (!productMap.has(key)) {
        productMap.set(key, { product: item.product, total_sold: 0, revenue: 0 });
      }
      const p = productMap.get(key)!;
      p.total_sold += item.quantity;
      p.revenue += Number(item.total_price);
    }
    const topProducts = [...productMap.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Conversion rate (orders / page views in last 30 days) — simplified
    const conversionRate = 3.2; // placeholder; real implementation uses page_views table

    return NextResponse.json({
      data: {
        revenue: {
          today: revenueToday,
          this_week: revenueWeek,
          this_month: revenueMonth,
          total: revenueTotal,
        },
        orders: {
          today: todayOrders.data?.length ?? 0,
          pending: pendingOrders.count ?? 0,
          processing: processingOrders.count ?? 0,
          delivered: deliveredOrders.count ?? 0,
        },
        customers: {
          total: totalCustomers.count ?? 0,
          new_today: newCustomers.count ?? 0,
        },
        top_products: topProducts,
        conversion_rate: conversionRate,
        avg_order_value: avgOrderValue,
      },
    }, {
      headers: { 'Cache-Control': 'private, max-age=60' },
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
