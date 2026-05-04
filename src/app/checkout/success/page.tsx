// src/app/checkout/success/page.tsx
import Link from 'next/link';
import { Metadata } from 'next';
import { Navbar } from '@/components/layout/Navbar';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Order Placed! | ShopSeeMe' };

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: { order_id?: string };
}) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <>
      <Navbar user={user} />
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center space-y-6 animate-fade-in-up">
          {/* Success animation */}
          <div className="relative w-24 h-24 mx-auto">
            <div className="w-24 h-24 rounded-full bg-green-100 flex items-center justify-center text-5xl">
              🎉
            </div>
            <div className="absolute inset-0 rounded-full animate-ping bg-green-200 opacity-50" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display font-black text-3xl text-[var(--brand-ink)]">
              Order Placed!
            </h1>
            <p className="text-[var(--brand-ink-muted)]">
              Thank you for shopping with ShopSeeMe. We've received your order and will process it shortly.
            </p>
          </div>

          {searchParams.order_id && (
            <div className="card p-4 bg-[var(--brand-border)]">
              <p className="text-xs text-[var(--brand-ink-muted)] mb-1">Order ID</p>
              <p className="font-mono font-bold text-sm">{searchParams.order_id}</p>
            </div>
          )}

          <div className="card p-5 space-y-3 text-left">
            <h3 className="font-semibold text-sm">What happens next?</h3>
            <div className="space-y-2.5">
              {[
                { icon: '📧', text: "You'll receive a confirmation email shortly" },
                { icon: '✅', text: 'We\'ll confirm and pack your order within 2 hours' },
                { icon: '🚚', text: 'Your order will be shipped and you\'ll get a tracking link' },
                { icon: '📦', text: 'Delivered to your door within the estimated timeframe' },
              ].map((step, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="text-lg flex-shrink-0">{step.icon}</span>
                  <p className="text-sm text-[var(--brand-ink-muted)]">{step.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {searchParams.order_id && (
              <Link href={`/orders/${searchParams.order_id}`}
                className="btn-primary flex-1 py-3.5 rounded-2xl">
                Track My Order
              </Link>
            )}
            <Link href="/products" className="btn-secondary flex-1 py-3.5 rounded-2xl">
              Continue Shopping
            </Link>
          </div>

          {/* WhatsApp support */}
          <a
            href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '880'}?text=Hi, I just placed an order${searchParams.order_id ? ` (${searchParams.order_id})` : ''} and have a question.`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 text-sm text-[var(--brand-ink-muted)] hover:text-[var(--brand-ink)] transition-colors"
          >
            <span className="text-xl">💬</span>
            Need help? Chat with us on WhatsApp
          </a>
        </div>
      </div>
    </>
  );
}
