// src/app/returns/page.tsx
import { Metadata } from 'next';
import Link from 'next/link';

import { StaticPageLayout } from '@/components/layout/StaticPageLayout';

export const metadata: Metadata = {
  title: 'Return & Refund Policy | ShopSeeMe',
  description: 'ShopSeeMe 30-day return policy. Learn how to return items and get your refund.',
};

export default async function ReturnPolicyPage() {
  return (
    <StaticPageLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="text-center">
        <h1 className="font-display font-black text-4xl">Return & Refund Policy</h1>
        <p className="text-[var(--brand-ink-muted)] mt-2">30-day returns. No questions asked on eligible items.</p>
      </div>

      {/* Quick summary */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { icon: '📅', title: '30 Days',         desc: 'Return window from delivery date' },
          { icon: '💸', title: '7–10 Days',        desc: 'Refund processing time' },
          { icon: '🔄', title: 'Free Exchange',    desc: 'Size/color exchanges are free' },
        ].map(s => (
          <div key={s.title} className="card p-5 text-center space-y-2">
            <div className="text-3xl">{s.icon}</div>
            <p className="font-bold">{s.title}</p>
            <p className="text-xs text-[var(--brand-ink-muted)]">{s.desc}</p>
          </div>
        ))}
      </div>

      {[
        {
          title: 'Eligible Items',
          body: `Items are eligible for return if they are: unworn and unwashed, with original tags attached, in original packaging, returned within 30 days of delivery.`,
          type: 'success',
        },
        {
          title: 'Non-Returnable Items',
          body: `The following items cannot be returned: undergarments and swimwear (for hygiene reasons), customized or personalized items, sale items marked "Final Sale", items without original tags, items showing signs of wear, washing, or alteration.`,
          type: 'warning',
        },
      ].map(s => (
        <div key={s.title} className={`card p-5 space-y-2 ${s.type === 'success' ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
          <h2 className="font-bold text-lg">{s.type === 'success' ? '✅' : '⚠️'} {s.title}</h2>
          <p className="text-sm leading-relaxed">{s.body}</p>
        </div>
      ))}

      <div className="space-y-4">
        <h2 className="font-bold text-2xl">How to Return</h2>
        <div className="space-y-3">
          {[
            { step: '1', title: 'Initiate Return', desc: 'Go to My Account → Orders → Select order → "Request Return". Or contact us on WhatsApp.' },
            { step: '2', title: 'Get Approval',    desc: 'Our team reviews your request within 24 hours and approves eligible returns.' },
            { step: '3', title: 'Package Items',   desc: 'Pack items securely in original packaging with all tags. Our courier will collect from your address.' },
            { step: '4', title: 'Receive Refund',  desc: 'Once we receive and inspect the item, we process your refund within 7–10 business days.' },
          ].map(s => (
            <div key={s.step} className="flex gap-4 items-start">
              <div className="w-8 h-8 bg-[var(--brand-primary)] text-white rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0">
                {s.step}
              </div>
              <div>
                <p className="font-semibold text-sm">{s.title}</p>
                <p className="text-sm text-[var(--brand-ink-muted)]">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="font-bold text-2xl">Refund Methods</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[var(--brand-bg)] border-b border-[var(--brand-border)]">
                <th className="p-3 text-left font-semibold">Original Payment</th>
                <th className="p-3 text-left font-semibold">Refund Method</th>
                <th className="p-3 text-left font-semibold">Timeline</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['SSLCommerz / Card',   'Original card/account', '5–7 business days'],
                ['bKash / Nagad',       'Original mobile wallet', '3–5 business days'],
                ['Cash on Delivery',    'bKash / Bank Transfer', '7–10 business days'],
              ].map(([payment, refund, time]) => (
                <tr key={payment} className="border-b border-[var(--brand-border)]">
                  <td className="p-3">{payment}</td>
                  <td className="p-3 text-[var(--brand-ink-muted)]">{refund}</td>
                  <td className="p-3 text-[var(--brand-secondary)]">{time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card p-6 text-center space-y-3">
        <h3 className="font-bold">Ready to return?</h3>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link href="/account?tab=orders" className="btn-primary px-6 py-3 rounded-xl text-sm">
            Go to My Orders
          </Link>
          <a href="https://wa.me/8801700000000?text=I want to return an order"
            target="_blank" rel="noopener noreferrer"
            className="btn-secondary px-6 py-3 rounded-xl text-sm">
            💬 WhatsApp Support
          </a>
        </div>
      </div>
    </div>
    </StaticPageLayout>
  );
}
