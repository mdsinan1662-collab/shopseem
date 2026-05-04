'use client';

import React, { useState, useEffect } from 'react';
import { ProductCard } from '@/components/product/ProductCard';
import type { Product } from '@/types';

interface FlashSale {
  id: string;
  name: string;
  discount_type: string;
  discount_value: number;
  starts_at: string;
  ends_at: string;
  products: Array<{
    id: string;
    max_qty: number | null;
    sold_qty: number;
    product: Product;
  }>;
}

function useCountdown(endTime: string) {
  const [timeLeft, setTimeLeft] = useState({ h: 0, m: 0, s: 0, expired: false });

  useEffect(() => {
    const calc = () => {
      const diff = Math.max(0, new Date(endTime).getTime() - Date.now());
      const expired = diff === 0;
      const h = Math.floor(diff / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      setTimeLeft({ h, m, s, expired });
    };
    calc();
    const t = setInterval(calc, 1000);
    return () => clearInterval(t);
  }, [endTime]);

  return timeLeft;
}

function CountdownTimer({ endTime, size = 'md' }: { endTime: string; size?: 'sm' | 'md' | 'lg' }) {
  const { h, m, s, expired } = useCountdown(endTime);
  const pad = (n: number) => String(n).padStart(2, '0');

  const boxClass = size === 'lg'
    ? 'w-16 h-16 text-2xl'
    : size === 'sm'
    ? 'w-9 h-9 text-sm'
    : 'w-12 h-12 text-xl';

  if (expired) {
    return (
      <span className="badge badge-limited">Sale Ended</span>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      {[{ v: h, l: 'HRS' }, { v: m, l: 'MIN' }, { v: s, l: 'SEC' }].map((t, i) => (
        <React.Fragment key={t.l}>
          <div className="text-center">
            <div className={`${boxClass} bg-[var(--brand-ink)] text-white rounded-xl flex items-center justify-center font-mono font-black`}>
              {pad(t.v)}
            </div>
            <p className="text-[9px] text-[var(--brand-ink-faint)] font-medium mt-0.5">{t.l}</p>
          </div>
          {i < 2 && <span className="text-[var(--brand-ink-muted)] font-bold text-lg -mt-3">:</span>}
        </React.Fragment>
      ))}
    </div>
  );
}

export default function FlashSalesClient({ flashSales }: { flashSales: FlashSale[] }) {
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());

  const toggleWishlist = async (productId: string) => {
    setWishlist(prev => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
        fetch(`/api/wishlist?product_id=${productId}`, { method: 'DELETE' });
      } else {
        next.add(productId);
        fetch('/api/wishlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ product_id: productId }),
        });
      }
      return next;
    });
  };

  if (flashSales.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 text-center">
        <div className="text-6xl mb-4">⚡</div>
        <h2 className="font-display font-bold text-3xl mb-3">No Active Flash Sales</h2>
        <p className="text-[var(--brand-ink-muted)] max-w-md mx-auto mb-8">
          Flash sales pop up regularly! Subscribe to our newsletter to get notified first.
        </p>
        <a href="/products?badge=sale" className="btn-primary text-base px-8 py-4 rounded-2xl">
          Browse All Sale Items
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-16">
      {/* Page header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 bg-[var(--brand-primary-light)] text-[var(--brand-primary)] px-4 py-1.5 rounded-full text-sm font-semibold">
          <span className="w-2 h-2 rounded-full bg-[var(--brand-primary)] animate-pulse" />
          Live Flash Sales
        </div>
        <h1 className="font-display font-black text-4xl sm:text-5xl text-[var(--brand-ink)]">
          ⚡ Flash Sales
        </h1>
        <p className="text-[var(--brand-ink-muted)] max-w-lg mx-auto">
          Lightning deals on top fashion picks. Grab them before time runs out!
        </p>
      </div>

      {flashSales.map((sale) => {
        const saleProducts = sale.products.map(sp => {
          const p = sp.product;
          const discountedPrice = sale.discount_type === 'percentage'
            ? Math.round((p.sale_price ?? p.base_price) * (1 - sale.discount_value / 100))
            : Math.max(0, (p.sale_price ?? p.base_price) - sale.discount_value);

          // Create enriched product with flash sale price applied
          return {
            ...p,
            sale_price:    discountedPrice,
            dynamic_price: null,
            badges:        ['sale' as const, ...(p.badges ?? []).filter(b => b !== 'sale')],
            _flash_sale: {
              max_qty:  sp.max_qty,
              sold_qty: sp.sold_qty,
              progress: sp.max_qty ? Math.round((sp.sold_qty / sp.max_qty) * 100) : 0,
            },
          } as Product & { _flash_sale: { max_qty: number | null; sold_qty: number; progress: number } };
        });

        return (
          <section key={sale.id} className="space-y-6">
            {/* Sale header */}
            <div className="rounded-3xl bg-gradient-to-r from-[var(--brand-ink)] via-[#2a1010] to-[var(--brand-ink)] p-6 sm:p-8 relative overflow-hidden">
              {/* Subtle pattern */}
              <div className="absolute inset-0 opacity-5" style={{
                backgroundImage: 'repeating-linear-gradient(45deg, #fff 0, #fff 1px, transparent 0, transparent 50%)',
                backgroundSize: '20px 20px',
              }} />
              <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl animate-pulse">⚡</span>
                    <span className="text-[var(--brand-accent)] font-bold text-xs uppercase tracking-widest">
                      Flash Sale
                    </span>
                    <span className="badge bg-[var(--brand-primary)] text-white text-xs font-bold ml-1">
                      {sale.discount_type === 'percentage' ? `${sale.discount_value}% OFF` : `৳${sale.discount_value} OFF`}
                    </span>
                  </div>
                  <h2 className="font-display font-black text-2xl sm:text-3xl text-white">{sale.name}</h2>
                  <p className="text-white/60 text-sm mt-1">
                    {saleProducts.length} products · Ends soon
                  </p>
                </div>
                <CountdownTimer endTime={sale.ends_at} size="md" />
              </div>
            </div>

            {/* Products grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {saleProducts.map((product: any, idx: number) => (
                <div key={product.id} className="relative">
                  <ProductCard
                    product={product}
                    priority={idx < 5}
                    isWishlisted={wishlist.has(product.id)}
                    onWishlist={toggleWishlist}
                  />
                  {/* Stock progress bar */}
                  {product._flash_sale.max_qty && (
                    <div className="mt-1 px-1 space-y-1">
                      <div className="flex justify-between text-[10px] text-[var(--brand-ink-muted)]">
                        <span>{product._flash_sale.sold_qty} sold</span>
                        <span className={product._flash_sale.progress >= 80 ? 'text-[var(--brand-primary)] font-semibold' : ''}>
                          {product._flash_sale.progress >= 80 ? '🔥 Almost gone!' : `${product._flash_sale.progress}% claimed`}
                        </span>
                      </div>
                      <div className="h-1.5 bg-[var(--brand-border)] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${product._flash_sale.progress}%`,
                            background: product._flash_sale.progress >= 80
                              ? 'var(--brand-primary)'
                              : product._flash_sale.progress >= 50
                              ? '#F5B940'
                              : 'var(--brand-secondary)',
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
