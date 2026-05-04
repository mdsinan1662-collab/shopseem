// src/app/flash-sales/page.tsx
import { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';
import FlashSalesClient from '@/components/product/FlashSalesClient';

export const metadata: Metadata = {
  title: 'Flash Sales — Limited Time Deals | ShopSeeMe',
  description: 'Shop time-limited flash sale deals on clothing. Huge discounts for a limited time only!',
};

export const revalidate = 60;

export default async function FlashSalesPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  const admin = createAdminClient();
  const now   = new Date().toISOString();

  const { data: flashSales } = await admin
    .from('flash_sales')
    .select(`
      id, name, discount_type, discount_value, starts_at, ends_at,
      products:flash_sale_products(
        id, max_qty, sold_qty,
        product:products(
          id, name_en, name_bn, slug, base_price, sale_price, badges, avg_rating, review_count,
          media:product_media(url, is_primary, type),
          variants:product_variants(id, size, color, color_hex, inventory:inventory(quantity, reserved))
        )
      )
    `)
    .eq('is_active', true)
    .lte('starts_at', now)
    .gt('ends_at', now)
    .order('ends_at', { ascending: true });

  return (
    <>
      <Navbar user={user} />
      <FlashSalesClient flashSales={flashSales ?? []} />
    </>
  );
}
