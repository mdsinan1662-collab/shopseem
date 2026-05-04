-- ============================================================
-- ShopSeeMe — Seed Data
-- Run after migrations/001_schema.sql and 002_rls.sql
-- ============================================================

-- ── Categories ─────────────────────────────────────────────────────────────

INSERT INTO categories (id, name_en, name_bn, slug, description, sort_order) VALUES
  ('cat-women-01',  'Women',        'মহিলা',           'women',        'Women''s clothing',          1),
  ('cat-men-01',    'Men',          'পুরুষ',           'men',          'Men''s clothing',            2),
  ('cat-kids-01',   'Kids',         'শিশু',            'kids',         'Kids'' clothing',            3),
  ('cat-ethnic-01', 'Ethnic Wear',  'ঐতিহ্যবাহী পোশাক','ethnic',       'Traditional ethnic wear',    4),
  ('cat-western-01','Western',      'ওয়েস্টার্ন',       'western',      'Western style clothing',     5),
  ('cat-summer-01', 'Summer',       'গ্রীষ্মকালীন',    'summer',       'Light summer clothing',      6)
ON CONFLICT (slug) DO NOTHING;

-- Sub-categories for Women
INSERT INTO categories (name_en, name_bn, slug, parent_id, sort_order) VALUES
  ('Kurti',       'কুর্তি',     'kurti',      'cat-women-01', 1),
  ('Saree',       'শাড়ি',       'saree',      'cat-women-01', 2),
  ('Salwar Set',  'সালোয়ার সেট', 'salwar-set', 'cat-women-01', 3),
  ('Tops',        'টপস',        'tops',       'cat-women-01', 4),
  ('Dress',       'ড্রেস',      'dress',      'cat-women-01', 5)
ON CONFLICT (slug) DO NOTHING;

-- Sub-categories for Men
INSERT INTO categories (name_en, name_bn, slug, parent_id, sort_order) VALUES
  ('T-Shirt',     'টি-শার্ট',   't-shirt',    'cat-men-01', 1),
  ('Shirt',       'শার্ট',      'shirt',      'cat-men-01', 2),
  ('Panjabi',     'পাঞ্জাবি',    'panjabi',    'cat-men-01', 3),
  ('Jeans',       'জিন্স',      'jeans',      'cat-men-01', 4),
  ('Shorts',      'শর্টস',      'shorts',     'cat-men-01', 5)
ON CONFLICT (slug) DO NOTHING;

-- ── Sample Products ─────────────────────────────────────────────────────────

INSERT INTO products (
  id, category_id, name_en, name_bn, slug,
  description_en, brand, base_price, sale_price,
  badges, tags, material, is_active, is_featured, avg_rating, review_count, total_sold
) VALUES
(
  'prod-001', 'cat-women-01',
  'Premium Cotton Kurti - Floral Print',
  'প্রিমিয়াম কটন কুর্তি - ফুলের ছাপ',
  'premium-cotton-kurti-floral-print',
  '<p>Beautiful floral print kurti made from 100% premium cotton. Perfect for daily wear and casual outings. Available in multiple sizes.</p>',
  'ShopSeeMe Exclusive',
  890, 699,
  ARRAY['sale', 'best_seller']::product_badge[],
  ARRAY['kurti', 'cotton', 'floral', 'women', 'casual'],
  '100% Pure Cotton',
  TRUE, TRUE, 4.5, 124, 892
),
(
  'prod-002', 'cat-men-01',
  'Classic Panjabi - Eid Special',
  'ক্লাসিক পাঞ্জাবি - ঈদ স্পেশাল',
  'classic-panjabi-eid-special',
  '<p>Elegant white panjabi perfect for Eid celebrations. Made from fine quality fabric with detailed embroidery work.</p>',
  'Aarong Style',
  2200, 1799,
  ARRAY['new_arrival', 'trending']::product_badge[],
  ARRAY['panjabi', 'eid', 'men', 'festive', 'embroidery'],
  'Fine Cotton Blend',
  TRUE, TRUE, 4.8, 67, 203
),
(
  'prod-003', 'cat-women-01',
  'Chiffon Saree - Party Wear',
  'শিফন শাড়ি - পার্টি ওয়্যার',
  'chiffon-saree-party-wear',
  '<p>Stunning chiffon saree with intricate border design. Perfect for weddings, parties and festive occasions.</p>',
  'Ruposhi',
  3500, NULL,
  ARRAY['exclusive']::product_badge[],
  ARRAY['saree', 'chiffon', 'party', 'women', 'wedding'],
  'Pure Chiffon',
  TRUE, FALSE, 4.3, 38, 156
),
(
  'prod-004', 'cat-men-01',
  'Polo T-Shirt - Premium Quality',
  'পোলো টি-শার্ট - প্রিমিয়াম কোয়ালিটি',
  'polo-t-shirt-premium-quality',
  '<p>Classic polo t-shirt made from breathable pique cotton. Perfect for casual and semi-formal occasions.</p>',
  'ShopSeeMe',
  650, 499,
  ARRAY['sale', 'best_seller']::product_badge[],
  ARRAY['polo', 't-shirt', 'men', 'casual', 'cotton'],
  'Pique Cotton',
  TRUE, TRUE, 4.6, 215, 1240
),
(
  'prod-005', 'cat-kids-01',
  'Kids Frock - Butterfly Print',
  'কিডস ফ্রক - প্রজাপতির ছাপ',
  'kids-frock-butterfly-print',
  '<p>Adorable butterfly print frock for little girls. Soft fabric, comfortable fit, machine washable.</p>',
  'Little Stars',
  450, 349,
  ARRAY['new_arrival', 'sale']::product_badge[],
  ARRAY['kids', 'frock', 'girls', 'butterfly', 'cute'],
  'Soft Cotton',
  TRUE, FALSE, 4.7, 89, 420
),
(
  'prod-006', 'cat-women-01',
  'Salwar Kameez Set - Embroidered',
  'সালোয়ার কামিজ সেট - এমব্রয়ডারড',
  'salwar-kameez-set-embroidered',
  '<p>Elegant 3-piece salwar kameez set with beautiful embroidery work. Comes with matching dupatta. Perfect for special occasions.</p>',
  'Blossom',
  2800, 2199,
  ARRAY['best_seller', 'trending']::product_badge[],
  ARRAY['salwar', 'kameez', 'women', 'embroidery', 'festive', 'set'],
  'Georgette with Cotton Lining',
  TRUE, TRUE, 4.4, 156, 567
)
ON CONFLICT (slug) DO NOTHING;

