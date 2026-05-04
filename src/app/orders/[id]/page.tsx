// src/app/orders/[id]/page.tsx
import { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { OrderTracking } from '@/components/order/OrderTracking';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';
import type { Order } from '@/types';

interface Props { params: { id: string }; searchParams: { placed?: string; payment?: string } }

export const metadata: Metadata = { title: 'Order Details' };

export default async function OrderDetailPage({ params, searchParams }: Props) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/auth/login?redirect=/orders/${params.id}`);

  const { data: order } = await createAdminClient()
    .from('orders')
    .select(`
      *,
      items:order_items(*),
      status_history:order_status_history(*, updated_by:profiles(full_name))
    `)
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single();

  if (!order) notFound();

  const justPlaced = searchParams.placed === 'true';
  const paymentSuccess = searchParams.payment === 'success';

  return (
    <>
      <Navbar user={user} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Success banner */}
        {(justPlaced || paymentSuccess) && (
          <div className="rounded-2xl bg-green-50 border border-green-200 p-5 flex items-start gap-4 animate-fade-in-up">
            <div className="text-3xl flex-shrink-0">🎉</div>
            <div>
              <h2 className="font-bold text-lg text-green-800">Order Placed Successfully!</h2>
              <p className="text-sm text-green-700 mt-1">
                Thank you for your order. We've sent a confirmation to your email.
                Your order <strong>{order.order_number}</strong> is being processed.
              </p>
            </div>
          </div>
        )}

        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-[var(--brand-ink-muted)]">
          <Link href="/orders" className="hover:text-[var(--brand-ink)]">My Orders</Link>
          <span>/</span>
          <span className="font-mono">{order.order_number}</span>
        </nav>

        <OrderTracking order={order as Order} lang="en" />

        {/* Actions */}
        <div className="flex flex-wrap gap-3">
          <Link href={`/invoices/${order.id}`} className="btn-secondary py-2.5 px-5 rounded-xl text-sm flex items-center gap-2">
            📄 Download Invoice
          </Link>
          {(order.status === 'pending' || order.status === 'confirmed') && (
            <button className="btn-secondary py-2.5 px-5 rounded-xl text-sm text-[var(--brand-primary)]">
              Cancel Order
            </button>
          )}
          {order.status === 'delivered' && (
            <>
              <Link href={`/returns/new?order_id=${order.id}`} className="btn-secondary py-2.5 px-5 rounded-xl text-sm">
                🔄 Request Return
              </Link>
              <button className="btn-primary py-2.5 px-5 rounded-xl text-sm">
                ↺ Reorder
              </button>
            </>
          )}
        </div>

        {/* Need help */}
        <div className="card p-5 flex items-center gap-4">
          <span className="text-3xl">💬</span>
          <div>
            <p className="font-semibold">Need help with this order?</p>
            <p className="text-sm text-[var(--brand-ink-muted)]">
              Contact us via WhatsApp or email at support@shopsee.me
            </p>
          </div>
          <a
            href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER}?text=Hi, I need help with order ${order.order_number}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary ml-auto py-2.5 px-5 rounded-xl text-sm"
          >
            💬 WhatsApp
          </a>
        </div>
      </div>
    </>
  );
}
