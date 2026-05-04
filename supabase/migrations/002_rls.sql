-- ============================================================
-- ShopSeeMe - Row-Level Security (RLS) Policies
-- ============================================================

-- Helper functions
CREATE OR REPLACE FUNCTION auth_uid() RETURNS UUID AS $$
  SELECT auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
  )
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_warehouse() RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin', 'warehouse_staff')
  )
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================
-- PROFILES RLS
-- ============================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (id = auth_uid() OR is_admin());

CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT WITH CHECK (id = auth_uid());

CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (id = auth_uid() OR is_admin())
  WITH CHECK (
    id = auth_uid()
    AND (
      is_admin()
      OR (NEW.role = OLD.role)  -- customers cannot change their own role
    )
  );

CREATE POLICY "profiles_delete_admin" ON profiles
  FOR DELETE USING (is_admin());

-- ============================================================
-- ADDRESSES RLS
-- ============================================================
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "addresses_own" ON addresses
  FOR ALL USING (user_id = auth_uid() OR is_admin());

-- ============================================================
-- CATEGORIES (public read, admin write)
-- ============================================================
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "categories_public_read" ON categories
  FOR SELECT USING (is_active = TRUE OR is_admin());

CREATE POLICY "categories_admin_write" ON categories
  FOR ALL USING (is_admin());

-- ============================================================
-- PRODUCTS (public read, admin write)
-- ============================================================
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "products_public_read" ON products
  FOR SELECT USING (is_active = TRUE AND is_archived = FALSE OR is_admin());

CREATE POLICY "products_admin_write" ON products
  FOR INSERT USING (is_admin());

CREATE POLICY "products_admin_update" ON products
  FOR UPDATE USING (is_admin());

CREATE POLICY "products_admin_delete" ON products
  FOR DELETE USING (is_admin());

-- ============================================================
-- PRODUCT VARIANTS (public read, admin write)
-- ============================================================
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "variants_public_read" ON product_variants
  FOR SELECT USING (is_active = TRUE OR is_admin());

CREATE POLICY "variants_admin_write" ON product_variants
  FOR ALL USING (is_admin());

-- ============================================================
-- PRODUCT MEDIA (public)
-- ============================================================
ALTER TABLE product_media ENABLE ROW LEVEL SECURITY;

CREATE POLICY "media_public_read" ON product_media
  FOR SELECT USING (TRUE);

CREATE POLICY "media_admin_write" ON product_media
  FOR ALL USING (is_admin());

-- ============================================================
-- INVENTORY (warehouse staff can read, admin can write)
-- ============================================================
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "inventory_staff_read" ON inventory
  FOR SELECT USING (is_warehouse());

CREATE POLICY "inventory_admin_write" ON inventory
  FOR ALL USING (is_admin());

-- Public can read quantity (but not cost data) via products view
CREATE POLICY "inventory_public_qty" ON inventory
  FOR SELECT USING (TRUE);  -- Adjust to expose only quantity column via view

ALTER TABLE inventory_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "inv_log_staff" ON inventory_log
  FOR SELECT USING (is_warehouse());

CREATE POLICY "inv_log_system_write" ON inventory_log
  FOR INSERT USING (TRUE);  -- functions handle this

-- ============================================================
-- WISHLIST RLS
-- ============================================================
ALTER TABLE wishlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "wishlist_own" ON wishlist
  FOR ALL USING (user_id = auth_uid());

CREATE POLICY "wishlist_admin_read" ON wishlist
  FOR SELECT USING (is_admin());

-- ============================================================
-- REVIEWS RLS
-- ============================================================
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reviews_public_read" ON reviews
  FOR SELECT USING (is_approved = TRUE OR user_id = auth_uid() OR is_admin());

CREATE POLICY "reviews_insert_auth" ON reviews
  FOR INSERT WITH CHECK (
    auth_uid() IS NOT NULL
    AND user_id = auth_uid()
  );

