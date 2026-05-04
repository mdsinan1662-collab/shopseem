'use client';

import React, { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useCartStore } from '@/store/cart.store';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  lang?: 'en' | 'bn';
}

export function CartDrawer({ open, onClose, lang = 'en' }: CartDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const { cart, updateItem, removeItem, loading } = useCartStore();

  // Lock body scroll when open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  // Escape to close
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const activeItems = cart?.items?.filter(i => !i.saved_for_later) ?? [];
  const subtotal = activeItems.reduce((s, i) => s + (i as any).line_total, 0);
  const itemCount = activeItems.reduce((s, i) => s + i.quantity, 0);

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-50 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`fixed right-0 top-0 bottom-0 z-50 w-full max-w-[420px] flex flex-col 
                    bg-white shadow-2xl transition-transform duration-400 ease-[var(--ease-out-expo)]
                    ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--brand-border)]">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-[var(--brand-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            <h2 className="font-semibold text-base" style={{ fontFamily: 'var(--font-display)' }}>
              {lang === 'bn' ? 'আমার কার্ট' : 'My Cart'}
            </h2>
            {itemCount > 0 && (
              <span className="bg-[var(--brand-primary)] text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {itemCount}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="btn-ghost p-2 rounded-full"
            aria-label="Close cart"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto thin-scroll">
          {loading ? (
            <div className="p-5 space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex gap-3">
                  <div className="skeleton w-20 h-24 rounded-xl flex-shrink-0" />
                  <div className="flex-1 space-y-2 pt-1">
                    <div className="skeleton h-3 w-3/4 rounded" />
                    <div className="skeleton h-3 w-1/2 rounded" />
                    <div className="skeleton h-4 w-20 rounded mt-3" />
                  </div>
                </div>
              ))}
            </div>
          ) : activeItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-8">
              <div className="w-24 h-24 rounded-full bg-[var(--brand-border)] flex items-center justify-center">
                <svg className="w-12 h-12 text-[var(--brand-ink-faint)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-lg text-[var(--brand-ink)]">
                  {lang === 'bn' ? 'আপনার কার্ট খালি' : 'Your cart is empty'}
                </p>
                <p className="text-sm text-[var(--brand-ink-muted)] mt-1">
                  {lang === 'bn' ? 'কেনাকাটা শুরু করুন!' : 'Start shopping to add items!'}
                </p>
              </div>
              <Link href="/products" onClick={onClose} className="btn-primary mt-2">
                {lang === 'bn' ? 'কেনাকাটা করুন' : 'Shop Now'}
              </Link>
            </div>
          ) : (
            <div className="p-5 space-y-4">
              {activeItems.map((item) => (
                <CartItemRow
                  key={item.id}
                  item={item as any}
                  lang={lang}
                  onUpdate={(qty) => updateItem(item.id, qty)}
                  onRemove={() => removeItem(item.id)}
                  onSaveLater={() => updateItem(item.id, item.quantity, true)}
                />
              ))}

              {/* Saved for later */}
              {(cart?.saved_items ?? []).length > 0 && (
                <div className="pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-ink-muted)] mb-3">
                    {lang === 'bn' ? 'পরে কিনুন' : 'Saved for Later'}
                  </p>
                  {(cart?.saved_items ?? []).map((item) => (
                    <CartItemRow
                      key={item.id}
                      item={item as any}
                      lang={lang}
                      isSaved
                      onUpdate={(qty) => updateItem(item.id, qty)}
                      onRemove={() => removeItem(item.id)}
                      onMoveToCart={() => updateItem(item.id, item.quantity, false)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer — checkout summary */}
        {activeItems.length > 0 && (
          <div className="border-t border-[var(--brand-border)] bg-white p-5 space-y-4">
            {/* Summary rows */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[var(--brand-ink-muted)]">
                <span>{lang === 'bn' ? 'সাবটোটাল' : 'Subtotal'}</span>
                <span className="font-medium text-[var(--brand-ink)]">৳{subtotal.toLocaleString('en-BD')}</span>
              </div>
              <div className="flex justify-between text-[var(--brand-ink-muted)]">
                <span>{lang === 'bn' ? 'ডেলিভারি' : 'Delivery'}</span>
                <span className="text-[var(--brand-secondary)] font-medium">
                  {lang === 'bn' ? 'চেকআউটে গণনা করা হবে' : 'Calculated at checkout'}
                </span>
              </div>
              {cart?.coupon && (
                <div className="flex justify-between text-green-600">
                  <span className="flex items-center gap-1">
                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5 5a3 3 0 015-2.236A3 3 0 0114.83 6H16a2 2 0 110 4h-5V9a1 1 0 10-2 0v1H4a2 2 0 110-4h1.17C5.06 5.687 5 5.35 5 5zm4 1V5a1 1 0 10-1 1h1zm3 0a1 1 0 10-1-1v1h1z" clipRule="evenodd" />
                    </svg>
                    {cart.coupon.code}
                  </span>
                  <span>Applied ✓</span>
                </div>
              )}
            </div>

            {/* Coupon input */}
            <CouponInput lang={lang} />

            {/* Checkout button */}
            <Link
              href="/checkout"
              onClick={onClose}
              className="btn-primary w-full text-center justify-center text-base py-4 rounded-2xl"
            >
              <span>{lang === 'bn' ? 'চেকআউট করুন' : 'Proceed to Checkout'}</span>
              <span className="ml-auto font-bold">৳{subtotal.toLocaleString('en-BD')}</span>
            </Link>

            <p className="text-center text-[11px] text-[var(--brand-ink-faint)]">
              {lang === 'bn'
                ? 'নিরাপদ পেমেন্ট • ৩০ দিনের রিটার্ন'
                : 'Secure payment • 30-day returns • Free exchange'}
            </p>
          </div>
        )}
      </div>
    </>
  );
}

// ─── Cart Item Row ─────────────────────────────────────────────────────────────

interface CartItemRowProps {
  item: {
    id: string;
    quantity: number;
    unit_price: number;
    line_total: number;
    in_stock: boolean;
    saved_for_later?: boolean;
    product: {
      name_en: string;
      name_bn?: string;
      slug: string;
      media?: Array<{ url: string; is_primary: boolean; type: string }>;
    };
    variant?: {
      size?: string;
      color?: string;
      color_hex?: string;
      sku?: string;
    };
  };
  lang: 'en' | 'bn';
  isSaved?: boolean;
  onUpdate: (qty: number) => void;
  onRemove: () => void;
  onSaveLater?: () => void;
  onMoveToCart?: () => void;
}

function CartItemRow({ item, lang, isSaved, onUpdate, onRemove, onSaveLater, onMoveToCart }: CartItemRowProps) {
  const name = lang === 'bn' ? ((item.product as any).name_bn ?? item.product.name_en) : item.product.name_en;
  const img = item.product.media?.find(m => m.is_primary && m.type === 'image')?.url
           ?? item.product.media?.[0]?.url;

  return (
    <div className={`flex gap-3 ${isSaved ? 'opacity-70' : ''}`}>
      {/* Image */}
      <Link href={`/products/${item.product.slug}`} className="relative w-20 h-24 rounded-xl overflow-hidden bg-[#F5F5F2] flex-shrink-0 hover:opacity-90 transition-opacity">
        {img ? (
          <Image src={img} alt={name} fill className="object-cover" sizes="80px" />
        ) : (
          <div className="w-full h-full bg-[var(--brand-border)]" />
        )}
        {!item.in_stock && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="text-white text-[9px] font-medium">Out of Stock</span>
          </div>
        )}
      </Link>

      {/* Details */}
      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <Link href={`/products/${item.product.slug}`} className="text-sm font-medium line-clamp-2 leading-tight hover:text-[var(--brand-primary)] transition-colors">
          {name}
        </Link>

        {/* Variant info */}
        <div className="flex items-center gap-2 text-[11px] text-[var(--brand-ink-muted)]">
          {item.variant?.color && (
            <span className="flex items-center gap-1">
              {item.variant.color_hex && (
                <span
                  className="w-2.5 h-2.5 rounded-full border border-gray-200"
                  style={{ backgroundColor: item.variant.color_hex }}
                />
              )}
              {item.variant.color}
            </span>
          )}
          {item.variant?.size && (
            <span className="border border-[var(--brand-border)] px-1.5 py-0.5 rounded">
              {item.variant.size}
            </span>
          )}
        </div>

        {/* Price + quantity */}
        <div className="flex items-center justify-between mt-auto pt-1">
          <span className="font-bold text-sm text-[var(--brand-ink)]">
            ৳{item.line_total.toLocaleString('en-BD')}
          </span>

          {!isSaved ? (
            <div className="flex items-center gap-0">
              <button
                onClick={() => onUpdate(item.quantity - 1)}
                className="w-7 h-7 flex items-center justify-center rounded-l-lg border border-[var(--brand-border)] hover:bg-[var(--brand-border)] transition-colors text-lg leading-none"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="w-8 h-7 flex items-center justify-center border-t border-b border-[var(--brand-border)] text-sm font-medium">
                {item.quantity}
              </span>
              <button
                onClick={() => onUpdate(item.quantity + 1)}
                className="w-7 h-7 flex items-center justify-center rounded-r-lg border border-[var(--brand-border)] hover:bg-[var(--brand-border)] transition-colors text-lg leading-none"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          ) : (
            <button
              onClick={onMoveToCart}
              className="text-xs text-[var(--brand-primary)] font-medium hover:underline"
            >
              {lang === 'bn' ? 'কার্টে যোগ করুন' : 'Move to Cart'}
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 mt-0.5">
          {!isSaved && onSaveLater && (
            <button
              onClick={onSaveLater}
              className="text-[11px] text-[var(--brand-ink-muted)] hover:text-[var(--brand-ink)] transition-colors"
            >
              {lang === 'bn' ? 'পরে কিনুন' : 'Save for later'}
            </button>
          )}
          <button
            onClick={onRemove}
            className="text-[11px] text-[var(--brand-primary)] hover:underline transition-colors"
          >
            {lang === 'bn' ? 'মুছুন' : 'Remove'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Coupon Input ─────────────────────────────────────────────────────────────

function CouponInput({ lang }: { lang: 'en' | 'bn' }) {
  const [code, setCode] = React.useState('');
  const [status, setStatus] = React.useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = React.useState('');

  const apply = async () => {
    if (!code.trim()) return;
    setStatus('loading');
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (data.data?.valid) {
        setStatus('success');
        setMessage(lang === 'bn' ? 'কুপন প্রয়োগ হয়েছে!' : 'Coupon applied!');
      } else {
        setStatus('error');
        setMessage(data.data?.error ?? (lang === 'bn' ? 'অবৈধ কুপন' : 'Invalid coupon'));
      }
    } catch {
      setStatus('error');
      setMessage(lang === 'bn' ? 'ত্রুটি হয়েছে' : 'Something went wrong');
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex gap-2">
        <input
          type="text"
          value={code}
          onChange={e => { setCode(e.target.value.toUpperCase()); setStatus('idle'); }}
          onKeyDown={e => e.key === 'Enter' && apply()}
          placeholder={lang === 'bn' ? 'কুপন কোড' : 'Coupon code'}
          className="input-base flex-1 py-2.5 text-sm uppercase placeholder:normal-case placeholder:text-[var(--brand-ink-faint)]"
          maxLength={30}
        />
        <button
          onClick={apply}
          disabled={status === 'loading' || !code.trim()}
          className="btn-secondary py-2.5 px-4 text-sm rounded-xl disabled:opacity-40"
        >
          {status === 'loading' ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          ) : (lang === 'bn' ? 'প্রয়োগ' : 'Apply')}
        </button>
      </div>
      {message && (
        <p className={`text-xs ${status === 'success' ? 'text-green-600' : 'text-[var(--brand-primary)]'}`}>
          {status === 'success' ? '✓ ' : '✗ '}{message}
        </p>
      )}
    </div>
  );
}
