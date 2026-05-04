-- ============================================================
-- ShopSeeMe — Migration 003: pg_cron + Helper Functions
-- Run after 001_schema.sql and 002_rls.sql
-- Requires pg_cron extension (available on Supabase Pro)
-- ============================================================

-- Enable pg_cron for scheduled tasks (Pro plan)
-- CREATE EXTENSION IF NOT EXISTS pg_cron;

-- ─── increment_product_sold function ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION increment_product_sold(p_product_id UUID, p_qty INT)
RETURNS VOID AS $$
BEGIN
  UPDATE products
  SET total_sold = total_sold + p_qty,
      updated_at = NOW()
  WHERE id = p_product_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─── Refresh trending searches (scheduled) ──────────────────────────────────
CREATE OR REPLACE FUNCTION refresh_trending_searches_fn()
RETURNS VOID AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY trending_searches;
EXCEPTION WHEN OTHERS THEN
  -- Non-concurrent refresh as fallback
  REFRESH MATERIALIZED VIEW trending_searches;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create unique index for CONCURRENTLY refresh
CREATE UNIQUE INDEX IF NOT EXISTS idx_trending_searches_query ON trending_searches (query);

-- ─── Scheduled jobs (pg_cron — Pro plan only) ───────────────────────────────
-- Uncomment these if you have Supabase Pro with pg_cron enabled:

-- SELECT cron.schedule('refresh-trending', '0 * * * *',
--   $$SELECT refresh_trending_searches_fn()$$);

-- SELECT cron.schedule('cleanup-stale-carts', '0 2 * * *',
--   $$DELETE FROM carts WHERE user_id IS NULL AND updated_at < NOW() - INTERVAL '30 days'$$);

-- ─── Clean up expired reservations (orders stuck in pending) ──────────────────
CREATE OR REPLACE FUNCTION release_expired_reservations()
RETURNS INT AS $$
DECLARE
  released INT := 0;
  r RECORD;
BEGIN
  -- Orders pending for >1 hour with no payment
  FOR r IN
    SELECT id FROM orders
    WHERE status = 'pending'
      AND payment_method = 'sslcommerz'
      AND payment_status = 'pending'
      AND created_at < NOW() - INTERVAL '1 hour'
  LOOP
    -- Release inventory for this order
    UPDATE inventory inv
    SET reserved = GREATEST(0, inv.reserved - oi.quantity),
        updated_at = NOW()
    FROM order_items oi
    WHERE oi.order_id = r.id
      AND oi.variant_id = inv.variant_id;

    -- Cancel the order
    UPDATE orders SET status = 'cancelled', cancelled_at = NOW()
    WHERE id = r.id;

    released := released + 1;
  END LOOP;

  RETURN released;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─── Apply flash sale discount to product dynamically ─────────────────────────
CREATE OR REPLACE FUNCTION get_flash_sale_price(
  p_product_id UUID,
  p_base_price NUMERIC
) RETURNS NUMERIC AS $$
DECLARE
  sale RECORD;
  discounted NUMERIC;
BEGIN
  SELECT fs.discount_type, fs.discount_value
  INTO sale
  FROM flash_sales fs
  JOIN flash_sale_products fsp ON fsp.flash_sale_id = fs.id
  WHERE fsp.product_id = p_product_id
    AND fs.is_active = TRUE
    AND fs.starts_at <= NOW()
    AND fs.ends_at > NOW()
    AND (fsp.max_qty IS NULL OR fsp.sold_qty < fsp.max_qty)
  ORDER BY fs.ends_at ASC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF sale.discount_type = 'percentage' THEN
    discounted := p_base_price * (1 - sale.discount_value / 100.0);
  ELSIF sale.discount_type = 'fixed' THEN
    discounted := GREATEST(0, p_base_price - sale.discount_value);
  ELSE
    RETURN NULL;
  END IF;

  RETURN ROUND(discounted);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ─── Stats view for admin dashboard ──────────────────────────────────────────
CREATE OR REPLACE VIEW admin_dashboard_stats AS
SELECT
  (SELECT COUNT(*) FROM orders WHERE created_at >= CURRENT_DATE) AS orders_today,
  (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE created_at >= CURRENT_DATE AND payment_status = 'paid') AS revenue_today,
  (SELECT COUNT(*) FROM orders WHERE status = 'pending') AS pending_orders,
  (SELECT COUNT(*) FROM profiles WHERE role = 'customer') AS total_customers,
  (SELECT COUNT(*) FROM profiles WHERE role = 'customer' AND created_at >= CURRENT_DATE) AS new_customers_today,
  (SELECT COUNT(*) FROM reviews WHERE is_approved = FALSE) AS pending_reviews,
  (SELECT COUNT(*) FROM returns WHERE status = 'requested') AS pending_returns,
  (SELECT COUNT(*) FROM inventory WHERE quantity - reserved <= reorder_point AND quantity - reserved > 0) AS low_stock_variants,
  (SELECT COUNT(*) FROM inventory WHERE quantity - reserved <= 0) AS out_of_stock_variants;

-- Grant access to admin role
-- GRANT SELECT ON admin_dashboard_stats TO authenticated;

-- ─── Product search with flash sale prices view ───────────────────────────────
CREATE OR REPLACE VIEW products_with_flash_price AS
SELECT
  p.*,
  get_flash_sale_price(p.id, COALESCE(p.sale_price, p.base_price)) AS flash_sale_price,
  EXISTS (
    SELECT 1 FROM flash_sale_products fsp
    JOIN flash_sales fs ON fs.id = fsp.flash_sale_id
    WHERE fsp.product_id = p.id
      AND fs.is_active = TRUE
      AND fs.starts_at <= NOW()
      AND fs.ends_at > NOW()
  ) AS has_flash_sale
FROM products p;