-- ── Product Variants ─────────────────────────────────────────────────────────

-- Kurti variants (sizes)
INSERT INTO product_variants (product_id, sku, size, color, color_hex, price_offset) VALUES
  ('prod-001', 'KURTI-001-S-RED',  'S',   'Red',    '#D44040', 0),
  ('prod-001', 'KURTI-001-M-RED',  'M',   'Red',    '#D44040', 0),
  ('prod-001', 'KURTI-001-L-RED',  'L',   'Red',    '#D44040', 0),
  ('prod-001', 'KURTI-001-XL-RED', 'XL',  'Red',    '#D44040', 0),
  ('prod-001', 'KURTI-001-S-BLUE', 'S',   'Blue',   '#2563EB', 0),
  ('prod-001', 'KURTI-001-M-BLUE', 'M',   'Blue',   '#2563EB', 0),
  ('prod-001', 'KURTI-001-L-BLUE', 'L',   'Blue',   '#2563EB', 0),
  ('prod-001', 'KURTI-001-S-GRN',  'S',   'Green',  '#16A34A', 0),
  ('prod-001', 'KURTI-001-M-GRN',  'M',   'Green',  '#16A34A', 0)
ON CONFLICT (sku) DO NOTHING;

-- Panjabi variants
INSERT INTO product_variants (product_id, sku, size, color, color_hex, price_offset) VALUES
  ('prod-002', 'PANJ-002-S-WHT',   'S',  'White',  '#FAFAFA', 0),
  ('prod-002', 'PANJ-002-M-WHT',   'M',  'White',  '#FAFAFA', 0),
  ('prod-002', 'PANJ-002-L-WHT',   'L',  'White',  '#FAFAFA', 0),
  ('prod-002', 'PANJ-002-XL-WHT',  'XL', 'White',  '#FAFAFA', 0),
  ('prod-002', 'PANJ-002-XXL-WHT', 'XXL','White',  '#FAFAFA', 100),
  ('prod-002', 'PANJ-002-M-CRM',   'M',  'Cream',  '#FFF8E7', 0),
  ('prod-002', 'PANJ-002-L-CRM',   'L',  'Cream',  '#FFF8E7', 0)
ON CONFLICT (sku) DO NOTHING;

