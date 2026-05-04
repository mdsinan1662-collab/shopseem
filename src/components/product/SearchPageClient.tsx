'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ProductCard, ProductCardSkeleton } from '@/components/product/ProductCard';
import { useDebounce } from '@/hooks/useDebounce';
import type { Product } from '@/types';

interface AutocompleteHit {
  id: string;
  name_en: string;
  slug: string;
  base_price: number;
  sale_price: number | null;
  image_url: string | null;
}

export default function SearchPageClient() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const inputRef     = useRef<HTMLInputElement>(null);

  const [query,        setQuery]        = useState(searchParams.get('q') ?? '');
  const [results,      setResults]      = useState<Product[]>([]);
  const [total,        setTotal]        = useState(0);
  const [loading,      setLoading]      = useState(false);
  const [suggestions,  setSuggestions]  = useState<AutocompleteHit[]>([]);
  const [trending,     setTrending]     = useState<Array<{ query: string; count: number }>>([]);
  const [showSuggest,  setShowSuggest]  = useState(false);
  const [hasSearched,  setHasSearched]  = useState(false);

  const debouncedQuery = useDebounce(query, 300);

  // Load trending searches on mount
  useEffect(() => {
    fetch('/api/search?type=trending')
      .then(r => r.json())
      .then(d => setTrending(d.data ?? []));
  }, []);

  // Autocomplete
  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setSuggestions([]);
      setShowSuggest(false);
      return;
    }
    fetch(`/api/search?type=autocomplete&q=${encodeURIComponent(debouncedQuery)}&limit=6`)
      .then(r => r.json())
      .then(d => {
        setSuggestions(d.data ?? []);
        setShowSuggest(true);
      });
  }, [debouncedQuery]);

  // Full search (on submit)
  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    setShowSuggest(false);
    setHasSearched(true);
    router.replace(`/search?q=${encodeURIComponent(q)}`, { scroll: false });

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&type=products`);
      const data = await res.json();
      setResults(data.data ?? []);
      setTotal(data.total ?? 0);
    } finally {
      setLoading(false);
    }
  }, [router]);

  // Run search on initial load if q param present
  useEffect(() => {
    const initialQ = searchParams.get('q');
    if (initialQ && !hasSearched) {
      setQuery(initialQ);
      doSearch(initialQ);
    }
  }, [searchParams, doSearch, hasSearched]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    doSearch(query);
  };

  const handleSuggestionClick = (suggestion: AutocompleteHit) => {
    setShowSuggest(false);
    router.push(`/products/${suggestion.slug}`);
  };

  const handleTrendingClick = (tq: string) => {
    setQuery(tq);
    doSearch(tq);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Search bar */}
      <div className="max-w-2xl mx-auto">
        <h1 className="font-display font-black text-4xl text-center mb-8">
          {hasSearched ? `"${searchParams.get('q')}"` : 'Search Products'}
        </h1>

        <div className="relative">
          <form onSubmit={handleSubmit} className="flex gap-3">
            <div className="relative flex-1">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--brand-ink-faint)]"
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggest(true)}
                onBlur={() => setTimeout(() => setShowSuggest(false), 150)}
                placeholder="Search for kurti, saree, jeans..."
                className="w-full pl-12 pr-4 py-4 rounded-2xl border-2 border-[var(--brand-border)] focus:border-[var(--brand-primary)] focus:outline-none text-base transition-all"
                autoFocus
              />

              {/* Autocomplete dropdown */}
              {showSuggest && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl border border-[var(--brand-border)] shadow-xl z-20 overflow-hidden animate-fade-in">
                  {suggestions.map(s => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleSuggestionClick(s)}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--brand-border)] transition-colors text-left"
                    >
                      {s.image_url && (
                        <img src={s.image_url} alt={s.name_en}
                          className="w-10 h-12 rounded-lg object-cover flex-shrink-0 bg-[var(--brand-border)]" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{s.name_en}</p>
                        <p className="text-xs text-[var(--brand-primary)] font-semibold">
                          ৳{(s.sale_price ?? s.base_price).toLocaleString()}
                        </p>
                      </div>
                      <svg className="w-4 h-4 text-[var(--brand-ink-faint)] flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  ))}
                  {/* View all results link */}
                  <div className="px-4 py-2.5 border-t border-[var(--brand-border)] bg-[var(--brand-bg)]">
                    <button type="submit" className="text-sm text-[var(--brand-primary)] font-medium hover:underline w-full text-left">
                      See all results for "{query}" →
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button type="submit" className="btn-primary px-6 rounded-2xl text-base">
              Search
            </button>
          </form>
        </div>
      </div>

      {/* No search yet — show trending */}
      {!hasSearched && (
        <div className="max-w-2xl mx-auto space-y-6">
          {trending.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-[var(--brand-ink-muted)] mb-3 uppercase tracking-wider">
                🔥 Trending Searches
              </p>
              <div className="flex flex-wrap gap-2">
                {trending.map(({ query: tq }) => (
                  <button
                    key={tq}
                    onClick={() => handleTrendingClick(tq)}
                    className="px-4 py-2 bg-[var(--brand-border)] hover:bg-[var(--brand-primary-light)] hover:text-[var(--brand-primary)] rounded-full text-sm font-medium transition-colors"
                  >
                    {tq}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-sm font-semibold text-[var(--brand-ink-muted)] mb-3 uppercase tracking-wider">
              Popular Categories
            </p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Kurti',      href: '/products?q=kurti',     emoji: '👗' },
                { label: 'Saree',      href: '/products?q=saree',     emoji: '🥻' },
                { label: 'Panjabi',    href: '/products?q=panjabi',   emoji: '👔' },
                { label: 'T-Shirt',    href: '/products?q=t-shirt',   emoji: '👕' },
                { label: 'Jeans',      href: '/products?q=jeans',     emoji: '👖' },
                { label: 'Kids Wear',  href: '/products?category=kids', emoji: '🧒' },
              ].map(c => (
                <Link key={c.href} href={c.href}
                  className="card p-4 text-center hover:border-[var(--brand-primary)] hover:shadow-md transition-all group">
                  <div className="text-3xl mb-1.5 group-hover:scale-110 transition-transform">{c.emoji}</div>
                  <p className="text-sm font-medium">{c.label}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Search results */}
      {hasSearched && (
        <div>
          {/* Results count */}
          {!loading && (
            <p className="text-sm text-[var(--brand-ink-muted)] mb-5">
              {total > 0
                ? `Found ${total.toLocaleString()} results for "${searchParams.get('q')}"`
                : `No results for "${searchParams.get('q')}"`
              }
            </p>
          )}

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array(12).fill(0).map((_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="text-5xl">🔍</div>
              <h3 className="font-bold text-xl">No results found</h3>
              <p className="text-[var(--brand-ink-muted)] max-w-md mx-auto">
                Try different keywords, check spelling, or browse our categories.
              </p>
              <div className="flex flex-wrap gap-3 justify-center pt-2">
                <Link href="/products" className="btn-primary px-6 py-3 rounded-2xl">
                  Browse All Products
                </Link>
                <Link href="/products?badge=new_arrival" className="btn-secondary px-6 py-3 rounded-2xl">
                  New Arrivals
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {results.map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 8} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
