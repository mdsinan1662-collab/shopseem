// src/app/shipping/page.tsx
import { Metadata } from 'next';

import { StaticPageLayout } from '@/components/layout/StaticPageLayout';

export const metadata: Metadata = {
  title: 'Shipping Information | ShopSeeMe',
  description: 'Learn about ShopSeeMe delivery zones, costs, and estimated times across Bangladesh.',
};

const ZONES = [
  { name: 'Dhaka City',       districts: 'Dhaka metropolitan area',           fee: '৳60',   free: '৳1,000', days: '1–2 working days' },
  { name: 'Chittagong City',  districts: 'Chittagong metropolitan area',      fee: '৳80',   free: '৳1,200', days: '1–2 working days' },
  { name: 'Major Cities',     districts: 'Sylhet, Rajshahi, Khulna, Barisal, Mymensingh, Rangpur, Comilla', fee: '৳100', free: '৳1,500', days: '2–4 working days' },
  { name: 'Rest of Bangladesh', districts: 'All other districts and upazilas', fee: '৳120', free: '৳2,000', days: '3–6 working days' },
];

export default async function ShippingPage() {
  return (
    <StaticPageLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="text-center">
        <h1 className="font-display font-black text-4xl">Shipping Information</h1>
        <p className="text-[var(--brand-ink-muted)] mt-2">Fast, reliable delivery across all 64 districts of Bangladesh</p>
      </div>

      {/* Zone table */}
      <div>
        <h2 className="font-bold text-2xl mb-4">🚚 Delivery Zones & Rates</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[var(--brand-ink)] text-white">
                {['Zone', 'Areas Covered', 'Delivery Fee', 'Free Shipping', 'Estimated Time'].map(h => (
                  <th key={h} className="p-4 text-left font-semibold text-sm">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ZONES.map((zone, i) => (
                <tr key={zone.name} className={`border-b border-[var(--brand-border)] ${i % 2 === 0 ? '' : 'bg-[var(--brand-bg)]'}`}>
                  <td className="p-4 font-bold">{zone.name}</td>
                  <td className="p-4 text-[var(--brand-ink-muted)] text-xs">{zone.districts}</td>
                  <td className="p-4 font-semibold text-[var(--brand-primary)]">{zone.fee}</td>
                  <td className="p-4 text-[var(--brand-secondary)] font-medium">Above {zone.free}</td>
                  <td className="p-4 text-[var(--brand-ink-muted)]">{zone.days}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[var(--brand-ink-faint)] mt-2">
          * Working days are Sunday–Thursday. Delivery times are estimates and may vary during peak seasons, Eid, or adverse weather.
        </p>
      </div>

      {/* How it works */}
      <div>
        <h2 className="font-bold text-2xl mb-5">📦 How Shipping Works</h2>
        <div className="grid sm:grid-cols-4 gap-4">
          {[
            { step: '1', icon: '🛒', title: 'Place Order',    desc: 'Select your items and complete checkout' },
            { step: '2', icon: '✅', title: 'Confirmed',      desc: 'We confirm and process your order within 2 hours' },
            { step: '3', icon: '📦', title: 'Packed & Shipped', desc: 'Your order is carefully packed and handed to our courier' },
            { step: '4', icon: '🎉', title: 'Delivered',      desc: 'Receive your order at your doorstep' },
          ].map(s => (
            <div key={s.step} className="text-center space-y-2">
              <div className="w-12 h-12 bg-[var(--brand-primary-light)] rounded-full flex items-center justify-center text-2xl mx-auto">
                {s.icon}
              </div>
              <p className="font-bold text-sm">{s.title}</p>
              <p className="text-xs text-[var(--brand-ink-muted)]">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* FAQs */}
      <div className="space-y-3">
        <h2 className="font-bold text-2xl mb-4">❓ Shipping FAQs</h2>
        {[
          { q: 'Can I track my order?', a: 'Yes! Once your order is shipped, you\'ll receive a tracking number via email and SMS. You can also track in real-time from your order page on our website.' },
          { q: 'Do you deliver on weekends?', a: 'Deliveries are made Sunday through Thursday. We do not deliver on Fridays, Saturdays, or national holidays.' },
          { q: 'What if I\'m not home during delivery?', a: 'Our courier will attempt delivery twice. If both attempts fail, the package will be held at the nearest hub for 3 days before being returned to us.' },
          { q: 'Can I change my delivery address?', a: 'Yes, you can update your address within 1 hour of placing the order by contacting our support team on WhatsApp.' },
          { q: 'Is COD (Cash on Delivery) available?', a: 'Yes! COD is available across Bangladesh. An additional ৳30 fee may apply for some remote areas.' },
        ].map(({ q, a }) => (
          <div key={q} className="card p-5 space-y-2">
            <p className="font-semibold text-sm">Q: {q}</p>
            <p className="text-sm text-[var(--brand-ink-muted)]">A: {a}</p>
          </div>
        ))}
      </div>
    </div>
    </StaticPageLayout>
  );
}
