// src/app/about/page.tsx
import { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'About ShopSeeMe',
  description: 'Learn about ShopSeeMe — Bangladesh\'s favorite online fashion destination.',
};

export default async function AboutPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <>
      <Navbar user={user} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-16">
        {/* Hero */}
        <div className="text-center space-y-4">
          <h1 className="font-display font-black text-4xl sm:text-5xl text-[var(--brand-ink)]">
            About <span className="text-[var(--brand-primary)]">ShopSeeMe</span>
          </h1>
          <p className="text-lg text-[var(--brand-ink-muted)] max-w-2xl mx-auto leading-relaxed">
            We're on a mission to make premium fashion accessible to every Bangladeshi — from Dhaka to Cox's Bazar.
          </p>
        </div>

        {/* Story */}
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-4">
            <h2 className="font-display font-bold text-3xl">Our Story</h2>
            <p className="text-[var(--brand-ink-muted)] leading-relaxed">
              ShopSeeMe was founded in 2024 by a team of Bangladeshi fashion enthusiasts who were frustrated with the gap
              between high-quality local fashion and the ability to discover and buy it easily online.
            </p>
            <p className="text-[var(--brand-ink-muted)] leading-relaxed">
              We partnered with hundreds of local designers, manufacturers, and brands across Bangladesh to bring you
              authentic, quality clothing — delivered fast.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { emoji: '🏭', value: '500+', label: 'Local Brands' },
              { emoji: '📦', value: '50k+', label: 'Orders Delivered' },
              { emoji: '🗺️', value: '64', label: 'Districts Served' },
              { emoji: '⭐', value: '4.8/5', label: 'Avg. Rating' },
            ].map(stat => (
              <div key={stat.label} className="card p-5 text-center">
                <div className="text-3xl mb-2">{stat.emoji}</div>
                <p className="font-display font-black text-2xl text-[var(--brand-primary)]">{stat.value}</p>
                <p className="text-xs text-[var(--brand-ink-muted)] mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Values */}
        <div>
          <h2 className="font-display font-bold text-3xl text-center mb-8">Our Values</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {[
              { icon: '🌱', title: 'Made in Bangladesh',   desc: 'We proudly source from local manufacturers, supporting Bangladeshi artisans and the garment industry.' },
              { icon: '♻️', title: 'Sustainable Fashion',  desc: 'We partner with brands committed to ethical production, fair wages, and eco-friendly materials.' },
              { icon: '❤️', title: 'Customer First',       desc: 'From easy returns to 24/7 WhatsApp support — we\'re here whenever you need us.' },
            ].map(v => (
              <div key={v.title} className="card p-6 space-y-3">
                <div className="text-4xl">{v.icon}</div>
                <h3 className="font-bold text-lg">{v.title}</h3>
                <p className="text-sm text-[var(--brand-ink-muted)] leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center space-y-4 bg-gradient-to-br from-[var(--brand-primary-light)] to-amber-50 rounded-3xl p-10">
          <h2 className="font-display font-bold text-2xl">Ready to shop?</h2>
          <p className="text-[var(--brand-ink-muted)]">Discover thousands of products from Bangladesh's best brands.</p>
          <Link href="/products" className="btn-primary text-base px-8 py-4 rounded-2xl inline-flex">
            Browse Collection →
          </Link>
        </div>
      </div>
    </>
  );
}