-- Polo T-shirt variants
INSERT INTO product_variants (product_id, sku, size, color, color_hex, price_offset) VALUES
  ('prod-004', 'POLO-004-S-BLK',   'S',  'Black',  '#1A1A18', 0),
  ('prod-004', 'POLO-004-M-BLK',   'M',  'Black',  '#1A1A18', 0),
  ('prod-004', 'POLO-004-L-BLK',   'L',  'Black',  '#1A1A18', 0),
  ('prod-004', 'POLO-004-XL-BLK',  'XL', 'Black',  '#1A1A18', 0),
  ('prod-004', 'POLO-004-S-NVY',   'S',  'Navy',   '#1E3A5F', 0),
  ('prod-004', 'POLO-004-M-NVY',   'M',  'Navy',   '#1E3A5F', 0),
  ('prod-004', 'POLO-004-L-NVY',   'L',  'Navy',   '#1E3A5F', 0),
  ('prod-004', 'POLO-004-S-RED',   'S',  'Red',    '#D44040', 0),
  ('prod-004', 'POLO-004-M-RED',   'M',  'Red',    '#D44040', 0)
ON CONFLICT (sku) DO NOTHING;

-- ── Inventory ───────────────────────────────────────────────────────────────

-- Auto-populate inventory for all variants with default stock
INSERT INTO inventory (variant_id, quantity, reserved, reorder_point, reorder_qty)
SELECT id, 
  FLOOR(RANDOM() * 50 + 10)::INT as quantity,
  0,
  5,
  20
FROM product_variants
ON CONFLICT (variant_id) DO NOTHING;

-- Set some items as low stock / out of stock for testing
UPDATE inventory SET quantity = 3 
WHERE variant_id IN (
  SELECT id FROM product_variants WHERE sku LIKE '%XXL%' LIMIT 3
);

UPDATE inventory SET quantity = 0
WHERE variant_id IN (
  SELECT id FROM product_variants WHERE sku LIKE '%-3XL-%' LIMIT 2
);

-- ── Sample Coupons ───────────────────────────────────────────────────────────

INSERT INTO coupons (code, description, type, value, min_order_amount, max_discount_cap, usage_limit, per_user_limit, is_active) VALUES
  ('WELCOME10', 'Welcome offer - 10% off first order',    'percentage', 10, 500,  200, 10000, 1, TRUE),
  ('SAVE100',   'Flat ৳100 off on orders above ৳1000',   'fixed',     100, 1000, NULL,  5000, 2, TRUE),
  ('FREE1500',  'Free shipping on orders above ৳1500',   'free_shipping', 0, 1500, NULL, NULL, NULL, TRUE),
  ('EID2025',   'Eid Special - 20% off up to ৳500',      'percentage', 20, 800,  500,  2000, 1, TRUE),
  ('FLASH40',   'Flash sale - 40% off',                  'percentage', 40, 300, 1000,   500, 1, FALSE)
ON CONFLICT (code) DO NOTHING;

-- ── Delivery Zones (already in migration, but ensure present) ────────────────

INSERT INTO delivery_zones (name, districts, base_fee, per_kg_fee, free_above, est_days_min, est_days_max) VALUES
  ('Dhaka City',    ARRAY['Dhaka'],                          60, 10, 1000, 1, 2),
  ('Chittagong',    ARRAY['Chittagong'],                     80, 15, 1200, 1, 2),
  ('Major Cities',  ARRAY['Sylhet','Rajshahi','Khulna','Barisal','Mymensingh','Rangpur','Comilla'], 100, 20, 1500, 2, 4),
  ('All Bangladesh',ARRAY[]::TEXT[],                        120, 25, 2000, 3, 6)
ON CONFLICT DO NOTHING;

-- ── Tax Config ───────────────────────────────────────────────────────────────

INSERT INTO tax_config (name, rate, applies_to, is_active) VALUES
  ('Bangladesh VAT', 0.15, 'all', TRUE)
ON CONFLICT DO NOTHING;

-- ── Pricing Rules ────────────────────────────────────────────────────────────

INSERT INTO pricing_rules (name, rule_type, condition_json, is_active, priority) VALUES
  (
    'Low Stock Price Increase',
    'stock',
    '{"stock_below": 5, "demand_threshold": 10, "price_increase": 0.10}',
    TRUE, 10
  ),
  (
    'Excess Stock Clearance',
    'stock',
    '{"stock_above": 100, "price_decrease": 0.15}',
    TRUE, 5
  ),
  (
    'Weekend Promotion',
    'time',
    '{"days": [5, 6], "discount": 0.05}',
    TRUE, 3
  );

COMMENT ON TABLE products IS 'ShopSeeMe product catalog';
COMMENT ON TABLE orders IS 'Customer orders with full tracking';
COMMENT ON TABLE inventory IS 'Real-time stock per product variant';
