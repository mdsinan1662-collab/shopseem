// src/hooks/index.ts
// Re-export all hooks for clean imports
export { useCartStore as useCart, useCartCount, useCartSubtotal, useCartLoading, useCartItems } from './useCart';
export { useDebounce }             from './useDebounce';
export { useMediaQuery }           from './useMediaQuery';
export { useLocalStorage }         from './useLocalStorage';
export { useIntersectionObserver } from './useIntersectionObserver';
export { useWishlist }             from './useWishlist';
export { useSearch }               from './useSearch';
