-- ============================================================
-- ShopSeeMe - Complete Supabase PostgreSQL Schema
-- Version: 1.0.0
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";     -- for fuzzy search
CREATE EXTENSION IF NOT EXISTS "unaccent";    -- for unicode search

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE order_status AS ENUM (
  'pending', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned'
);

CREATE TYPE payment_method AS ENUM (
  'sslcommerz', 'cod', 'bkash', 'nagad', 'bank_transfer'
);

CREATE TYPE payment_status AS ENUM (
  'pending', 'paid', 'failed', 'refunded', 'partially_refunded'
);

CREATE TYPE return_status AS ENUM (
  'requested', 'approved', 'rejected', 'picked_up', 'refunded'
);

CREATE TYPE product_badge AS ENUM (
  'best_seller', 'new_arrival', 'sale', 'limited_stock', 'trending', 'exclusive'
);

CREATE TYPE media_type AS ENUM ('image', 'video');

CREATE TYPE notification_type AS ENUM (
  'order_update', 'restock', 'price_drop', 'promo', 'review_reply'
);

CREATE TYPE discount_type AS ENUM ('percentage', 'fixed', 'free_shipping', 'buy_x_get_y');

CREATE TYPE user_role AS ENUM ('customer', 'admin', 'super_admin', 'warehouse_staff');

CREATE TYPE address_type AS ENUM ('home', 'office', 'other');

-- ============================================================
-- USERS & PROFILES
-- ============================================================