CREATE POLICY "reviews_update_own" ON reviews
  FOR UPDATE USING (user_id = auth_uid() OR is_admin())
  WITH CHECK (
    user_id = auth_uid()
    AND NOT (NEW.is_approved != OLD.is_approved AND NOT is_admin())
    OR is_admin()
  );

CREATE POLICY "reviews_delete" ON reviews
  FOR DELETE USING (user_id = auth_uid() OR is_admin());

-- ============================================================
-- CARTS RLS
-- ============================================================
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "carts_own" ON carts
  FOR ALL USING (user_id = auth_uid() OR is_admin());

CREATE POLICY "carts_guest_session" ON carts
  FOR ALL USING (
    (user_id IS NULL AND session_id IS NOT NULL)
    OR user_id = auth_uid()
    OR is_admin()
  );

ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cart_items_own" ON cart_items
  FOR ALL USING (
    cart_id IN (
      SELECT id FROM carts
      WHERE user_id = auth_uid()
         OR (user_id IS NULL AND session_id IS NOT NULL)
    )
    OR is_admin()
  );

-- ============================================================
-- ORDERS RLS
-- ============================================================
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "orders_own_read" ON orders
  FOR SELECT USING (user_id = auth_uid() OR is_admin());

CREATE POLICY "orders_insert" ON orders
  FOR INSERT WITH CHECK (
    user_id = auth_uid()
    OR user_id IS NULL  -- guest checkout
  );

CREATE POLICY "orders_admin_update" ON orders
  FOR UPDATE USING (is_admin());

CREATE POLICY "orders_admin_delete" ON orders
  FOR DELETE USING (is_admin());

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "order_items_own" ON order_items
  FOR SELECT USING (
    order_id IN (SELECT id FROM orders WHERE user_id = auth_uid())
    OR is_admin()
  );

CREATE POLICY "order_items_insert" ON order_items
  FOR INSERT WITH CHECK (TRUE);  -- controlled by API

ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "order_history_own" ON order_status_history
  FOR SELECT USING (
    order_id IN (SELECT id FROM orders WHERE user_id = auth_uid())
    OR is_admin()
  );

CREATE POLICY "order_history_insert" ON order_status_history
  FOR INSERT WITH CHECK (is_admin());

-- ============================================================
-- RETURNS RLS
-- ============================================================
ALTER TABLE returns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "returns_own" ON returns
  FOR SELECT USING (user_id = auth_uid() OR is_admin());

CREATE POLICY "returns_insert_own" ON returns
  FOR INSERT WITH CHECK (user_id = auth_uid());

CREATE POLICY "returns_admin_update" ON returns
  FOR UPDATE USING (is_admin());

ALTER TABLE return_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "return_items_own" ON return_items
  FOR SELECT USING (
    return_id IN (SELECT id FROM returns WHERE user_id = auth_uid())
    OR is_admin()
  );

CREATE POLICY "return_items_insert" ON return_items
  FOR INSERT WITH CHECK (
    return_id IN (SELECT id FROM returns WHERE user_id = auth_uid())
  );

-- ============================================================
-- INVOICES RLS
-- ============================================================
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "invoices_own" ON invoices
  FOR SELECT USING (
    order_id IN (SELECT id FROM orders WHERE user_id = auth_uid())
    OR is_admin()
  );

CREATE POLICY "invoices_admin_write" ON invoices
  FOR ALL USING (is_admin());

-- ============================================================
-- COUPONS RLS
-- ============================================================
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "coupons_public_read" ON coupons
  FOR SELECT USING (is_active = TRUE OR is_admin());

CREATE POLICY "coupons_admin_write" ON coupons
  FOR ALL USING (is_admin());

ALTER TABLE coupon_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "coupon_usage_own" ON coupon_usage
  FOR SELECT USING (user_id = auth_uid() OR is_admin());

