'use client';

import React, { useState, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useCartStore } from '@/store/cart.store';
import type { Product, ProductVariant } from '@/types';

interface ProductDetailProps {
  product: Product;
  lang?: 'en' | 'bn';
  isWishlisted?: boolean;
  onWishlist?: () => void;
}

export function ProductDetail({ product, lang = 'en', isWishlisted, onWishlist }: ProductDetailProps) {
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    product.variants?.[0] ?? null
  );
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(
    product.variants?.[0]?.color ?? null
  );
  const [mediaIdx, setMediaIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [addedToast, setAddedToast] = useState(false);
  const [thumbsScrollRef] = useState(React.createRef<HTMLDivElement>());

  const { addItem } = useCartStore();

  const name = lang === 'bn' ? (product.name_bn ?? product.name_en) : product.name_en;
  const description = lang === 'bn' ? (product.description_bn ?? product.description_en) : product.description_en;

  const allImages = product.media?.filter(m => m.type === 'image') ?? [];
  const allVideos = product.media?.filter(m => m.type === 'video') ?? [];
  const allMedia = [...allImages, ...allVideos];

  // Unique sizes and colors from variants
  const sizes = [...new Set(product.variants?.filter(v => v.size).map(v => v.size!))] ?? [];
  const colorVariants = product.variants?.filter((v, i, arr) =>
    v.color && arr.findIndex(x => x.color === v.color) === i
  ) ?? [];

  const effectivePrice = product.dynamic_price ?? product.sale_price ?? product.base_price;
  const originalPrice = (product.sale_price || product.dynamic_price) ? product.base_price : null;
  const variantPrice = selectedVariant ? effectivePrice + selectedVariant.price_offset : effectivePrice;
  const discountPct = originalPrice
    ? Math.round(((originalPrice - variantPrice) / originalPrice) * 100)
    : null;

  // Get inventory for selected variant
  const selectedInv = (selectedVariant as any)?.inventory;
  const availableStock = selectedInv
    ? selectedInv.quantity - selectedInv.reserved
    : 99;
  const isOutOfStock = availableStock <= 0;
  const isLowStock = availableStock > 0 && availableStock <= 5;

  const handleColorSelect = (color: string) => {
    setSelectedColor(color);
    setSelectedSize(null);
    const colorVariant = product.variants?.find(v => v.color === color);
    if (colorVariant && !selectedSize) {
      setSelectedVariant(colorVariant);
    }
  };

  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
    const variant = product.variants?.find(v =>
      v.size === size && (selectedColor ? v.color === selectedColor : true)
    );
    if (variant) setSelectedVariant(variant);
  };

  const handleAddToCart = useCallback(async () => {
    if (!selectedVariant && (sizes.length > 0 || colorVariants.length > 0)) {
      alert(lang === 'bn' ? 'দয়া করে সাইজ/রঙ বেছে নিন' : 'Please select size/color');
      return;
    }
    setAdding(true);
    try {
      await addItem(product.id, selectedVariant?.id, quantity);
      setAddedToast(true);
      setTimeout(() => setAddedToast(false), 3000);
    } catch (err: any) {
      alert(err.message ?? 'Failed to add to cart');
    } finally {
      setAdding(false);
    }
  }, [addItem, product.id, selectedVariant, quantity, sizes.length, colorVariants.length, lang]);

  const currentMedia = allMedia[mediaIdx];
  const isVideo = currentMedia?.type === 'video';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">

        {/* ── Media Gallery ── */}
        <div className="space-y-4">
          {/* Main media */}
          <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-[#F5F5F2]">
            {currentMedia ? (
              isVideo ? (
                <video
                  src={currentMedia.url}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <Image
                  src={currentMedia.url}
                  alt={currentMedia.alt_text ?? name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority
                />
              )
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[var(--brand-ink-faint)]">
                No image
              </div>
            )}

            {/* Nav arrows */}
            {allMedia.length > 1 && (
              <>
                <button
                  onClick={() => setMediaIdx(i => (i - 1 + allMedia.length) % allMedia.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow hover:scale-105 transition-transform"
                  aria-label="Previous"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={() => setMediaIdx(i => (i + 1) % allMedia.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow hover:scale-105 transition-transform"
                  aria-label="Next"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}

            {/* Badges overlay */}
            {product.badges?.length > 0 && (
              <div className="absolute top-4 left-4 flex flex-col gap-1.5">
                {product.badges.slice(0, 2).map(badge => (
                  <span key={badge} className={`badge badge-${badge.replace('_', '-')}`}>
                    {badge.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                ))}
              </div>
            )}

            {discountPct && discountPct > 0 && (
              <div className="absolute top-4 right-4 bg-[var(--brand-primary)] text-white text-sm font-bold px-3 py-1 rounded-full">
                -{discountPct}%
              </div>
            )}
          </div>

          {/* Thumbnails */}
          {allMedia.length > 1 && (
            <div ref={thumbsScrollRef} className="flex gap-2 overflow-x-auto thin-scroll pb-1">
              {allMedia.map((m, i) => (
                <button
                  key={m.id}
                  onClick={() => setMediaIdx(i)}
                  className={`relative flex-shrink-0 w-16 h-20 rounded-xl overflow-hidden border-2 transition-all duration-150 ${
                    i === mediaIdx
                      ? 'border-[var(--brand-primary)] shadow-md scale-105'
                      : 'border-transparent hover:border-[var(--brand-border-dark)]'
                  }`}
                >
                  {m.type === 'video' ? (
                    <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                      <svg className="w-5 h-5 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                      </svg>
                    </div>
                  ) : (
                    <Image src={m.url} alt="" fill className="object-cover" sizes="64px" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Product Info ── */}
        <div className="space-y-6">
          {/* Breadcrumb */}
          {product.category && (
            <nav className="flex items-center gap-2 text-xs text-[var(--brand-ink-muted)]">
              <Link href="/" className="hover:text-[var(--brand-ink)]">Home</Link>
              <span>/</span>
              <Link href="/products" className="hover:text-[var(--brand-ink)]">
                {lang === 'bn' ? 'পণ্য' : 'Products'}
              </Link>
              <span>/</span>
              <Link href={`/products?category=${product.category.slug}`} className="hover:text-[var(--brand-ink)]">
                {product.category.name_en}
              </Link>
            </nav>
          )}

          {/* Brand + name */}
          {product.brand && (
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--brand-ink-faint)]">
              {product.brand}
            </p>
          )}
          <h1 className="font-display font-bold text-2xl sm:text-3xl leading-tight text-[var(--brand-ink)]">
            {name}
          </h1>

          {/* Rating */}
          {product.review_count > 0 && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-0.5">
                {[1,2,3,4,5].map(s => (
                  <svg key={s} viewBox="0 0 20 20" className={`w-4 h-4 ${s <= Math.round(product.avg_rating) ? 'star-filled' : 'star-empty'}`} fill="currentColor">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                  </svg>
                ))}
              </div>
              <span className="text-sm font-medium">{product.avg_rating.toFixed(1)}</span>
              <a href="#reviews" className="text-sm text-[var(--brand-ink-muted)] hover:text-[var(--brand-primary)] underline underline-offset-2">
                ({product.review_count} {lang === 'bn' ? 'রিভিউ' : 'reviews'})
              </a>
              {product.total_sold > 0 && (
                <span className="text-sm text-[var(--brand-ink-muted)]">
                  · {product.total_sold.toLocaleString()} {lang === 'bn' ? 'বিক্রি' : 'sold'}
                </span>
              )}
            </div>
          )}

          {/* Price */}
          <div className="flex items-end gap-3">
            <span className="font-display font-bold text-3xl text-[var(--brand-ink)]">
              ৳{variantPrice.toLocaleString('en-BD')}
            </span>
            {originalPrice && originalPrice !== variantPrice && (
              <span className="text-lg text-[var(--brand-ink-faint)] line-through mb-0.5">
                ৳{originalPrice.toLocaleString('en-BD')}
              </span>
            )}
            {discountPct && discountPct > 0 && (
              <span className="badge badge-sale mb-0.5">Save {discountPct}%</span>
            )}
          </div>

          {/* Stock status */}
          {isOutOfStock ? (
            <div className="flex items-center gap-2 text-[var(--brand-primary)] text-sm font-medium">
              <span className="w-2 h-2 rounded-full bg-[var(--brand-primary)] flex-shrink-0" />
              {lang === 'bn' ? 'স্টক শেষ' : 'Out of Stock'}
            </div>
          ) : isLowStock ? (
            <div className="flex items-center gap-2 text-orange-500 text-sm font-medium">
              <span className="w-2 h-2 rounded-full bg-orange-500 flex-shrink-0 animate-pulse" />
              {lang === 'bn' ? `মাত্র ${availableStock}টি বাকি!` : `Only ${availableStock} left in stock!`}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[var(--brand-secondary)] text-sm font-medium">
              <span className="w-2 h-2 rounded-full bg-[var(--brand-secondary)] flex-shrink-0" />
              {lang === 'bn' ? 'স্টকে আছে' : 'In Stock'}
            </div>
          )}

          {/* Color selection */}
          {colorVariants.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[var(--brand-ink)]">
                  {lang === 'bn' ? 'রঙ' : 'Color'}
                  {selectedColor && <span className="font-normal text-[var(--brand-ink-muted)] ml-2">— {selectedColor}</span>}
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {colorVariants.map(v => (
                  <button
                    key={v.id}
                    onClick={() => handleColorSelect(v.color!)}
                    className={`w-9 h-9 rounded-full border-2 transition-all duration-150 hover:scale-110 ${
                      selectedColor === v.color
                        ? 'border-[var(--brand-ink)] shadow-md scale-105'
                        : 'border-white shadow ring-1 ring-[var(--brand-border-dark)]'
                    }`}
                    style={{ backgroundColor: v.color_hex ?? v.color ?? '#ccc' }}
                    title={v.color ?? ''}
                    aria-label={`Select color: ${v.color}`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Size selection */}
          {sizes.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[var(--brand-ink)]">
                  {lang === 'bn' ? 'সাইজ' : 'Size'}
                  {selectedSize && <span className="font-normal text-[var(--brand-ink-muted)] ml-2">— {selectedSize}</span>}
                </p>
                <button className="text-xs text-[var(--brand-primary)] hover:underline flex items-center gap-1">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                  {lang === 'bn' ? 'সাইজ গাইড' : 'Size Guide'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {sizes.map(size => {
                  const v = product.variants?.find(v => v.size === size && (selectedColor ? v.color === selectedColor : true));
                  const inv = (v as any)?.inventory;
                  const inStock = !inv || (inv.quantity - inv.reserved) > 0;
                  return (
                    <button
                      key={size}
                      onClick={() => inStock && handleSizeSelect(size)}
                      disabled={!inStock}
                      className={`relative px-4 py-2.5 rounded-xl text-sm font-medium border-1.5 transition-all duration-150 ${
                        selectedSize === size
                          ? 'border-[var(--brand-ink)] bg-[var(--brand-ink)] text-white'
                          : inStock
                          ? 'border-[var(--brand-border-dark)] text-[var(--brand-ink)] hover:border-[var(--brand-ink)]'
                          : 'border-[var(--brand-border)] text-[var(--brand-ink-faint)] cursor-not-allowed'
                      }`}
                      aria-label={`Size ${size}${!inStock ? ' (out of stock)' : ''}`}
                    >
                      {size}
                      {!inStock && (
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="absolute inset-x-1 h-px bg-[var(--brand-border-dark)] rotate-[-8deg]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity */}
          <div className="flex items-center gap-4">
            <p className="text-sm font-semibold">{lang === 'bn' ? 'পরিমাণ' : 'Quantity'}</p>
            <div className="flex items-center border border-[var(--brand-border-dark)] rounded-xl overflow-hidden">
              <button
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                className="w-11 h-11 flex items-center justify-center text-xl hover:bg-[var(--brand-border)] transition-colors"
              >−</button>
              <span className="w-12 text-center font-medium text-sm">{quantity}</span>
              <button
                onClick={() => setQuantity(q => Math.min(availableStock, q + 1))}
                disabled={quantity >= availableStock}
                className="w-11 h-11 flex items-center justify-center text-xl hover:bg-[var(--brand-border)] transition-colors disabled:opacity-40"
              >+</button>
            </div>
          </div>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleAddToCart}
              disabled={adding || isOutOfStock}
              className="btn-primary flex-1 py-4 text-base rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {adding ? (
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                  {isOutOfStock
                    ? (lang === 'bn' ? 'স্টক নেই' : 'Out of Stock')
                    : (lang === 'bn' ? 'কার্টে যোগ করুন' : 'Add to Cart')}
                </>
              )}
            </button>

            <button
              onClick={onWishlist}
              className={`btn-secondary py-4 px-5 rounded-2xl ${isWishlisted ? 'border-[var(--brand-primary)] text-[var(--brand-primary)]' : ''}`}
              aria-label="Add to wishlist"
            >
              <svg viewBox="0 0 24 24" className={`w-5 h-5 ${isWishlisted ? 'fill-[var(--brand-primary)]' : 'fill-none'}`} stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </button>
          </div>

          {/* Trust badges */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { icon: '🔄', label: lang === 'bn' ? '৩০ দিনের রিটার্ন' : '30-Day Returns' },
              { icon: '🔒', label: lang === 'bn' ? 'নিরাপদ পেমেন্ট' : 'Secure Payment' },
              { icon: '🚚', label: lang === 'bn' ? 'দ্রুত ডেলিভারি' : 'Fast Delivery' },
            ].map((b, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-[var(--brand-border)] text-center">
                <span className="text-xl">{b.icon}</span>
                <span className="text-[11px] font-medium text-[var(--brand-ink-muted)]">{b.label}</span>
              </div>
            ))}
          </div>

          {/* Description */}
          {description && (
            <div className="border-t border-[var(--brand-border)] pt-5 space-y-2">
              <h3 className="font-semibold text-sm uppercase tracking-wider text-[var(--brand-ink-muted)]">
                {lang === 'bn' ? 'পণ্যের বিবরণ' : 'Description'}
              </h3>
              <div className="text-sm text-[var(--brand-ink-muted)] leading-relaxed prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: description }} />
            </div>
          )}

          {/* Details */}
          <div className="border-t border-[var(--brand-border)] pt-5 space-y-2">
            {[
              product.material && { label: lang === 'bn' ? 'কাপড়' : 'Material', value: product.material },
              product.care_instructions && { label: lang === 'bn' ? 'যত্নের নির্দেশনা' : 'Care', value: product.care_instructions },
              product.country_of_origin && { label: lang === 'bn' ? 'উৎপাদিত' : 'Made In', value: product.country_of_origin },
            ].filter(Boolean).map((d: any) => (
              <div key={d.label} className="flex gap-4 text-sm">
                <span className="font-medium text-[var(--brand-ink-muted)] w-28 flex-shrink-0">{d.label}</span>
                <span className="text-[var(--brand-ink)]">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Added to cart toast */}
      {addedToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[var(--brand-secondary)] text-white px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3 animate-slide-in-right">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <span className="text-sm font-medium">
            {lang === 'bn' ? 'কার্টে যোগ হয়েছে!' : 'Added to cart!'}
          </span>
        </div>
      )}
    </div>
  );
}
