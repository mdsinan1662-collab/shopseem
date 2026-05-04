// src/app/checkout/failed/page.tsx
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const metadata = { title: 'Payment Failed | ShopSeeMe' };

export default async function CheckoutFailed({
  searchParams,
}: {
  searchParams: { reason?: string; order_id?: string };
}) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  const reasons: Record<string, string> = {
    invalid_status:    'Payment was not completed successfully.',
    validation_failed: 'We could not verify your payment. Please contact support.',
    amount_mismatch:   'Payment amount mismatch detected. Please contact support.',
    order_not_found:   'Order not found. Please try again.',
    server_error:      'A technical error occurred. Please try again.',
    cancelled:         'Payment was cancelled.',
  };
  const message = reasons[searchParams.reason ?? ''] ?? 'Your payment was not completed.';

  return (
    <>
      <Navbar user={user} />
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="text-center max-w-md space-y-6 card p-10">
          <div className="text-6xl">❌</div>
          <div className="space-y-2">
            <h1 className="font-display font-bold text-2xl text-[var(--brand-primary)]">Payment Failed</h1>
            <p className="text-[var(--brand-ink-muted)]">{message}</p>
            {searchParams.order_id && (
              <p className="text-sm text-[var(--brand-ink-faint)] font-mono">
                Order: {searchParams.order_id}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-3">
            {searchParams.order_id && (
              <Link href={`/orders/${searchParams.order_id}`} className="btn-primary w-full rounded-2xl py-3.5">
                View Order & Try Again
              </Link>
            )}
            <Link href="/checkout" className="btn-secondary w-full rounded-2xl py-3.5">
              Return to Checkout
            </Link>
            <a
              href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '880'}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-[var(--brand-primary)] hover:underline"
            >
              💬 Contact Support via WhatsApp
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