CREATE POLICY "coupon_usage_insert" ON coupon_usage
  FOR INSERT WITH CHECK (TRUE);  -- system controlled

-- ============================================================
-- BUNDLES RLS
-- ============================================================
ALTER TABLE bundles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bundles_public_read" ON bundles
  FOR SELECT USING (is_active = TRUE OR is_admin());

CREATE POLICY "bundles_admin_write" ON bundles
  FOR ALL USING (is_admin());

ALTER TABLE bundle_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bundle_items_public_read" ON bundle_items
  FOR SELECT USING (TRUE);

CREATE POLICY "bundle_items_admin_write" ON bundle_items
  FOR ALL USING (is_admin());

-- ============================================================
-- RESTOCK ALERTS RLS
-- ============================================================
ALTER TABLE restock_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "restock_own" ON restock_alerts
  FOR ALL USING (
    user_id = auth_uid()
    OR email = current_setting('request.jwt.claims', true)::jsonb->>'email'
    OR is_admin()
  );

CREATE POLICY "restock_insert" ON restock_alerts
  FOR INSERT WITH CHECK (TRUE);  -- anyone can subscribe

-- ============================================================
-- RECENTLY VIEWED RLS
-- ============================================================
ALTER TABLE recently_viewed ENABLE ROW LEVEL SECURITY;

CREATE POLICY "recently_viewed_own" ON recently_viewed
  FOR ALL USING (user_id = auth_uid());

-- ============================================================
-- NOTIFICATIONS RLS
-- ============================================================
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_own" ON notifications
  FOR ALL USING (user_id = auth_uid() OR is_admin());

-- ============================================================
-- DELIVERY ZONES (public read)
-- ============================================================
ALTER TABLE delivery_zones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "delivery_zones_public" ON delivery_zones
  FOR SELECT USING (is_active = TRUE OR is_admin());

CREATE POLICY "delivery_zones_admin" ON delivery_zones
  FOR ALL USING (is_admin());

-- ============================================================
-- FLASH SALES (public read)
-- ============================================================
ALTER TABLE flash_sales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "flash_sales_public" ON flash_sales
  FOR SELECT USING (
    is_active = TRUE
    AND starts_at <= NOW()
    AND ends_at > NOW()
    OR is_admin()
  );

CREATE POLICY "flash_sales_admin" ON flash_sales
  FOR ALL USING (is_admin());

ALTER TABLE flash_sale_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "flash_sale_products_public" ON flash_sale_products
  FOR SELECT USING (TRUE);

CREATE POLICY "flash_sale_products_admin" ON flash_sale_products
  FOR ALL USING (is_admin());

-- ============================================================
-- SEARCH QUERIES (analytics)
-- ============================================================
ALTER TABLE search_queries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "search_queries_insert" ON search_queries
  FOR INSERT WITH CHECK (TRUE);  -- anyone can log searches

CREATE POLICY "search_queries_admin_read" ON search_queries
  FOR SELECT USING (is_admin());

ALTER TABLE page_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "page_views_insert" ON page_views
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "page_views_admin_read" ON page_views
  FOR SELECT USING (is_admin());

-- ============================================================
-- PRICING RULES
-- ============================================================
ALTER TABLE pricing_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pricing_rules_admin" ON pricing_rules
  FOR ALL USING (is_admin());

-- ============================================================
-- AB TESTS
-- ============================================================
ALTER TABLE ab_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ab_tests_admin_write" ON ab_tests
  FOR ALL USING (is_admin());

CREATE POLICY "ab_tests_public_read" ON ab_tests
  FOR SELECT USING (is_active = TRUE);

ALTER TABLE ab_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ab_assignments_own" ON ab_assignments
  FOR ALL USING (user_id = auth_uid() OR is_admin());

CREATE POLICY "ab_assignments_insert" ON ab_assignments
  FOR INSERT WITH CHECK (TRUE);
