'use client';

import { useEffect } from 'react';
import { useCartStore } from '@/store/cart.store';

// Initializes cart on app load — place inside RootLayout body
export function CartProvider({ children }: { children: React.ReactNode }) {
  const fetchCart = useCartStore(s => s.fetchCart);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  return <>{children}</>;
}
