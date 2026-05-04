// src/app/bundles/page.tsx
import { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Bundle Deals | ShopSeeMe',
  description: 'Shop curated outfit bundles and save more with ShopSeeMe.',
};

export const revalidate = 300;

export default async function BundlesPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  const res  = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/bundles`, { next: { revalidate: 300 } });
  const data = await res.json();
  const bundles = data.data ?? [];

  return (
    <>
      <Navbar user={user} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="text-center mb-10">
          <h1 className="font-display font-bold text-3xl sm:text-4xl">Bundle Deals 🎁</h1>
          <p className="text-[var(--brand-ink-muted)] mt-2 max-w-lg mx-auto">
            Save more when you buy complete outfit sets. Curated combos at unbeatable prices.
          </p>
        </div>

        {bundles.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-5xl mb-4">🎁</p>
            <p className="text-xl font-semibold">No bundles available yet</p>
            <p className="text-[var(--brand-ink-muted)] mt-2">Check back soon for exclusive bundle deals!</p>
            <Link href="/products" className="btn-primary mt-6 inline-flex">Browse Products</Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {bundles.map((bundle: any) => (
              <div key={bundle.id} className="card overflow-hidden hover:shadow-lg transition-shadow group">
                {bundle.image_url ? (
                  <div className="aspect-[4/3] overflow-hidden bg-[var(--brand-border)]">
                    <img src={bundle.image_url} alt={bundle.name_en}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                ) : (
                  <div className="aspect-[4/3] bg-gradient-to-br from-[var(--brand-primary-light)] to-amber-50 flex items-center justify-center">
                    <span className="text-6xl">🎁</span>
                  </div>
                )}
                <div className="p-5 space-y-3">
                  <h3 className="font-display font-bold text-lg">{bundle.name_en}</h3>
                  {bundle.description && (
                    <p className="text-sm text-[var(--brand-ink-muted)] line-clamp-2">{bundle.description}</p>
                  )}

                  {/* Items preview */}
                  <div className="flex gap-2 overflow-x-auto thin-scroll">
                    {(bundle.items ?? []).slice(0, 4).map((item: any) => {
                      const img = item.product?.media?.find((m: any) => m.is_primary)?.url;
                      return (
                        <div key={item.id} className="flex-shrink-0 w-12 h-14 rounded-lg overflow-hidden bg-[var(--brand-border)]">
                          {img && <img src={img} alt={item.product?.name_en} className="w-full h-full object-cover" />}
                        </div>
                      );
                    })}
                    {bundle.items?.length > 4 && (
                      <div className="flex-shrink-0 w-12 h-14 rounded-lg bg-[var(--brand-border)] flex items-center justify-center text-xs font-bold text-[var(--brand-ink-muted)]">
                        +{bundle.items.length - 4}
                      </div>
                    )}
                  </div>

                  {/* Pricing */}
                  <div className="flex items-end justify-between pt-1">
                    <div>
                      <p className="text-xs text-[var(--brand-ink-faint)] line-through">
                        ৳{bundle.original_total?.toLocaleString()}
                      </p>
                      <p className="font-display font-bold text-2xl text-[var(--brand-primary)]">
                        ৳{bundle.discounted_total?.toLocaleString()}
                      </p>
                    </div>
                    {bundle.savings > 0 && (
                      <span className="badge bg-green-50 text-green-700 font-bold">
                        Save ৳{bundle.savings?.toLocaleString()}
                      </span>
                    )}
                  </div>

                  <button className="btn-primary w-full rounded-2xl py-3.5">
                    Add Bundle to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
