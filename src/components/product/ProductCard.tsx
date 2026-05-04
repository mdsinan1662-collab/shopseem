'use client';

import React, { useState, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { Product } from '@/types';

interface ProductCardProps {
  product: Product;
  lang?: 'en' | 'bn';
  priority?: boolean;
  onWishlist?: (productId: string) => void;
  isWishlisted?: boolean;
}

const BADGE_CONFIG = {
  best_seller: { label: 'Best Seller', labelBn: 'সেরা বিক্রয়', class: 'badge-best-seller' },
  new_arrival: { label: 'New', labelBn: 'নতুন', class: 'badge-new' },
  sale: { label: 'Sale', labelBn: 'ছাড়', class: 'badge-sale' },
  limited_stock: { label: 'Limited', labelBn: 'সীমিত', class: 'badge-limited' },
  trending: { label: 'Trending', labelBn: 'ট্রেন্ডিং', class: 'badge-trending' },
  exclusive: { label: 'Exclusive', labelBn: 'এক্সক্লুসিভ', class: 'badge-exclusive' },
};

export function ProductCard({
  product,
  lang = 'en',
  priority = false,
  onWishlist,
  isWishlisted = false,
}: ProductCardProps) {
  const [imgIndex, setImgIndex] = useState(0);
  const [imgError, setImgError] = useState(false);
  const [wishlistAnimating, setWishlistAnimating] = useState(false);

  const images = product.media?.filter(m => m.type === 'image') ?? [];
  const primaryImg = images.find(m => m.is_primary) ?? images[0];
  const secondaryImg = images[1];

  const name = lang === 'bn' ? (product.name_bn ?? product.name_en) : product.name_en;
  const effectivePrice = product.dynamic_price ?? product.sale_price ?? product.base_price;
  const originalPrice = product.sale_price ? product.base_price : null;
  const discountPct = originalPrice
    ? Math.round(((originalPrice - effectivePrice) / originalPrice) * 100)
    : null;

  const primaryBadge = product.badges?.[0];
  const availableSizes = [...new Set(
    product.variants?.filter(v => v.is_active && v.size).map(v => v.size!)
  )];
  const availableColors = [...new Set(
    product.variants?.filter(v => v.is_active && v.color_hex).map(v => v.color_hex!)
  )].slice(0, 5);

  const hasStock = product.variants?.some(v => {
    const inv = (v as any).inventory;
    return inv ? (inv.quantity - inv.reserved) > 0 : true;
  }) ?? true;

  const handleWishlist = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setWishlistAnimating(true);
    onWishlist?.(product.id);
    setTimeout(() => setWishlistAnimating(false), 600);
  }, [onWishlist, product.id]);

  return (
    <Link
      href={`/products/${product.slug}`}
      className="product-card group relative flex flex-col rounded-2xl overflow-hidden bg-white border border-[var(--brand-border)] hover:border-[var(--brand-border-dark)] hover:shadow-lg transition-all duration-300"
    >
      {/* Image area */}
      <div className="product-card-img relative aspect-[3/4] bg-[#F5F5F2] overflow-hidden">
        {/* Primary image */}
        {primaryImg && !imgError ? (
          <Image
            src={primaryImg.url}
            alt={primaryImg.alt_text ?? name}
            fill
            className={`object-cover transition-all duration-500 ${
              secondaryImg && imgIndex === 1 ? 'opacity-0' : 'opacity-100'
            }`}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            priority={priority}
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F5F5F2]">
            <svg className="w-12 h-12 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
        )}

        {/* Secondary image on hover */}
        {secondaryImg && (
          <Image
            src={secondaryImg.url}
            alt={secondaryImg.alt_text ?? name}
            fill
            className={`object-cover absolute inset-0 transition-all duration-500 ${
              imgIndex === 1 ? 'opacity-100' : 'opacity-0'
            }`}
            sizes="(max-width: 640px) 50vw, 25vw"
            onMouseEnter={() => setImgIndex(1)}
            onMouseLeave={() => setImgIndex(0)}
          />
        )}

        {/* Hover alt image trigger overlay */}
        {secondaryImg && (
          <div
            className="absolute inset-0 z-10"
            onMouseEnter={() => setImgIndex(1)}
            onMouseLeave={() => setImgIndex(0)}
          />
        )}

        {/* Badges */}
        {primaryBadge && (
          <div className="absolute top-3 left-3 z-20">
            <span className={`badge ${BADGE_CONFIG[primaryBadge]?.class ?? 'badge-new'}`}>
              {lang === 'bn'
                ? BADGE_CONFIG[primaryBadge]?.labelBn
                : BADGE_CONFIG[primaryBadge]?.label}
            </span>
          </div>
        )}

        {/* Discount badge */}
        {discountPct && discountPct > 0 && (
          <div className="absolute top-3 right-3 z-20">
            <span className="badge badge-sale font-bold">
              -{discountPct}%
            </span>
          </div>
        )}

        {/* Out of stock overlay */}
        {!hasStock && (
          <div className="absolute inset-0 z-20 bg-black/30 flex items-center justify-center">
            <span className="bg-white text-[var(--brand-ink)] text-xs font-semibold px-3 py-1.5 rounded-full">
              {lang === 'bn' ? 'স্টক শেষ' : 'Out of Stock'}
            </span>
          </div>
        )}

        {/* Wishlist button */}
        <button
          onClick={handleWishlist}
          className="absolute top-3 right-3 z-30 w-8 h-8 flex items-center justify-center rounded-full bg-white/90 backdrop-blur-sm shadow-sm opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110"
          style={{ opacity: isWishlisted ? 1 : undefined }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <svg
            viewBox="0 0 24 24"
            className={`w-4 h-4 transition-all duration-300 ${
              wishlistAnimating ? 'scale-125' : ''
            } ${isWishlisted ? 'fill-[var(--brand-primary)] text-[var(--brand-primary)]' : 'fill-none text-gray-600'}`}
            stroke="currentColor"
            strokeWidth={isWishlisted ? 0 : 2}
          >
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
        </button>

        {/* Image dots */}
        {images.length > 1 && (
          <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            {images.slice(0, 4).map((_, i) => (
              <div
                key={i}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  i === imgIndex ? 'bg-white w-4' : 'bg-white/60'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Info area */}
      <div className="flex flex-col flex-1 p-3 gap-1.5">
        {/* Brand */}
        {product.brand && (
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--brand-ink-faint)]">
            {product.brand}
          </p>
        )}

        {/* Name */}
        <h3 className="font-medium text-sm leading-snug line-clamp-2 text-[var(--brand-ink)] group-hover:text-[var(--brand-primary)] transition-colors duration-150">
          {name}
        </h3>

        {/* Rating */}
        {product.review_count > 0 && (
          <div className="flex items-center gap-1">
            <div className="flex items-center">
              {[1, 2, 3, 4, 5].map(star => (
                <svg key={star} viewBox="0 0 20 20" className={`w-3 h-3 ${
                  star <= Math.round(product.avg_rating) ? 'star-filled' : 'star-empty'
                }`} fill="currentColor">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <span className="text-[11px] text-[var(--brand-ink-faint)]">({product.review_count})</span>
          </div>
        )}

        {/* Color swatches */}
        {availableColors.length > 0 && (
          <div className="flex items-center gap-1">
            {availableColors.map((hex, i) => (
              <div
                key={i}
                className="w-3.5 h-3.5 rounded-full border border-white shadow-sm ring-1 ring-gray-200"
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
            {availableColors.length < (product.variants?.filter(v => v.color_hex).length ?? 0) && (
              <span className="text-[10px] text-[var(--brand-ink-faint)]">
                +{(product.variants?.filter(v => v.color_hex).length ?? 0) - availableColors.length}
              </span>
            )}
          </div>
        )}

        {/* Sizes */}
        {availableSizes.length > 0 && availableSizes.length <= 6 && (
          <div className="flex flex-wrap gap-1">
            {availableSizes.map(size => (
              <span key={size} className="text-[10px] border border-[var(--brand-border)] rounded px-1.5 py-0.5 text-[var(--brand-ink-muted)]">
                {size}
              </span>
            ))}
          </div>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Price */}
        <div className="flex items-baseline gap-2 mt-1">
          <span className="font-bold text-base text-[var(--brand-ink)]">
            ৳{effectivePrice.toLocaleString('en-BD')}
          </span>
          {originalPrice && originalPrice !== effectivePrice && (
            <span className="text-xs text-[var(--brand-ink-faint)] line-through">
              ৳{originalPrice.toLocaleString('en-BD')}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

// Skeleton loader
export function ProductCardSkeleton() {
  return (
    <div className="rounded-2xl overflow-hidden bg-white border border-[var(--brand-border)]">
      <div className="aspect-[3/4] skeleton" />
      <div className="p-3 space-y-2">
        <div className="skeleton h-3 w-16 rounded" />
        <div className="skeleton h-4 w-full rounded" />
        <div className="skeleton h-4 w-3/4 rounded" />
        <div className="skeleton h-5 w-24 rounded mt-2" />
      </div>
    </div>
  );
}
