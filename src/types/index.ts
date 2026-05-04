// ============================================================
// ShopSeeMe - TypeScript Types
// ============================================================

export type UserRole = 'customer' | 'admin' | 'super_admin' | 'warehouse_staff';
export type OrderStatus = 'pending' | 'confirmed' | 'packed' | 'shipped' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'returned';
export type PaymentMethod = 'sslcommerz' | 'cod' | 'bkash' | 'nagad' | 'bank_transfer';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';
export type ReturnStatus = 'requested' | 'approved' | 'rejected' | 'picked_up' | 'refunded';
export type ProductBadge = 'best_seller' | 'new_arrival' | 'sale' | 'limited_stock' | 'trending' | 'exclusive';
export type MediaType = 'image' | 'video';
export type DiscountType = 'percentage' | 'fixed' | 'free_shipping' | 'buy_x_get_y';
export type AddressType = 'home' | 'office' | 'other';
export type NotificationType = 'order_update' | 'restock' | 'price_drop' | 'promo' | 'review_reply';
export type Lang = 'en' | 'bn';

// ============================================================
// PROFILE
// ============================================================

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  preferred_lang: Lang;
  date_of_birth: string | null;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say' | null;
  newsletter_opt_in: boolean;
  is_verified: boolean;
  last_login_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string | null;
  type: AddressType;
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  district: string;
  division: string;
  postal_code: string | null;
  country: string;
  is_default: boolean;
  created_at: string;
}

// ============================================================
// PRODUCT
// ============================================================

export interface Category {
  id: string;
  parent_id: string | null;
  name_en: string;
  name_bn: string | null;
  slug: string;
  description: string | null;
  image_url: string | null;
  icon: string | null;
  is_active: boolean;
  sort_order: number;
  children?: Category[];
}

export interface Product {
  id: string;
  category_id: string | null;
  name_en: string;
  name_bn: string | null;
  slug: string;
  description_en: string | null;
  description_bn: string | null;
  brand: string | null;
  sku_prefix: string | null;
  base_price: number;
  sale_price: number | null;
  cost_price: number | null;
  currency: string;
  badges: ProductBadge[];
  tags: string[];
  material: string | null;
  care_instructions: string | null;
  weight_grams: number | null;
  is_active: boolean;
  is_featured: boolean;
  avg_rating: number;
  review_count: number;
  total_sold: number;
  view_count: number;
  dynamic_price: number | null;
  meta_title: string | null;
  meta_desc: string | null;
  created_at: string;
  updated_at: string;

  // Relations
  category?: Category;
  variants?: ProductVariant[];
  media?: ProductMedia[];
  inventory?: Inventory[];
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  size: string | null;
  color: string | null;
  color_hex: string | null;
  price_offset: number;
  is_active: boolean;
  sort_order: number;
  inventory?: Inventory;
}

export interface ProductMedia {
  id: string;
  product_id: string;
  variant_id: string | null;
  type: MediaType;
  url: string;
  thumbnail_url: string | null;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
}

export interface Inventory {
  id: string;
  variant_id: string;
  quantity: number;
  reserved: number;
  reorder_point: number;
  reorder_qty: number;
  warehouse_loc: string | null;
  last_restocked: string | null;
  // computed
  available?: number; // quantity - reserved
}

// ============================================================
// CART
// ============================================================

export interface Cart {
  id: string;
  user_id: string | null;
  session_id: string | null;
  coupon_id: string | null;
  created_at: string;
  updated_at: string;
  items?: CartItem[];
  coupon?: Coupon;
}

export interface CartItem {
  id: string;
  cart_id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  saved_for_later: boolean;
  added_at: string;
  // joined
  product?: Product;
  variant?: ProductVariant;
}

export interface CartSummary {
  items: CartItemEnriched[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  coupon?: Coupon;
  delivery_zone?: DeliveryZone;
}

export interface CartItemEnriched extends CartItem {
  unit_price: number;
  line_total: number;
  in_stock: boolean;
  product: Product;
  variant?: ProductVariant;
}

// ============================================================
// WISHLIST
// ============================================================

export interface WishlistItem {
  id: string;
  user_id: string;
  product_id: string;
  variant_id: string | null;
  added_at: string;
  product?: Product;
  variant?: ProductVariant;
}

// ============================================================
// ORDERS
// ============================================================

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  guest_email: string | null;
  guest_phone: string | null;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  tax_amount: number;
  total_amount: number;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  coupon_id: string | null;
  coupon_code: string | null;
  shipping_address: AddressSnapshot;
  billing_address: AddressSnapshot | null;
  delivery_zone_id: string | null;
  estimated_delivery: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  courier: string | null;
  payment_ref: string | null;
  customer_note: string | null;
  is_cod: boolean;
  confirmed_at: string | null;
  packed_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;

  // Relations
  items?: OrderItem[];
  status_history?: OrderStatusHistory[];
}

export interface AddressSnapshot {
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  district: string;
  division: string;
  postal_code?: string;
  country: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string | null;
  product_name: string;
  variant_info: Record<string, string>;
  image_url: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  review_id: string | null;
  created_at: string;
  product?: Product;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  status: OrderStatus;
  note: string | null;
  updated_by: string | null;
  created_at: string;
}

// ============================================================
// CHECKOUT
// ============================================================

export interface CheckoutPayload {
  cart_id?: string;
  session_id?: string;
  guest_email?: string;
  guest_phone?: string;
  shipping_address: Omit<Address, 'id' | 'user_id' | 'created_at'>;
  billing_same_as_shipping: boolean;
  billing_address?: Omit<Address, 'id' | 'user_id' | 'created_at'>;
  payment_method: PaymentMethod;
  coupon_code?: string;
  customer_note?: string;
  delivery_zone_id: string;
}

