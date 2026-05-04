'use client';
import { useState, useEffect, useCallback } from 'react';

export function useWishlist() {
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/wishlist')
      .then(r => r.json())
      .then(d => {
        const ids = (d.data ?? []).map((i: any) => i.product_id);
        setWishlistIds(new Set(ids));
      })
      .catch(() => {});
  }, []);

  const toggle = useCallback(async (productId: string, variantId?: string) => {
    const isWishlisted = wishlistIds.has(productId);
    setWishlistIds(prev => {
      const next = new Set(prev);
      isWishlisted ? next.delete(productId) : next.add(productId);
      return next;
    });
    if (isWishlisted) {
      await fetch(`/api/wishlist?product_id=${productId}`, { method: 'DELETE' });
    } else {
      await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId, variant_id: variantId }),
      });
    }
  }, [wishlistIds]);

  return { wishlistIds, toggle, isWishlisted: (id: string) => wishlistIds.has(id), loading };
}
