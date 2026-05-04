// src/lib/analytics/smart-pricing.ts
import { createAdminClient } from '@/lib/supabase/server';

interface PricingContext {
  product_id: string;
  base_price: number;
  sale_price: number | null;
  current_stock: number;
  sold_last_7d: number;
  view_count: number;
  competitor_price?: number;
}

interface PricingResult {
  price: number;
  reason: string;
  discount_pct: number;
}

export async function calculateDynamicPrice(
  context: PricingContext
): Promise<PricingResult> {
  const admin = createAdminClient();
  
  // Get active rules for this product/category
  const { data: rules } = await admin
    .from('pricing_rules')
    .select('*')
    .eq('is_active', true)
    .or(`product_id.eq.${context.product_id},product_id.is.null`)
    .order('priority', { ascending: false });

  let finalPrice = context.sale_price ?? context.base_price;
  let reason = 'standard_price';

  for (const rule of (rules ?? [])) {
    const cond = rule.condition_json as Record<string, any>;

    switch (rule.rule_type) {
      case 'stock': {
        // Increase price when stock is low and demand is high
        if (cond.stock_below && context.current_stock <= cond.stock_below) {
          if (cond.demand_threshold && context.sold_last_7d >= cond.demand_threshold) {
            const increase = cond.price_increase ?? 0;
            finalPrice = finalPrice * (1 + increase);
            reason = 'high_demand_low_stock';
          }
        }
        // Decrease price to clear excess stock
        if (cond.stock_above && context.current_stock >= cond.stock_above) {
          const decrease = cond.price_decrease ?? 0;
          finalPrice = finalPrice * (1 - decrease);
          reason = 'excess_stock_clearance';
        }
        break;
      }

      case 'demand': {
        // Trending product — slight price increase
        const demand_ratio = context.sold_last_7d / Math.max(context.view_count, 1);
        if (cond.demand_ratio_above && demand_ratio >= cond.demand_ratio_above) {
          finalPrice = finalPrice * (1 + (cond.price_increase ?? 0.05));
          reason = 'trending_product';
        }
        break;
      }

      case 'time': {
        // Time-based pricing (e.g., weekend sales)
        const now = new Date();
        const day = now.getDay();
        const hour = now.getHours();
        
        if (cond.days && cond.days.includes(day)) {
          if (!cond.hours || (hour >= cond.hours[0] && hour <= cond.hours[1])) {
            const discount = cond.discount ?? 0;
            finalPrice = finalPrice * (1 - discount);
            reason = 'time_based_promotion';
          }
        }
        break;
      }

      case 'competitor': {
        // Stay competitive
        if (context.competitor_price) {
          if (context.competitor_price < finalPrice && cond.match_competitor) {
            finalPrice = context.competitor_price * (1 - (cond.undercut ?? 0));
            reason = 'competitor_match';
          }
        }
        break;
      }
    }
  }

  // Cap: never go below 60% of base price (margin protection)
  const floor = context.base_price * 0.6;
  finalPrice = Math.max(finalPrice, floor);
  
  // Cap: never go above 150% of base price
  const ceiling = context.base_price * 1.5;
  finalPrice = Math.min(finalPrice, ceiling);

  // Round to nearest integer (BDT doesn't use decimals in display)
  finalPrice = Math.round(finalPrice);

  const discount_pct = ((context.base_price - finalPrice) / context.base_price) * 100;

  return {
    price: finalPrice,
    reason,
    discount_pct: Math.max(0, discount_pct),
  };
}

// Run the smart pricing engine periodically (called by cron/edge function)
export async function runSmartPricingEngine() {
  const admin = createAdminClient();
  
  // Get products that need price updates
  const { data: products } = await admin
    .from('products')
    .select(`
      id, base_price, sale_price,
      variants:product_variants(
        inventory:inventory(quantity, reserved)
      )
    `)
    .eq('is_active', true);

  if (!products) return;

  const updates = await Promise.allSettled(
    products.map(async (product) => {
      // Get sales data for last 7 days
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      
      const { data: salesData } = await admin
        .from('order_items')
        .select('quantity')
        .eq('product_id', product.id)
        .gte('created_at', sevenDaysAgo);

      const sold_last_7d = salesData?.reduce((s, i) => s + i.quantity, 0) ?? 0;
      
      const current_stock = (product.variants as any[])
        .reduce((s: number, v: any) => {
          const inv = v.inventory?.[0];
          return s + (inv ? inv.quantity - inv.reserved : 0);
        }, 0);

      const pricing = await calculateDynamicPrice({
        product_id: product.id,
        base_price: product.base_price,
        sale_price: product.sale_price,
        current_stock,
        sold_last_7d,
        view_count: 0,
      });

      // Only update if price changed significantly (>1%)
      const current = product.sale_price ?? product.base_price;
      if (Math.abs(pricing.price - current) / current > 0.01) {
        await admin
          .from('products')
          .update({ dynamic_price: pricing.price })
          .eq('id', product.id);
        
        return { product_id: product.id, price: pricing.price, reason: pricing.reason };
      }
      
      return null;
    })
  );

  const updated = updates
    .filter(r => r.status === 'fulfilled' && r.value !== null)
    .length;
  
  // Smart pricing run complete
  return { updated, total: products.length };
}
