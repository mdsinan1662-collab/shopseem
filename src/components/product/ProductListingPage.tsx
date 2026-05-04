'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ProductCard, ProductCardSkeleton } from '@/components/product/ProductCard';
import type { Product, SearchParams } from '@/types';

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '38', '40', '42', '44'];
const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance',    labelBn: 'প্রাসঙ্গিক' },
  { value: 'newest',    label: 'Newest First', labelBn: 'নতুন আগে'  },
  { value: 'popular',   label: 'Most Popular', labelBn: 'জনপ্রিয়'   },
  { value: 'price_asc', label: 'Price: Low→High', labelBn: 'দাম: কম→বেশি' },
  { value: 'price_desc',label: 'Price: High→Low', labelBn: 'দাম: বেশি→কম' },
  { value: 'rating',    label: 'Top Rated',   labelBn: 'সেরা রেটেড'  },
];
const BADGES = [
  { value: 'new_arrival',  label: 'New Arrivals', labelBn: 'নতুন পণ্য' },
  { value: 'best_seller',  label: 'Best Sellers', labelBn: 'সেরা বিক্রয়' },
  { value: 'sale',         label: 'On Sale',      labelBn: 'ছাড়ে' },
  { value: 'trending',     label: 'Trending',     labelBn: 'ট্রেন্ডিং' },
  { value: 'limited_stock',label: 'Limited Stock',labelBn: 'সীমিত স্টক' },
];
const COLOR_OPTIONS = [
  { name: 'Black', hex: '#1a1a1a' }, { name: 'White', hex: '#ffffff' },
  { name: 'Red',   hex: '#FD4DA1' }, { name: 'Blue',  hex: '#2563EB' },
  { name: 'Green', hex: '#16A34A' }, { name: 'Yellow',hex: '#F5B940' },
  { name: 'Pink',  hex: '#EC4899' }, { name: 'Gray',  hex: '#6B7280' },
];

interface FiltersState {
  q: string; category: string; badge: string;
  min_price: string; max_price: string;
  sizes: string[]; colors: string[];
  sort: string; page: number;
}

