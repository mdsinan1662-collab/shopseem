'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ProductCard } from '@/components/product/ProductCard';
import type { Product } from '@/types';

// ─── Hook: recently viewed (from server) ─────────────────────────────────────
export function useRecentlyViewed() {
  const [products,  setProducts]  = useState<Product[]>([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    fetch('/api/account/recently-viewed')
      .then(r => r.json())
      .then(d => { setProducts(d.data ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return { products, loading };
}

// ─── Recently Viewed section ──────────────────────────────────────────────────
export function RecentlyViewed({ lang = 'en' }: { lang?: 'en' | 'bn' }) {
  const { products, loading } = useRecentlyViewed();

  if (!loading && products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display font-bold text-xl">
          {lang === 'bn' ? 'সম্প্রতি দেখেছেন' : 'Recently Viewed'}
        </h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {loading
          ? Array(6).fill(0).map((_, i) => (
              <div key={i} className="rounded-2xl overflow-hidden bg-white border border-[var(--brand-border)]">
                <div className="aspect-[3/4] skeleton" />
                <div className="p-3 space-y-2">
                  <div className="skeleton h-3 rounded" />
                  <div className="skeleton h-3 w-2/3 rounded" />
                </div>
              </div>
            ))
          : products.map((p, i) => (
              <ProductCard key={p.id} product={p} lang={lang} priority={i < 6} />
            ))
        }
      </div>
    </section>
  );
}

// ─── You May Also Like section ────────────────────────────────────────────────
export function YouMayAlsoLike({
  categoryId,
  excludeId,
  lang = 'en',
}: {
  categoryId: string | null;
  excludeId:  string;
  lang?:      'en' | 'bn';
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    if (!categoryId) { setLoading(false); return; }
    const params = new URLSearchParams({ category: categoryId, per_page: '8' });
    fetch(`/api/products?${params}`)
      .then(r => r.json())
      .then(d => {
        setProducts((d.data ?? []).filter((p: Product) => p.id !== excludeId));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [categoryId, excludeId]);

  if (!loading && products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 border-t border-[var(--brand-border)]">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-display font-bold text-2xl">
            {lang === 'bn' ? 'আপনার পছন্দ হতে পারে' : 'You May Also Like'}
          </h2>
          <div className="h-1 w-12 bg-[var(--brand-primary)] rounded-full mt-1.5" />
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {loading
          ? Array(4).fill(0).map((_, i) => (
              <div key={i} className="rounded-2xl overflow-hidden bg-white border border-[var(--brand-border)]">
                <div className="aspect-[3/4] skeleton" />
                <div className="p-3 space-y-2">
                  <div className="skeleton h-3 rounded" />
                  <div className="skeleton h-4 w-20 rounded mt-2" />
                </div>
              </div>
            ))
          : products.slice(0, 8).map((p, i) => (
              <ProductCard key={p.id} product={p} lang={lang} priority={i < 4} />
            ))
        }
      </div>
    </section>
  );
}

// ─── Customers Also Bought ───────────────────────────────────────────────────
export function CustomersAlsoBought({
  productId,
  lang = 'en',
}: {
  productId: string;
  lang?:     'en' | 'bn';
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    // Fetch co-purchased products via recommendations API
    fetch(`/api/products/recommendations?product_id=${productId}&type=also_bought&limit=4`)
      .then(r => r.json())
      .then(d => { setProducts(d.data ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [productId]);

  if (!loading && products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h3 className="font-semibold text-lg mb-5">
        {lang === 'bn' ? 'গ্রাহকরা এটিও কিনেছেন' : 'Customers Also Bought'}
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {loading
          ? Array(4).fill(0).map((_, i) => (
              <div key={i} className="rounded-xl overflow-hidden bg-white border border-[var(--brand-border)]">
                <div className="aspect-[3/4] skeleton" />
                <div className="p-3 space-y-1.5">
                  <div className="skeleton h-3 rounded" />
                  <div className="skeleton h-3 w-2/3 rounded" />
                </div>
              </div>
            ))
          : products.map(p => <ProductCard key={p.id} product={p} lang={lang} />)
        }
      </div>
    </section>
  );
}
