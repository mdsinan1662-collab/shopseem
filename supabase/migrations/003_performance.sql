-- ============================================================
-- ShopSeeMe - Migration 003: Performance & Additional Features
-- ============================================================

-- ─── Additional indexes for query performance ─────────────────────────────────

-- Products: frequently filtered columns
CREATE INDEX IF NOT EXISTS idx_products_brand          ON products(brand) WHERE brand IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_sale_price     ON products(sale_price) WHERE sale_price IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_dynamic_price  ON products(dynamic_price) WHERE dynamic_price IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_created_at     ON products(created_at DESC);

-- Orders: date-based queries for analytics
CREATE INDEX IF NOT EXISTS idx_orders_created_at_paid  ON orders(created_at DESC) WHERE payment_status = 'paid';
CREATE INDEX IF NOT EXISTS idx_orders_user_status      ON orders(user_id, status);

-- Reviews: product + approved
CREATE INDEX IF NOT EXISTS idx_reviews_product_approved ON reviews(product_id, is_approved);

-- Cart items: product lookup
CREATE INDEX IF NOT EXISTS idx_cart_items_product      ON cart_items(product_id);

-- Search queries: trending
CREATE INDEX IF NOT EXISTS idx_search_queries_recent   ON search_queries(created_at DESC);

-- ─── Function: increment_product_sold ────────────────────────────────────────
CREATE OR REPLACE FUNCTION increment_product_sold(p_product_id UUID, p_qty INT)
RETURNS VOID AS $$
BEGIN
  UPDATE products
  SET total_sold = total_sold + p_qty
  WHERE id = p_product_id;
END;
$$ LANGUAGE plpgsql;

-- ─── Function: get_cart_summary ──────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_cart_summary(p_cart_id UUID)
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'item_count', COALESCE(SUM(ci.quantity), 0),
    'subtotal',   COALESCE(SUM(
      ci.quantity * (
        COALESCE(p.dynamic_price, p.sale_price, p.base_price) +
        COALESCE(pv.price_offset, 0)
      )
    ), 0)
  )
  INTO result
  FROM cart_items ci
  JOIN products p ON p.id = ci.product_id
  LEFT JOIN product_variants pv ON pv.id = ci.variant_id
  WHERE ci.cart_id = p_cart_id
    AND ci.saved_for_later = FALSE
    AND p.is_active = TRUE;

  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- ─── Function: check_and_reserve_stock ───────────────────────────────────────
-- Atomic check + reserve for all cart items at once
CREATE OR REPLACE FUNCTION check_and_reserve_cart(p_cart_id UUID)
RETURNS JSONB AS $$
DECLARE
  item RECORD;
  available INT;
  issues JSONB := '[]'::JSONB;
BEGIN
  FOR item IN
    SELECT ci.id, ci.variant_id, ci.product_id, ci.quantity, p.name_en
    FROM cart_items ci
    JOIN products p ON p.id = ci.product_id
    WHERE ci.cart_id = p_cart_id AND ci.saved_for_later = FALSE
  LOOP
    SELECT (i.quantity - i.reserved) INTO available
    FROM inventory i WHERE i.variant_id = item.variant_id FOR UPDATE;

    IF available IS NULL OR available < item.quantity THEN
      issues := issues || jsonb_build_object(
        'product_id', item.product_id,
        'name', item.name_en,
        'requested', item.quantity,
        'available', COALESCE(available, 0)
      );
    END IF;
  END LOOP;

  IF jsonb_array_length(issues) > 0 THEN
    RETURN jsonb_build_object('success', false, 'issues', issues);
  END IF;

  -- All available — reserve them
  FOR item IN
    SELECT ci.variant_id, ci.quantity
    FROM cart_items ci
    WHERE ci.cart_id = p_cart_id AND ci.saved_for_later = FALSE
  LOOP
    PERFORM reserve_inventory(item.variant_id, item.quantity);
  END LOOP;

  RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql;

-- ─── Materialized view: product analytics ────────────────────────────────────
CREATE MATERIALIZED VIEW IF NOT EXISTS product_analytics AS
  SELECT
    p.id,
    p.name_en,
    p.slug,
    p.category_id,
    p.base_price,
    p.total_sold,
    p.view_count,
    p.avg_rating,
    p.review_count,
    COALESCE(SUM(oi.total_price), 0) AS total_revenue,
    COUNT(DISTINCT oi.order_id)       AS order_count
  FROM products p
  LEFT JOIN order_items oi ON oi.product_id = p.id
  WHERE p.is_active = TRUE AND p.is_archived = FALSE
  GROUP BY p.id
WITH NO DATA;

CREATE UNIQUE INDEX IF NOT EXISTS idx_product_analytics_id ON product_analytics(id);

-- ─── pg_cron scheduled jobs (requires pg_cron extension) ─────────────────────
-- Enable: CREATE EXTENSION IF NOT EXISTS pg_cron;
-- These are examples — use Vercel cron or Supabase Edge Function scheduler instead

-- COMMENT: Refresh trending searches every hour
-- SELECT cron.schedule('refresh-trending', '0 * * * *', $$
--   REFRESH MATERIALIZED VIEW CONCURRENTLY trending_searches;
-- $$);

-- COMMENT: Refresh product analytics nightly
-- SELECT cron.schedule('refresh-product-analytics', '0 2 * * *', $$
--   REFRESH MATERIALIZED VIEW CONCURRENTLY product_analytics;
-- $$);

-- ─── Views for common queries ─────────────────────────────────────────────────

-- View: low stock items needing restock
CREATE OR REPLACE VIEW v_low_stock_items AS
  SELECT
    i.variant_id,
    i.quantity,
    i.reserved,
    (i.quantity - i.reserved) AS available,
    i.reorder_point,
    i.reorder_qty,
    pv.sku,
    pv.size,
    pv.color,
    p.id AS product_id,
    p.name_en AS product_name,
    p.slug AS product_slug
  FROM inventory i
  JOIN product_variants pv ON pv.id = i.variant_id
  JOIN products p ON p.id = pv.product_id
  WHERE (i.quantity - i.reserved) <= i.reorder_point
    AND p.is_active = TRUE
  ORDER BY (i.quantity - i.reserved) ASC;

-- View: active flash sales with products
CREATE OR REPLACE VIEW v_active_flash_sales AS
  SELECT
    fs.id AS flash_sale_id,
    fs.name,
    fs.discount_type,
    fs.discount_value,
    fs.starts_at,
    fs.ends_at,
    fsp.product_id,
    fsp.max_qty,
    fsp.sold_qty,
    p.name_en,
    p.base_price,
    p.sale_price
  FROM flash_sales fs
  JOIN flash_sale_products fsp ON fsp.flash_sale_id = fs.id
  JOIN products p ON p.id = fsp.product_id
  WHERE fs.is_active = TRUE
    AND fs.starts_at <= NOW()
    AND fs.ends_at   > NOW()
    AND p.is_active  = TRUE;

-- ─── RLS for new views ────────────────────────────────────────────────────────
-- Views inherit permissions from underlying tables
-- No additional RLS needed since views use SECURITY INVOKER by default

-- ─── Grant read on materialized views to anon/authenticated ──────────────────
GRANT SELECT ON trending_searches  TO anon, authenticated;
GRANT SELECT ON product_analytics  TO anon, authenticated;
GRANT SELECT ON v_low_stock_items  TO authenticated;
GRANT SELECT ON v_active_flash_sales TO anon, authenticated;