function FilterSidebar({ filters, onChange, onReset, lang, open, onClose }: {
  filters: FiltersState;
  onChange: (key: keyof FiltersState, value: any) => void;
  onReset: () => void;
  lang: 'en' | 'bn';
  open: boolean;
  onClose: () => void;
}) {
  const toggleArr = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val];

  const hasFilters = filters.badge || filters.min_price || filters.max_price || filters.sizes.length || filters.colors.length;

  const content = (
    <div className="space-y-6">
      {/* Reset */}
      {hasFilters && (
        <button onClick={onReset} className="text-sm text-[var(--brand-primary)] font-medium hover:underline flex items-center gap-1">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {lang === 'bn' ? 'ফিল্টার রিসেট' : 'Clear All Filters'}
        </button>
      )}

      {/* Badges */}
      <div>
        <p className="font-semibold text-sm mb-3">{lang === 'bn' ? 'পণ্যের ধরন' : 'Product Type'}</p>
        <div className="space-y-2">
          {BADGES.map(b => (
            <label key={b.value} className="flex items-center gap-2.5 cursor-pointer group">
              <input type="radio" name="badge" value={b.value}
                checked={filters.badge === b.value}
                onChange={() => onChange('badge', filters.badge === b.value ? '' : b.value)}
                className="accent-[var(--brand-primary)]"
              />
              <span className="text-sm group-hover:text-[var(--brand-ink)] text-[var(--brand-ink-muted)]">
                {lang === 'bn' ? b.labelBn : b.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Price range */}
      <div>
        <p className="font-semibold text-sm mb-3">{lang === 'bn' ? 'মূল্য পরিসীমা (৳)' : 'Price Range (৳)'}</p>
        <div className="flex items-center gap-2">
          <input type="number" placeholder="Min" value={filters.min_price}
            onChange={e => onChange('min_price', e.target.value)}
            className="input-base py-2 text-sm w-full" min="0"
          />
          <span className="text-[var(--brand-ink-faint)] flex-shrink-0">–</span>
          <input type="number" placeholder="Max" value={filters.max_price}
            onChange={e => onChange('max_price', e.target.value)}
            className="input-base py-2 text-sm w-full" min="0"
          />
        </div>
        {/* Quick presets */}
        <div className="flex flex-wrap gap-1.5 mt-2">
          {[['0', '500'], ['500', '1000'], ['1000', '2000'], ['2000', '5000']].map(([min, max]) => (
            <button key={`${min}-${max}`}
              onClick={() => { onChange('min_price', min); onChange('max_price', max); }}
              className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                filters.min_price === min && filters.max_price === max
                  ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-[var(--brand-primary)]'
                  : 'border-[var(--brand-border)] text-[var(--brand-ink-muted)] hover:border-[var(--brand-border-dark)]'
              }`}>
              ৳{min}–৳{max}
            </button>
          ))}
        </div>
      </div>

      {/* Sizes */}
      <div>
        <p className="font-semibold text-sm mb-3">{lang === 'bn' ? 'সাইজ' : 'Size'}</p>
        <div className="flex flex-wrap gap-2">
          {SIZES.map(size => (
            <button key={size}
              onClick={() => onChange('sizes', toggleArr(filters.sizes, size))}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                filters.sizes.includes(size)
                  ? 'border-[var(--brand-ink)] bg-[var(--brand-ink)] text-white'
                  : 'border-[var(--brand-border-dark)] text-[var(--brand-ink-muted)] hover:border-[var(--brand-ink)]'
              }`}>
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Colors */}
      <div>
        <p className="font-semibold text-sm mb-3">{lang === 'bn' ? 'রঙ' : 'Color'}</p>
        <div className="flex flex-wrap gap-2.5">
          {COLOR_OPTIONS.map(c => (
            <button key={c.name}
              onClick={() => onChange('colors', toggleArr(filters.colors, c.name.toLowerCase()))}
              className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 ${
                filters.colors.includes(c.name.toLowerCase())
                  ? 'border-[var(--brand-ink)] scale-110'
                  : 'border-white ring-1 ring-[var(--brand-border-dark)]'
              } ${c.hex === '#ffffff' ? 'border-gray-200' : ''}`}
              style={{ backgroundColor: c.hex }}
              title={c.name}
            />
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 flex-shrink-0">
        <div className="sticky top-24 card p-5">{content}</div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <>
          <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={onClose} />
          <div className="fixed right-0 top-0 bottom-0 z-50 w-80 bg-white p-6 overflow-y-auto shadow-2xl lg:hidden animate-slide-in-right">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-lg">{lang === 'bn' ? 'ফিল্টার' : 'Filters'}</h3>
              <button onClick={onClose} className="btn-ghost p-2 rounded-full">✕</button>
            </div>
            {content}
            <button onClick={onClose} className="btn-primary w-full mt-6">{lang === 'bn' ? 'প্রয়োগ করুন' : 'Apply Filters'}</button>
          </div>
        </>
      )}
    </>
  );
}

export default function ProductListingPage({ lang = 'en' }: { lang?: 'en' | 'bn' }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());
  const perPage = 24;

  const [filters, setFilters] = useState<FiltersState>({
    q:         searchParams.get('q')         ?? '',
    category:  searchParams.get('category')  ?? '',
    badge:     searchParams.get('badge')     ?? '',
    min_price: searchParams.get('min_price') ?? '',
    max_price: searchParams.get('max_price') ?? '',
    sizes:     searchParams.getAll('size'),
    colors:    searchParams.getAll('color'),
    sort:      searchParams.get('sort')      ?? 'relevance',
    page:      parseInt(searchParams.get('page') ?? '1'),
  });

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.q)         params.set('q', filters.q);
    if (filters.category)  params.set('category', filters.category);
    if (filters.badge)     params.set('badge', filters.badge);
    if (filters.min_price) params.set('min_price', filters.min_price);
    if (filters.max_price) params.set('max_price', filters.max_price);
    filters.sizes.forEach(s  => params.append('size', s));
    filters.colors.forEach(c => params.append('color', c));
    params.set('sort', filters.sort);
    params.set('page', String(filters.page));
    params.set('per_page', String(perPage));

    try {
      const res = await fetch(`/api/products?${params}`);
      const data = await res.json();
      setProducts(data.data ?? []);
      setTotal(data.total ?? 0);
    } catch { setProducts([]); }
    setLoading(false);
  }, [filters]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  // Sync filters → URL
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.q)         params.set('q', filters.q);
    if (filters.category)  params.set('category', filters.category);
    if (filters.badge)     params.set('badge', filters.badge);
    if (filters.min_price) params.set('min_price', filters.min_price);
    if (filters.max_price) params.set('max_price', filters.max_price);
    filters.sizes.forEach(s  => params.append('size', s));
    filters.colors.forEach(c => params.append('color', c));
    if (filters.sort !== 'relevance') params.set('sort', filters.sort);
    if (filters.page > 1)  params.set('page', String(filters.page));
    router.replace(`/products?${params}`, { scroll: false });
  }, [filters, router]);

  const updateFilter = (key: keyof FiltersState, value: any) => {
    setFilters(f => ({ ...f, [key]: value, page: key !== 'page' ? 1 : (value as number) }));
  };

  const resetFilters = () => setFilters(f => ({ ...f, badge: '', min_price: '', max_price: '', sizes: [], colors: [], page: 1 }));

  const toggleWishlist = async (productId: string) => {
    setWishlist(prev => {
      const next = new Set(prev);
      if (next.has(productId)) { next.delete(productId); fetch(`/api/wishlist?product_id=${productId}`, { method: 'DELETE' }); }
      else { next.add(productId); fetch('/api/wishlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product_id: productId }) }); }
      return next;
    });
  };

  const totalPages = Math.ceil(total / perPage);
  const activeFilterCount = [filters.badge, filters.min_price || filters.max_price, ...filters.sizes, ...filters.colors].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[var(--brand-bg)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Page header */}
        <div className="mb-6">
          <h1 className="font-display font-bold text-2xl sm:text-3xl">
            {filters.q
              ? (lang === 'bn' ? `"${filters.q}" এর ফলাফল` : `Results for "${filters.q}"`)
              : filters.badge
              ? BADGES.find(b => b.value === filters.badge)?.[lang === 'bn' ? 'labelBn' : 'label'] ?? (lang === 'bn' ? 'সব পণ্য' : 'All Products')
              : (lang === 'bn' ? 'সব পণ্য' : 'All Products')
            }
          </h1>
          {!loading && <p className="text-sm text-[var(--brand-ink-muted)] mt-1">{total.toLocaleString()} {lang === 'bn' ? 'পণ্য পাওয়া গেছে' : 'products found'}</p>}
        </div>

        <div className="flex gap-8">
          <FilterSidebar filters={filters} onChange={updateFilter} onReset={resetFilters} lang={lang} open={filtersOpen} onClose={() => setFiltersOpen(false)} />

          <div className="flex-1 min-w-0 space-y-5">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-3 justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFiltersOpen(true)}
                  className="lg:hidden btn-secondary py-2 px-4 text-sm rounded-xl flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
                  </svg>
                  {lang === 'bn' ? 'ফিল্টার' : 'Filters'}
                  {activeFilterCount > 0 && <span className="bg-[var(--brand-primary)] text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">{activeFilterCount}</span>}
                </button>

                {/* Active filter chips */}
                {filters.badge && (
                  <span className="flex items-center gap-1 text-xs bg-[var(--brand-primary-light)] text-[var(--brand-primary)] px-3 py-1.5 rounded-full font-medium">
                    {BADGES.find(b => b.value === filters.badge)?.[lang === 'bn' ? 'labelBn' : 'label']}
                    <button onClick={() => updateFilter('badge', '')} className="ml-1 hover:opacity-70">×</button>
                  </span>
                )}
                {filters.sizes.map(s => (
                  <span key={s} className="flex items-center gap-1 text-xs bg-[var(--brand-border)] text-[var(--brand-ink)] px-3 py-1.5 rounded-full font-medium">
                    {s}<button onClick={() => updateFilter('sizes', filters.sizes.filter(x => x !== s))} className="ml-1 hover:opacity-70">×</button>
                  </span>
                ))}
              </div>

              {/* Sort */}
              <select
                value={filters.sort}
                onChange={e => updateFilter('sort', e.target.value)}
                className="input-base py-2 text-sm w-auto pr-8"
              >
                {SORT_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{lang === 'bn' ? o.labelBn : o.label}</option>
                ))}
              </select>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              {loading
                ? Array(perPage).fill(0).map((_, i) => <ProductCardSkeleton key={i} />)
                : products.map((p, i) => (
                    <ProductCard key={p.id} product={p} lang={lang}
                      priority={i < 8}
                      isWishlisted={wishlist.has(p.id)}
                      onWishlist={toggleWishlist}
                    />
                  ))
              }
              {!loading && products.length === 0 && (
                <div className="col-span-full flex flex-col items-center gap-4 py-20 text-center">
                  <div className="text-6xl">🔍</div>
                  <h3 className="font-bold text-xl">{lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি' : 'No products found'}</h3>
                  <p className="text-[var(--brand-ink-muted)] max-w-sm">
                    {lang === 'bn' ? 'ফিল্টার পরিবর্তন করুন বা অন্য কিছু খুঁজুন' : 'Try adjusting your filters or search for something else'}
                  </p>
                  <button onClick={resetFilters} className="btn-primary">{lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}</button>
                </div>
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-6">
                <button
                  onClick={() => updateFilter('page', filters.page - 1)}
                  disabled={filters.page <= 1}
                  className="btn-secondary py-2 px-4 rounded-xl text-sm disabled:opacity-40"
                >← {lang === 'bn' ? 'আগের' : 'Prev'}</button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
                    let pg: number;
                    if (totalPages <= 7) { pg = i + 1; }
                    else if (filters.page <= 4) { pg = i + 1; }
                    else if (filters.page >= totalPages - 3) { pg = totalPages - 6 + i; }
                    else { pg = filters.page - 3 + i; }
                    return (
                      <button key={pg} onClick={() => updateFilter('page', pg)}
                        className={`w-10 h-10 rounded-xl text-sm font-medium transition-all ${
                          pg === filters.page
                            ? 'bg-[var(--brand-primary)] text-white'
                            : 'bg-white border border-[var(--brand-border)] text-[var(--brand-ink-muted)] hover:border-[var(--brand-border-dark)]'
                        }`}>
                        {pg}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => updateFilter('page', filters.page + 1)}
                  disabled={filters.page >= totalPages}
                  className="btn-secondary py-2 px-4 rounded-xl text-sm disabled:opacity-40"
                >{lang === 'bn' ? 'পরের' : 'Next'} →</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