export interface CheckoutSession {
  order_id: string;
  order_number: string;
  total_amount: number;
  payment_url?: string; // for SSLCommerz
  is_cod: boolean;
}

// ============================================================
// COUPON
// ============================================================

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  type: DiscountType;
  value: number;
  min_order_amount: number;
  max_discount_cap: number | null;
  usage_limit: number | null;
  used_count: number;
  per_user_limit: number | null;
  is_active: boolean;
  starts_at: string;
  expires_at: string | null;
}

export interface CouponValidation {
  valid: boolean;
  coupon_id?: string;
  type?: DiscountType;
  value?: number;
  max_cap?: number;
  error?: string;
  min_amount?: number;
  discount_amount?: number; // calculated
}

// ============================================================
// REVIEWS
// ============================================================

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  order_item_id: string | null;
  rating: number;
  title: string | null;
  body: string | null;
  is_verified: boolean;
  is_approved: boolean;
  helpful_count: number;
  media_urls: string[];
  created_at: string;
  updated_at: string;
  reviewer?: Pick<Profile, 'full_name' | 'avatar_url'>;
}

// ============================================================
// DELIVERY
// ============================================================

export interface DeliveryZone {
  id: string;
  name: string;
  districts: string[];
  base_fee: number;
  per_kg_fee: number;
  free_above: number | null;
  est_days_min: number;
  est_days_max: number;
  is_active: boolean;
}

// ============================================================
// RETURNS
// ============================================================

export interface Return {
  id: string;
  order_id: string;
  user_id: string;
  status: ReturnStatus;
  reason: string;
  description: string | null;
  media_urls: string[];
  refund_amount: number | null;
  refund_method: PaymentMethod | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  items?: ReturnItem[];
}

export interface ReturnItem {
  id: string;
  return_id: string;
  order_item_id: string;
  quantity: number;
  reason: string | null;
}

// ============================================================
// BUNDLES
// ============================================================

export interface Bundle {
  id: string;
  name_en: string;
  name_bn: string | null;
  description: string | null;
  slug: string;
  image_url: string | null;
  discount_type: DiscountType;
  discount_value: number;
  is_active: boolean;
  starts_at: string | null;
  expires_at: string | null;
  items?: BundleItem[];
}

export interface BundleItem {
  id: string;
  bundle_id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  product?: Product;
}

// ============================================================
// FLASH SALES
// ============================================================

export interface FlashSale {
  id: string;
  name: string;
  discount_type: DiscountType;
  discount_value: number;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  products?: FlashSaleProduct[];
}

export interface FlashSaleProduct {
  id: string;
  flash_sale_id: string;
  product_id: string;
  max_qty: number | null;
  sold_qty: number;
  product?: Product;
}

// ============================================================
// NOTIFICATIONS
// ============================================================

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  data: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

// ============================================================
// SEARCH
// ============================================================

export interface SearchParams {
  q?: string;
  category?: string;
  min_price?: number;
  max_price?: number;
  size?: string[];
  color?: string[];
  brand?: string;
  badge?: ProductBadge;
  sort?: 'relevance' | 'price_asc' | 'price_desc' | 'newest' | 'popular' | 'rating';
  page?: number;
  per_page?: number;
  lang?: Lang;
}

export interface SearchResult {
  products: Product[];
  total: number;
  page: number;
  per_page: number;
  facets?: SearchFacets;
}

export interface SearchFacets {
  categories: Array<{ id: string; name: string; count: number }>;
  sizes: Array<{ value: string; count: number }>;
  colors: Array<{ value: string; hex: string; count: number }>;
  brands: Array<{ value: string; count: number }>;
  price_range: { min: number; max: number };
}

// ============================================================
// ADMIN / ANALYTICS
// ============================================================

export interface AnalyticsSummary {
  revenue: {
    today: number;
    this_week: number;
    this_month: number;
    total: number;
  };
  orders: {
    today: number;
    pending: number;
    processing: number;
    delivered: number;
  };
  customers: {
    total: number;
    new_today: number;
    returning: number;
  };
  top_products: Array<{
    product: Product;
    total_sold: number;
    revenue: number;
  }>;
  conversion_rate: number;
  avg_order_value: number;
}

// ============================================================
// SSLCOMMERZ
// ============================================================

export interface SSLCommerzPayload {
  store_id: string;
  store_passwd: string;
  total_amount: number;
  currency: string;
  tran_id: string;
  success_url: string;
  fail_url: string;
  cancel_url: string;
  ipn_url: string;
  cus_name: string;
  cus_email: string;
  cus_phone: string;
  cus_add1: string;
  cus_city: string;
  cus_country: string;
  shipping_method: string;
  product_name: string;
  product_category: string;
  product_profile: string;
  ship_name: string;
  ship_add1: string;
  ship_city: string;
  ship_country: string;
  value_a?: string; // order_id
}

export interface SSLCommerzResponse {
  status: 'SUCCESS' | 'FAILED' | 'CANCELLED';
  tran_id: string;
  val_id: string;
  amount: string;
  store_amount: string;
  bank_tran_id: string;
  card_type: string;
  card_no: string;
  currency: string;
}

// ============================================================
// API RESPONSE WRAPPERS
// ============================================================

export interface ApiSuccess<T> {
  data: T;
  message?: string;
}

export interface ApiError {
  error: string;
  code?: string;
  details?: unknown;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}
