'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ProductCard } from '@/components/product/ProductCard';
import { useCartStore } from '@/store/cart.store';
import type { Product } from '@/types';

interface WishlistItem {
  id: string;
  product_id: string;
  added_at: string;
  product: Product;
}

export default function WishlistPage() {
  const [items,   setItems]   = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding,  setAdding]  = useState<string | null>(null);
  const { addItem } = useCartStore();

  useEffect(() => {
    fetch('/api/wishlist')
      .then(r => r.json())
      .then(d => { setItems(d.data ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const removeItem = async (productId: string) => {
    await fetch(`/api/wishlist?product_id=${productId}`, { method: 'DELETE' });
    setItems(prev => prev.filter(i => i.product_id !== productId));
  };

  const moveToCart = async (item: WishlistItem) => {
    setAdding(item.product_id);
    try {
      await addItem(item.product_id, undefined, 1);
      await removeItem(item.product_id);
    } catch (err: any) {
      alert(err.message ?? 'Failed to add to cart');
    } finally {
      setAdding(null);
    }
  };

  const moveAllToCart = async () => {
    for (const item of items) {
      try {
        await addItem(item.product_id);
      } catch {}
    }
    setItems([]);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display font-bold text-3xl">My Wishlist</h1>
          {!loading && items.length > 0 && (
            <p className="text-[var(--brand-ink-muted)] mt-1">{items.length} saved item{items.length !== 1 ? 's' : ''}</p>
          )}
        </div>
        {items.length > 0 && (
          <button
            onClick={moveAllToCart}
            className="btn-primary py-2.5 px-5 rounded-2xl text-sm"
          >
            🛒 Add All to Cart
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array(8).fill(0).map((_, i) => (
            <div key={i} className="rounded-2xl overflow-hidden bg-white border border-[var(--brand-border)]">
              <div className="aspect-[3/4] skeleton" />
              <div className="p-3 space-y-2">
                <div className="skeleton h-3 rounded" />
                <div className="skeleton h-4 w-20 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="w-24 h-24 rounded-full bg-[var(--brand-border)] flex items-center justify-center">
            <svg className="w-12 h-12 text-[var(--brand-ink-faint)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </div>
          <div>
            <h2 className="font-bold text-xl">Your wishlist is empty</h2>
            <p className="text-[var(--brand-ink-muted)] mt-1 max-w-xs">
              Save items you love by tapping the heart icon on any product.
            </p>
          </div>
          <Link href="/products" className="btn-primary mt-2">
            Discover Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {items.map(item => (
            <div key={item.id} className="relative group">
              <ProductCard
                product={item.product}
                isWishlisted
                onWishlist={() => removeItem(item.product_id)}
              />
              {/* Move to cart button — shows on hover */}
              <div className="absolute bottom-[88px] left-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <button
                  onClick={() => moveToCart(item)}
                  disabled={adding === item.product_id}
                  className="w-full btn-primary py-2.5 text-xs rounded-xl shadow-lg disabled:opacity-70"
                >
                  {adding === item.product_id ? (
                    <span className="flex items-center justify-center gap-1.5">
                      <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                      </svg>
                      Adding...
                    </span>
                  ) : '🛒 Move to Cart'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Recently viewed */}
      {!loading && items.length > 0 && (
        <div className="mt-16 pt-10 border-t border-[var(--brand-border)]">
          <h2 className="font-display font-bold text-xl mb-5">You Might Also Like</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {/* Lazy-load related products here */}
          </div>
        </div>
      )}
    </div>
  );
}
