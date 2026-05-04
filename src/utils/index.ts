// src/utils/index.ts
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// ─── Class name merging ───────────────────────────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Price formatting ─────────────────────────────────────────────────────────
export function formatPrice(amount: number, currency = 'BDT', locale = 'en-BD'): string {
  if (currency === 'BDT') {
    return `৳${Math.round(amount).toLocaleString(locale)}`;
  }
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
}

export function getEffectivePrice(product: {
  base_price: number;
  sale_price?: number | null;
  dynamic_price?: number | null;
}): number {
  return product.dynamic_price ?? product.sale_price ?? product.base_price;
}

export function getDiscountPercent(original: number, final: number): number {
  if (original <= 0 || final >= original) return 0;
  return Math.round(((original - final) / original) * 100);
}

// ─── Slug generation ──────────────────────────────────────────────────────────
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ─── Date formatting ──────────────────────────────────────────────────────────
export function formatDate(
  dateStr: string,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' },
  locale = 'en-BD'
): string {
  return new Date(dateStr).toLocaleDateString(locale, options);
}

export function formatDateTime(dateStr: string, locale = 'en-BD'): string {
  return new Date(dateStr).toLocaleString(locale, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function timeAgo(dateStr: string): string {
  const now  = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.floor((now - then) / 1000);

  if (diff < 60)   return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

// ─── String helpers ───────────────────────────────────────────────────────────
export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen).trimEnd() + '…';
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function titleCase(str: string): string {
  return str.replace(/\b\w/g, c => c.toUpperCase());
}

// ─── Order helpers ────────────────────────────────────────────────────────────
export function getOrderStatusLabel(status: string, lang: 'en' | 'bn' = 'en'): string {
  const labels: Record<string, { en: string; bn: string }> = {
    pending:           { en: 'Order Placed',     bn: 'অর্ডার করা হয়েছে' },
    confirmed:         { en: 'Confirmed',         bn: 'নিশ্চিত হয়েছে'    },
    packed:            { en: 'Packed',            bn: 'প্যাক করা হয়েছে'  },
    shipped:           { en: 'Shipped',           bn: 'পাঠানো হয়েছে'     },
    out_for_delivery:  { en: 'Out for Delivery',  bn: 'ডেলিভারিতে আছে'  },
    delivered:         { en: 'Delivered',         bn: 'ডেলিভারি হয়েছে'   },
    cancelled:         { en: 'Cancelled',         bn: 'বাতিল হয়েছে'      },
    returned:          { en: 'Returned',          bn: 'ফেরত দেওয়া হয়েছে' },
  };
  return labels[status]?.[lang] ?? status;
}

// ─── Validation helpers ───────────────────────────────────────────────────────
export function isValidPhone(phone: string): boolean {
  // Bangladesh phone: 01XXXXXXXXX (11 digits)
  return /^01[3-9]\d{8}$/.test(phone.replace(/\s+/g, ''));
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidBDPostalCode(code: string): boolean {
  return /^\d{4}$/.test(code);
}

// ─── Array helpers ────────────────────────────────────────────────────────────
export function groupBy<T>(arr: T[], key: keyof T): Record<string, T[]> {
  return arr.reduce((acc, item) => {
    const k = String(item[key]);
    (acc[k] = acc[k] || []).push(item);
    return acc;
  }, {} as Record<string, T[]>);
}

export function unique<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

export function chunk<T>(arr: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(arr.length / size) }, (_, i) =>
    arr.slice(i * size, i * size + size)
  );
}

// ─── Local storage helpers (client-only) ─────────────────────────────────────
export function getLocalStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const item = window.localStorage.getItem(key);
    return item ? (JSON.parse(item) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function setLocalStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be full
  }
}

// ─── API helpers ──────────────────────────────────────────────────────────────
export async function apiFetch<T>(
  url: string,
  options?: RequestInit
): Promise<{ data: T | null; error: string | null }> {
  try {
    const res  = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...options?.headers } });
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error ?? `HTTP ${res.status}` };
    return { data: json.data ?? json, error: null };
  } catch (err: any) {
    return { data: null, error: err.message ?? 'Network error' };
  }
}

// ─── Image helpers ────────────────────────────────────────────────────────────
export function getProductImageUrl(
  media: Array<{ url: string; is_primary: boolean; type: string }> | undefined,
  preferPrimary = true
): string | null {
  if (!media || media.length === 0) return null;
  const images = media.filter(m => m.type === 'image');
  if (images.length === 0) return null;
  if (preferPrimary) {
    return images.find(m => m.is_primary)?.url ?? images[0]?.url ?? null;
  }
  return images[0]?.url ?? null;
}

// ─── SEO helpers ──────────────────────────────────────────────────────────────
export function buildProductJsonLd(product: {
  name_en: string;
  description_en?: string | null;
  brand?: string | null;
  base_price: number;
  sale_price?: number | null;
  dynamic_price?: number | null;
  avg_rating?: number;
  review_count?: number;
  media?: Array<{ url: string; type: string }>;
}) {
  const price = product.dynamic_price ?? product.sale_price ?? product.base_price;
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name_en,
    description: product.description_en ?? undefined,
    brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
    image: product.media?.filter(m => m.type === 'image').map(m => m.url) ?? [],
    offers: {
      '@type': 'Offer',
      price,
      priceCurrency: 'BDT',
      availability: 'https://schema.org/InStock',
      seller: { '@type': 'Organization', name: 'ShopSeeMe' },
    },
    aggregateRating: product.review_count && product.review_count > 0 ? {
      '@type': 'AggregateRating',
      ratingValue: product.avg_rating,
      reviewCount: product.review_count,
    } : undefined,
  };
}

// ─── Analytics event helpers ─────────────────────────────────────────────────
export function trackEvent(
  eventName: string,
  params?: Record<string, unknown>
): void {
  if (typeof window === 'undefined') return;
  if ((window as any).gtag) {
    (window as any).gtag('event', eventName, params);
  }
}

export const AnalyticsEvents = {
  VIEW_PRODUCT:     'view_item',
  ADD_TO_CART:      'add_to_cart',
  REMOVE_FROM_CART: 'remove_from_cart',
  BEGIN_CHECKOUT:   'begin_checkout',
  PURCHASE:         'purchase',
  ADD_TO_WISHLIST:  'add_to_wishlist',
  SEARCH:           'search',
  SIGN_UP:          'sign_up',
  LOGIN:            'login',
} as const;

// ─── Cookie helpers (client-side) ────────────────────────────────────────────
export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setCookie(name: string, value: string, days = 30): void {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}
