// src/store/cart.store.ts
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface CartState {
  cart: {
    id?: string;
    items?: any[];
    saved_items?: any[];
    coupon?: any;
    summary?: { item_count: number; subtotal: number };
  } | null;
  loading: boolean;
  error: string | null;

  fetchCart: () => Promise<void>;
  addItem: (productId: string, variantId?: string, quantity?: number) => Promise<void>;
  updateItem: (itemId: string, quantity: number, savedForLater?: boolean) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<{ success: boolean; error?: string }>;
  clearCart: () => Promise<void>;
  setCart: (cart: any) => void;
}

export const useCartStore = create<CartState>()(
  devtools(
    (set, get) => ({
      cart: null,
      loading: false,
      error: null,

      setCart: (cart) => set({ cart }),

      fetchCart: async () => {
        set({ loading: true, error: null });
        try {
          const res = await fetch('/api/cart');
          const data = await res.json();
          set({ cart: data.data, loading: false });
        } catch (err) {
          set({ error: 'Failed to load cart', loading: false });
        }
      },

      addItem: async (productId, variantId, quantity = 1) => {
        // Optimistic update skipped for correctness; show loading state
        set({ loading: true });
        try {
          const res = await fetch('/api/cart', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ product_id: productId, variant_id: variantId, quantity }),
          });
          if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Failed to add item');
          }
          await get().fetchCart();
        } catch (err: any) {
          set({ error: err.message, loading: false });
          throw err;
        }
      },

      updateItem: async (itemId, quantity, savedForLater) => {
        // Optimistic update
        const prev = get().cart;
        if (prev?.items) {
          const updatedItems = prev.items.map(i =>
            i.id === itemId
              ? { ...i, quantity, saved_for_later: savedForLater ?? i.saved_for_later, line_total: i.unit_price * quantity }
              : i
          ).filter(i => i.quantity > 0);
          const activeItems = updatedItems.filter(i => !i.saved_for_later);
          set({
            cart: {
              ...prev,
              items: updatedItems,
              summary: {
                item_count: activeItems.reduce((s: number, i: any) => s + i.quantity, 0),
                subtotal: activeItems.reduce((s: number, i: any) => s + i.line_total, 0),
              },
            },
          });
        }

        try {
          await fetch('/api/cart', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ item_id: itemId, quantity, saved_for_later: savedForLater }),
          });
          await get().fetchCart();
        } catch {
          set({ cart: prev });
        }
      },

      removeItem: async (itemId) => {
        const prev = get().cart;
        if (prev?.items) {
          const updatedItems = (prev.items ?? []).filter(i => i.id !== itemId);
          set({ cart: { ...prev, items: updatedItems } });
        }
        try {
          await fetch(`/api/cart?item_id=${itemId}`, { method: 'DELETE' });
          await get().fetchCart();
        } catch {
          set({ cart: prev });
        }
      },

      applyCoupon: async (code) => {
        try {
          const res = await fetch('/api/coupons/validate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code }),
          });
          const data = await res.json();
          if (data.data?.valid) {
            await get().fetchCart();
            return { success: true };
          }
          return { success: false, error: data.data?.error };
        } catch {
          return { success: false, error: 'Network error' };
        }
      },

      clearCart: async () => {
        set({ loading: true });
        try {
          await fetch('/api/cart?clear_all=true', { method: 'DELETE' });
          set({ cart: null, loading: false });
        } catch {
          set({ loading: false });
        }
      },
    }),
    { name: 'cart-store' }
  )
);
