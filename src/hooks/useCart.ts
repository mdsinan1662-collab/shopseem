// src/hooks/useCart.ts
// Convenience re-export of cart store with typed selector helpers
import { useCartStore } from '@/store/cart.store';

export { useCartStore as useCart };

// Typed selectors for common use cases
export function useCartCount(): number {
  return useCartStore(s => s.cart?.summary?.item_count ?? 0);
}

export function useCartSubtotal(): number {
  return useCartStore(s => s.cart?.summary?.subtotal ?? 0);
}

export function useCartLoading(): boolean {
  return useCartStore(s => s.loading);
}

export function useCartItems() {
  return useCartStore(s => s.cart?.items?.filter((i: any) => !i.saved_for_later) ?? []);
}