CREATE TABLE profiles (
  id                UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role              user_role NOT NULL DEFAULT 'customer',
  full_name         TEXT,
  phone             TEXT,
  avatar_url        TEXT,
  preferred_lang    TEXT DEFAULT 'en' CHECK (preferred_lang IN ('en', 'bn')),
  date_of_birth     DATE,
  gender            TEXT CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  newsletter_opt_in BOOLEAN DEFAULT TRUE,
  is_verified       BOOLEAN DEFAULT FALSE,
  last_login_at     TIMESTAMPTZ,
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE addresses (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  label           TEXT,
  type            address_type DEFAULT 'home',
  recipient_name  TEXT NOT NULL,
  phone           TEXT NOT NULL,
  address_line1   TEXT NOT NULL,
  address_line2   TEXT,
  city            TEXT NOT NULL,
  district        TEXT NOT NULL,
  division        TEXT NOT NULL,
  postal_code     TEXT,
  country         TEXT DEFAULT 'Bangladesh',
  is_default      BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- CATEGORIES
-- ============================================================

CREATE TABLE categories (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id   UUID REFERENCES categories(id) ON DELETE SET NULL,
  name_en     TEXT NOT NULL,
  name_bn     TEXT,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url   TEXT,
  icon        TEXT,
  is_active   BOOLEAN DEFAULT TRUE,
  sort_order  INT DEFAULT 0,
  metadata    JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_categories_parent ON categories(parent_id);
CREATE INDEX idx_categories_slug ON categories(slug);

-- ============================================================
-- PRODUCTS
-- ============================================================

CREATE TABLE products (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id     UUID REFERENCES categories(id) ON DELETE SET NULL,
  name_en         TEXT NOT NULL,
  name_bn         TEXT,
  slug            TEXT NOT NULL UNIQUE,
  description_en  TEXT,
  description_bn  TEXT,
  brand           TEXT,
  sku_prefix      TEXT,
  base_price      NUMERIC(12, 2) NOT NULL CHECK (base_price >= 0),
  sale_price      NUMERIC(12, 2) CHECK (sale_price >= 0),
  cost_price      NUMERIC(12, 2),  -- for margin calculation
  currency        TEXT DEFAULT 'BDT',
  badges          product_badge[] DEFAULT '{}',
  tags            TEXT[] DEFAULT '{}',
  material        TEXT,
  care_instructions TEXT,
  country_of_origin TEXT DEFAULT 'Bangladesh',
  weight_grams    INT,
  is_active       BOOLEAN DEFAULT TRUE,
  is_featured     BOOLEAN DEFAULT FALSE,
  is_archived     BOOLEAN DEFAULT FALSE,
  meta_title      TEXT,
  meta_desc       TEXT,
  meta_keywords   TEXT[],
  avg_rating      NUMERIC(3, 2) DEFAULT 0,
  review_count    INT DEFAULT 0,
  total_sold      INT DEFAULT 0,
  view_count      INT DEFAULT 0,
  search_vector   TSVECTOR,
  dynamic_price   NUMERIC(12, 2),  -- smart pricing engine override
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_slug ON products(slug);
CREATE INDEX idx_products_active ON products(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_products_featured ON products(is_featured) WHERE is_featured = TRUE;
CREATE INDEX idx_products_search ON products USING GIN(search_vector);
CREATE INDEX idx_products_tags ON products USING GIN(tags);
CREATE INDEX idx_products_price ON products(base_price, sale_price);
CREATE INDEX idx_products_rating ON products(avg_rating DESC);
CREATE INDEX idx_products_sold ON products(total_sold DESC);

-- Auto-update search vector
CREATE OR REPLACE FUNCTION update_product_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := 
    setweight(to_tsvector('english', COALESCE(NEW.name_en, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.brand, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.description_en, '')), 'C') ||
    setweight(to_tsvector('english', COALESCE(array_to_string(NEW.tags, ' '), '')), 'B');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_product_search_vector
  BEFORE INSERT OR UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_product_search_vector();

-- ============================================================
-- PRODUCT VARIANTS
-- ============================================================

CREATE TABLE product_variants (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id    UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku           TEXT NOT NULL UNIQUE,
  size          TEXT,
  color         TEXT,
  color_hex     TEXT,
  price_offset  NUMERIC(12, 2) DEFAULT 0,  -- added to base price
  is_active     BOOLEAN DEFAULT TRUE,
  sort_order    INT DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_variants_product ON product_variants(product_id);
CREATE INDEX idx_variants_sku ON product_variants(sku);

-- ============================================================
-- PRODUCT MEDIA
-- ============================================================

CREATE TABLE product_media (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id  UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  type        media_type NOT NULL DEFAULT 'image',
  url         TEXT NOT NULL,
  thumbnail_url TEXT,
  alt_text    TEXT,
  sort_order  INT DEFAULT 0,
  is_primary  BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_media_product ON product_media(product_id);
CREATE INDEX idx_media_variant ON product_media(variant_id);

-- ============================================================
-- INVENTORY
-- ============================================================

CREATE TABLE inventory (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  variant_id      UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity        INT NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  reserved        INT NOT NULL DEFAULT 0 CHECK (reserved >= 0),
  reorder_point   INT DEFAULT 5,
  reorder_qty     INT DEFAULT 20,
  warehouse_loc   TEXT,
  last_restocked  TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT available_stock CHECK (quantity >= reserved)
);

CREATE UNIQUE INDEX idx_inventory_variant ON inventory(variant_id);

CREATE TABLE inventory_log (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  variant_id  UUID NOT NULL REFERENCES product_variants(id),
  change      INT NOT NULL,  -- positive = restock, negative = sold/reserved
  reason      TEXT,          -- 'purchase', 'return', 'manual_adj', 'reservation'
  reference_id UUID,         -- order_id or adjustment_id
  created_by  UUID REFERENCES profiles(id),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_inv_log_variant ON inventory_log(variant_id);

-- ============================================================
-- WISHLIST
-- ============================================================

CREATE TABLE wishlist (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id  UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  added_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

CREATE INDEX idx_wishlist_user ON wishlist(user_id);
CREATE INDEX idx_wishlist_product ON wishlist(product_id);

-- ============================================================
-- REVIEWS & RATINGS
-- ============================================================

CREATE TABLE reviews (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  order_item_id   UUID,  -- will reference order_items once created
  rating          INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title           TEXT,
  body            TEXT,
  is_verified     BOOLEAN DEFAULT FALSE,  -- verified purchase
  is_approved     BOOLEAN DEFAULT FALSE,
  helpful_count   INT DEFAULT 0,
  media_urls      TEXT[] DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

CREATE INDEX idx_reviews_product ON reviews(product_id);
CREATE INDEX idx_reviews_user ON reviews(user_id);
CREATE INDEX idx_reviews_approved ON reviews(is_approved) WHERE is_approved = TRUE;

-- ============================================================
-- COUPONS & DISCOUNTS
-- ============================================================

CREATE TABLE coupons (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code              TEXT NOT NULL UNIQUE,
  description       TEXT,
  type              discount_type NOT NULL,
  value             NUMERIC(12, 2) NOT NULL,
  min_order_amount  NUMERIC(12, 2) DEFAULT 0,
  max_discount_cap  NUMERIC(12, 2),
  usage_limit       INT,
  used_count        INT DEFAULT 0,
  per_user_limit    INT DEFAULT 1,
  applicable_to     TEXT DEFAULT 'all',  -- 'all', 'category', 'product'
  applicable_ids    UUID[] DEFAULT '{}',
  is_active         BOOLEAN DEFAULT TRUE,
  starts_at         TIMESTAMPTZ DEFAULT NOW(),
  expires_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_coupons_code ON coupons(code);
CREATE INDEX idx_coupons_active ON coupons(is_active, starts_at, expires_at);

CREATE TABLE coupon_usage (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  coupon_id   UUID NOT NULL REFERENCES coupons(id),
  user_id     UUID NOT NULL REFERENCES profiles(id),
  order_id    UUID,  -- will reference orders
  used_at     TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(coupon_id, user_id, order_id)
);

-- ============================================================
-- BUNDLES
-- ============================================================

CREATE TABLE bundles (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name_en         TEXT NOT NULL,
  name_bn         TEXT,
  description     TEXT,
  slug            TEXT NOT NULL UNIQUE,
  image_url       TEXT,
  discount_type   discount_type DEFAULT 'percentage',
  discount_value  NUMERIC(12, 2) NOT NULL DEFAULT 0,
  is_active       BOOLEAN DEFAULT TRUE,
  starts_at       TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE bundle_items (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bundle_id   UUID NOT NULL REFERENCES bundles(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id),
  variant_id  UUID REFERENCES product_variants(id),
  quantity    INT NOT NULL DEFAULT 1,
  UNIQUE(bundle_id, product_id, variant_id)
);

-- ============================================================
-- DELIVERY ZONES & SHIPPING
-- ============================================================

CREATE TABLE delivery_zones (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name              TEXT NOT NULL,
  districts         TEXT[] NOT NULL,
  base_fee          NUMERIC(10, 2) NOT NULL,
  per_kg_fee        NUMERIC(10, 2) DEFAULT 0,
  free_above        NUMERIC(12, 2),  -- free shipping above this amount
  est_days_min      INT DEFAULT 1,
  est_days_max      INT DEFAULT 3,
  is_active         BOOLEAN DEFAULT TRUE,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO delivery_zones (name, districts, base_fee, per_kg_fee, free_above, est_days_min, est_days_max) VALUES
  ('Dhaka City', ARRAY['Dhaka'], 60, 10, 1000, 1, 2),
  ('Chittagong City', ARRAY['Chittagong'], 80, 15, 1200, 1, 2),
  ('Major Cities', ARRAY['Sylhet', 'Rajshahi', 'Khulna', 'Barisal', 'Mymensingh', 'Rangpur', 'Comilla'], 100, 20, 1500, 2, 4),
  ('Rest of Bangladesh', ARRAY[]::TEXT[], 120, 25, 2000, 3, 6);

-- ============================================================
-- TAX CONFIGURATION
-- ============================================================

CREATE TABLE tax_config (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  rate        NUMERIC(5, 4) NOT NULL,  -- e.g. 0.15 = 15% VAT
  applies_to  TEXT DEFAULT 'all',
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO tax_config (name, rate, applies_to) VALUES
  ('VAT Bangladesh', 0.15, 'all');

-- ============================================================
-- ORDERS
-- ============================================================

CREATE TABLE orders (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number          TEXT NOT NULL UNIQUE,
  user_id               UUID REFERENCES profiles(id) ON DELETE SET NULL,
  guest_email           TEXT,
  guest_phone           TEXT,

  -- Pricing
  subtotal              NUMERIC(12, 2) NOT NULL,
  discount_amount       NUMERIC(12, 2) DEFAULT 0,
  shipping_fee          NUMERIC(12, 2) DEFAULT 0,
  tax_amount            NUMERIC(12, 2) DEFAULT 0,
  total_amount          NUMERIC(12, 2) NOT NULL,

  -- Status
  status                order_status DEFAULT 'pending',
  payment_method        payment_method NOT NULL,
  payment_status        payment_status DEFAULT 'pending',

  -- Coupon
  coupon_id             UUID REFERENCES coupons(id),
  coupon_code           TEXT,

  -- Address (snapshot at time of order)
  shipping_address      JSONB NOT NULL,
  billing_address       JSONB,

  -- Delivery
  delivery_zone_id      UUID REFERENCES delivery_zones(id),
  estimated_delivery    DATE,
  tracking_number       TEXT,
  tracking_url          TEXT,
  courier               TEXT,

  -- Payment details
  payment_ref           TEXT,   -- SSLCommerz transaction ID
  payment_gateway_data  JSONB DEFAULT '{}',

  -- Notes
  customer_note         TEXT,
  admin_note            TEXT,

  -- Flags
  is_cod                BOOLEAN DEFAULT FALSE,
  is_gift               BOOLEAN DEFAULT FALSE,
  gift_message          TEXT,

  -- Timestamps
  confirmed_at          TIMESTAMPTZ,
  packed_at             TIMESTAMPTZ,
  shipped_at            TIMESTAMPTZ,
  delivered_at          TIMESTAMPTZ,
  cancelled_at          TIMESTAMPTZ,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_number ON orders(order_number);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_payment_status ON orders(payment_status);
CREATE INDEX idx_orders_created ON orders(created_at DESC);
CREATE INDEX idx_orders_tracking ON orders(tracking_number) WHERE tracking_number IS NOT NULL;

-- Auto-generate order number
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
BEGIN
  NEW.order_number := 'SSM-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(FLOOR(RANDOM() * 99999 + 1)::TEXT, 5, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_order_number
  BEFORE INSERT ON orders
  FOR EACH ROW
  WHEN (NEW.order_number IS NULL OR NEW.order_number = '')
  EXECUTE FUNCTION generate_order_number();

-- ============================================================
-- ORDER ITEMS
-- ============================================================

CREATE TABLE order_items (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id        UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id      UUID NOT NULL REFERENCES products(id),
  variant_id      UUID REFERENCES product_variants(id),
  product_name    TEXT NOT NULL,  -- snapshot
  variant_info    JSONB DEFAULT '{}',  -- snapshot of size, color, etc.
  image_url       TEXT,
  quantity        INT NOT NULL CHECK (quantity > 0),
  unit_price      NUMERIC(12, 2) NOT NULL,
  total_price     NUMERIC(12, 2) NOT NULL,
  review_id       UUID REFERENCES reviews(id),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

-- Add FK from reviews to order_items (deferred to avoid circular)
ALTER TABLE reviews ADD CONSTRAINT fk_review_order_item
  FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE SET NULL;

-- ============================================================
-- ORDER STATUS HISTORY
-- ============================================================

CREATE TABLE order_status_history (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status      order_status NOT NULL,
  note        TEXT,
  updated_by  UUID REFERENCES profiles(id),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_order_history ON order_status_history(order_id);

-- Auto-log status changes
CREATE OR REPLACE FUNCTION log_order_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF (OLD.status IS DISTINCT FROM NEW.status) THEN
    INSERT INTO order_status_history (order_id, status, note)
    VALUES (NEW.id, NEW.status, 'Status updated to ' || NEW.status::TEXT);

    -- Timestamp updates
    CASE NEW.status
      WHEN 'confirmed'    THEN NEW.confirmed_at := NOW();
      WHEN 'packed'       THEN NEW.packed_at := NOW();
      WHEN 'shipped'      THEN NEW.shipped_at := NOW();
      WHEN 'delivered'    THEN NEW.delivered_at := NOW();
      WHEN 'cancelled'    THEN NEW.cancelled_at := NOW();
      ELSE NULL;
    END CASE;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_order_status
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION log_order_status_change();

-- ============================================================
-- RETURNS & REFUNDS
-- ============================================================

CREATE TABLE returns (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id        UUID NOT NULL REFERENCES orders(id),
  user_id         UUID NOT NULL REFERENCES profiles(id),
  status          return_status DEFAULT 'requested',
  reason          TEXT NOT NULL,
  description     TEXT,
  media_urls      TEXT[] DEFAULT '{}',
  refund_amount   NUMERIC(12, 2),
  refund_method   payment_method,
  refund_ref      TEXT,
  admin_note      TEXT,
  reviewed_by     UUID REFERENCES profiles(id),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_returns_order ON returns(order_id);
CREATE INDEX idx_returns_user ON returns(user_id);
CREATE INDEX idx_returns_status ON returns(status);

CREATE TABLE return_items (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  return_id   UUID NOT NULL REFERENCES returns(id) ON DELETE CASCADE,
  order_item_id UUID NOT NULL REFERENCES order_items(id),
  quantity    INT NOT NULL,
  reason      TEXT
);

-- ============================================================
-- INVOICES
-- ============================================================

CREATE TABLE invoices (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id      UUID NOT NULL UNIQUE REFERENCES orders(id),
  invoice_number TEXT NOT NULL UNIQUE,
  pdf_url       TEXT,
  sent_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- RESTOCK ALERTS
-- ============================================================

CREATE TABLE restock_alerts (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES profiles(id) ON DELETE CASCADE,
  email       TEXT,
  variant_id  UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  notified    BOOLEAN DEFAULT FALSE,
  notified_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(variant_id, email)
);

CREATE INDEX idx_restock_variant ON restock_alerts(variant_id);
CREATE INDEX idx_restock_notified ON restock_alerts(notified) WHERE notified = FALSE;

-- ============================================================
-- RECENTLY VIEWED
-- ============================================================

CREATE TABLE recently_viewed (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  viewed_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

CREATE INDEX idx_recently_viewed_user ON recently_viewed(user_id);
CREATE INDEX idx_recently_viewed_time ON recently_viewed(user_id, viewed_at DESC);

-- Auto-limit to 50 per user
CREATE OR REPLACE FUNCTION limit_recently_viewed()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM recently_viewed
  WHERE user_id = NEW.user_id
    AND id NOT IN (
      SELECT id FROM recently_viewed
      WHERE user_id = NEW.user_id
      ORDER BY viewed_at DESC
      LIMIT 49
    );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_limit_recently_viewed
  AFTER INSERT ON recently_viewed
  FOR EACH ROW EXECUTE FUNCTION limit_recently_viewed();

-- ============================================================
-- FLASH SALES
-- ============================================================

CREATE TABLE flash_sales (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL,
  discount_type   discount_type DEFAULT 'percentage',
  discount_value  NUMERIC(12, 2) NOT NULL,
  starts_at       TIMESTAMPTZ NOT NULL,
  ends_at         TIMESTAMPTZ NOT NULL,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE flash_sale_products (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  flash_sale_id UUID NOT NULL REFERENCES flash_sales(id) ON DELETE CASCADE,
  product_id    UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  max_qty       INT,
  sold_qty      INT DEFAULT 0,
  UNIQUE(flash_sale_id, product_id)
);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================

CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type        notification_type NOT NULL,
  title       TEXT NOT NULL,
  body        TEXT,
  data        JSONB DEFAULT '{}',
  is_read     BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- ============================================================
-- SEARCH / ANALYTICS
-- ============================================================

CREATE TABLE search_queries (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES profiles(id),
  session_id  TEXT,
  query       TEXT NOT NULL,
  results_count INT DEFAULT 0,
  clicked_product_id UUID REFERENCES products(id),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_search_query ON search_queries(query);
CREATE INDEX idx_search_created ON search_queries(created_at DESC);

-- Materialized view for trending searches
CREATE MATERIALIZED VIEW trending_searches AS
  SELECT query, COUNT(*) as count
  FROM search_queries
  WHERE created_at > NOW() - INTERVAL '7 days'
  GROUP BY query
  ORDER BY count DESC
  LIMIT 20;

CREATE TABLE page_views (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES profiles(id),
  session_id  TEXT,
  path        TEXT NOT NULL,
  referrer    TEXT,
  device      TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_pageviews_path ON page_views(path);
CREATE INDEX idx_pageviews_created ON page_views(created_at DESC);

-- ============================================================
-- SMART PRICING ENGINE
-- ============================================================

CREATE TABLE pricing_rules (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL,
  product_id      UUID REFERENCES products(id),
  category_id     UUID REFERENCES categories(id),
  rule_type       TEXT NOT NULL,  -- 'demand', 'stock', 'time', 'competitor'
  condition_json  JSONB NOT NULL,  -- {"stock_below": 10, "price_increase": 0.10}
  is_active       BOOLEAN DEFAULT TRUE,
  priority        INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SESSIONS / CART (persisted)
-- ============================================================

CREATE TABLE carts (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES profiles(id) ON DELETE CASCADE,
  session_id  TEXT,  -- for guest carts
  coupon_id   UUID REFERENCES coupons(id),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT cart_owner CHECK (user_id IS NOT NULL OR session_id IS NOT NULL)
);

CREATE UNIQUE INDEX idx_cart_user ON carts(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_cart_session ON carts(session_id) WHERE session_id IS NOT NULL;

CREATE TABLE cart_items (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cart_id     UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id),
  variant_id  UUID REFERENCES product_variants(id),
  quantity    INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  saved_for_later BOOLEAN DEFAULT FALSE,
  added_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(cart_id, product_id, variant_id)
);

CREATE INDEX idx_cart_items_cart ON cart_items(cart_id);

-- ============================================================
-- AB TESTS
-- ============================================================

CREATE TABLE ab_tests (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  description TEXT,
  variants    JSONB NOT NULL,  -- [{"name": "control", "weight": 50}, {"name": "variant_a", "weight": 50}]
  is_active   BOOLEAN DEFAULT TRUE,
  starts_at   TIMESTAMPTZ DEFAULT NOW(),
  ends_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE ab_assignments (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_id     UUID NOT NULL REFERENCES ab_tests(id),
  user_id     UUID REFERENCES profiles(id),
  session_id  TEXT,
  variant     TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(test_id, user_id)
);

-- ============================================================
-- UPDATED_AT TRIGGER (reusable)
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_inventory_updated_at BEFORE UPDATE ON inventory FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_returns_updated_at BEFORE UPDATE ON returns FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_reviews_updated_at BEFORE UPDATE ON reviews FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_carts_updated_at BEFORE UPDATE ON carts FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- PRODUCT RATING UPDATE TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION update_product_rating()
RETURNS TRIGGER AS $$
DECLARE
  avg_r NUMERIC;
  cnt INT;
BEGIN
  SELECT AVG(rating), COUNT(*) INTO avg_r, cnt
  FROM reviews
  WHERE product_id = COALESCE(NEW.product_id, OLD.product_id)
    AND is_approved = TRUE;
  
  UPDATE products
  SET avg_rating = COALESCE(avg_r, 0),
      review_count = COALESCE(cnt, 0)
  WHERE id = COALESCE(NEW.product_id, OLD.product_id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_rating
  AFTER INSERT OR UPDATE OR DELETE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_product_rating();

-- ============================================================
-- INVENTORY RESERVE/RELEASE FUNCTIONS
-- ============================================================

CREATE OR REPLACE FUNCTION reserve_inventory(p_variant_id UUID, p_qty INT)
RETURNS BOOLEAN AS $$
DECLARE
  available INT;
BEGIN
  SELECT quantity - reserved INTO available
  FROM inventory WHERE variant_id = p_variant_id FOR UPDATE;
  
  IF available >= p_qty THEN
    UPDATE inventory
    SET reserved = reserved + p_qty, updated_at = NOW()
    WHERE variant_id = p_variant_id;
    
    INSERT INTO inventory_log (variant_id, change, reason)
    VALUES (p_variant_id, -p_qty, 'reservation');
    
    RETURN TRUE;
  END IF;
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION release_inventory(p_variant_id UUID, p_qty INT, p_reason TEXT DEFAULT 'release')
RETURNS VOID AS $$
BEGIN
  UPDATE inventory
  SET reserved = GREATEST(0, reserved - p_qty), updated_at = NOW()
  WHERE variant_id = p_variant_id;
  
  INSERT INTO inventory_log (variant_id, change, reason)
  VALUES (p_variant_id, p_qty, p_reason);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION deduct_inventory(p_variant_id UUID, p_qty INT, p_order_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE inventory
  SET quantity = quantity - p_qty,
      reserved = GREATEST(0, reserved - p_qty),
      updated_at = NOW()
  WHERE variant_id = p_variant_id;
  
  INSERT INTO inventory_log (variant_id, change, reason, reference_id)
  VALUES (p_variant_id, -p_qty, 'purchase', p_order_id);
  
  -- Check if restock alert needed
  PERFORM notify_restock_subscribers(p_variant_id);
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- RESTOCK NOTIFICATION FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION notify_restock_subscribers(p_variant_id UUID)
RETURNS VOID AS $$
DECLARE
  inv_qty INT;
BEGIN
  SELECT quantity INTO inv_qty FROM inventory WHERE variant_id = p_variant_id;
  
  IF inv_qty > 0 THEN
    -- Mark alerts as needing notification (actual email sent by Edge Function)
    UPDATE restock_alerts
    SET notified = FALSE  -- reset so they get notified on next restock
    WHERE variant_id = p_variant_id AND notified = TRUE;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- COUPON VALIDATION FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION validate_coupon(
  p_code TEXT,
  p_user_id UUID,
  p_order_amount NUMERIC
) RETURNS JSONB AS $$
DECLARE
  c coupons%ROWTYPE;
  usage_count INT;
  result JSONB;
BEGIN
  SELECT * INTO c FROM coupons
  WHERE code = UPPER(p_code) AND is_active = TRUE
    AND (starts_at IS NULL OR starts_at <= NOW())
    AND (expires_at IS NULL OR expires_at > NOW());
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'error', 'Invalid or expired coupon');
  END IF;
  
  IF c.min_order_amount > 0 AND p_order_amount < c.min_order_amount THEN
    RETURN jsonb_build_object('valid', false, 'error', 'Minimum order amount not met', 'min_amount', c.min_order_amount);
  END IF;
  
  IF c.usage_limit IS NOT NULL AND c.used_count >= c.usage_limit THEN
    RETURN jsonb_build_object('valid', false, 'error', 'Coupon usage limit reached');
  END IF;
  
  -- Check per-user limit
  SELECT COUNT(*) INTO usage_count FROM coupon_usage
  WHERE coupon_id = c.id AND user_id = p_user_id;
  
  IF c.per_user_limit IS NOT NULL AND usage_count >= c.per_user_limit THEN
    RETURN jsonb_build_object('valid', false, 'error', 'You have already used this coupon');
  END IF;
  
  RETURN jsonb_build_object(
    'valid', true,
    'coupon_id', c.id,
    'type', c.type,
    'value', c.value,
    'max_cap', c.max_discount_cap
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
