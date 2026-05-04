// src/app/returns/new/page.tsx
import { redirect } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';
import ReturnRequestForm from '@/components/order/ReturnRequestForm';

export const metadata = { title: 'Request Return | ShopSeeMe' };

export default async function NewReturnPage({ searchParams }: { searchParams: { order_id?: string } }) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login?redirect=/returns/new');

  let order = null;
  if (searchParams.order_id) {
    const { data } = await createAdminClient()
      .from('orders')
      .select('id, order_number, status, items:order_items(id, product_name, quantity, image_url, variant_info)')
      .eq('id', searchParams.order_id)
      .eq('user_id', user.id)
      .eq('status', 'delivered')
      .single();
    order = data;
  }

  return (
    <>
      <Navbar user={user} />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        <h1 className="font-display font-bold text-2xl mb-8">Request a Return</h1>
        {!order ? (
          <div className="card p-10 text-center">
            <p className="text-4xl mb-4">📦</p>
            <p className="font-semibold text-lg">No eligible order found</p>
            <p className="text-[var(--brand-ink-muted)] mt-2">
              Returns are only available for delivered orders. Please check your order status.
            </p>
            <a href="/orders" className="btn-primary mt-6 inline-flex">View My Orders</a>
          </div>
        ) : (
          <ReturnRequestForm order={order} />
        )}
      </div>
    </>
  );
}
