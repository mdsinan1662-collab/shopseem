# ShopSeeMe — Supabase Database Guide

## Quick Setup

### Option A: Supabase CLI (Recommended)

```bash
# 1. Install Supabase CLI
npm install -g supabase

# 2. Log in
supabase login

# 3. Link to your project (get ref from app.supabase.com)
supabase link --project-ref YOUR_PROJECT_REF

# 4. Apply all migrations in order
supabase db push

# 5. Run seed data (optional but recommended)
supabase db reset   # careful! drops and recreates

# 6. Generate TypeScript types
npm run db:types
```

### Option B: Manual (Supabase Dashboard → SQL Editor)

Run in this exact order:

1. `migrations/001_schema.sql` — all tables, indexes, triggers, functions
2. `migrations/002_rls.sql`    — Row-Level Security policies
3. `migrations/003_performance.sql` — performance indexes and views
4. `migrations/004_functions.sql`   — helper functions and pg_cron setup
5. `seed/001_seed.sql`              — sample categories, products, coupons

---

## Migration Files

| File | Purpose | Run Order |
|------|---------|-----------|
| `001_schema.sql` | Core schema: 34 tables, functions, triggers | 1st |
| `002_rls.sql` | Row-Level Security on all tables | 2nd |
| `003_performance.sql` | Additional indexes, materialized views | 3rd |
| `004_functions.sql` | Helper functions, pg_cron, admin views | 4th |
| `seed/001_seed.sql` | Sample data for development/staging | Last |

---

## Storage Buckets

Create these in Supabase Dashboard → Storage:

| Bucket | Public | Max File Size | Allowed Types |
|--------|--------|--------------|---------------|
| `products` | ✅ Public | 50 MB | image/*, video/mp4, video/webm |
| `avatars` | ✅ Public | 5 MB | image/* |
| `documents` | ❌ Private | 10 MB | application/pdf |
| `reviews` | ✅ Public | 10 MB | image/* |

### Storage Policies (run in SQL Editor after creating buckets):

```sql
-- products bucket: admin upload, public read
CREATE POLICY "products_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'products');

CREATE POLICY "products_admin_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'products'
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

-- avatars bucket: user uploads their own
CREATE POLICY "avatars_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "avatars_user_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- documents bucket: owner read only
CREATE POLICY "documents_owner_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'documents'
    AND auth.role() = 'authenticated'
  );

-- reviews bucket: authenticated upload, public read
CREATE POLICY "reviews_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'reviews');

CREATE POLICY "reviews_auth_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'reviews'
    AND auth.uid() IS NOT NULL
  );
```

---

## Auth Setup

In Supabase Dashboard → Authentication:

### Email Provider
- Enable email/password sign-up
- Set confirm email: **enabled** (recommended for production)
- Site URL: `https://shopsee.me`

### Google OAuth
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create OAuth 2.0 credentials
3. Authorised redirect URI: `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
4. Copy Client ID + Secret into Supabase Auth → Google provider

### Redirect URLs (add all of these):
```
https://shopsee.me/auth/callback
https://shopsee.me/auth/callback?*
http://localhost:3000/auth/callback
http://localhost:3000/auth/callback?*
```

---

## Make Yourself Admin

After creating your account on the app, run in SQL Editor:

```sql
-- Replace with your actual user UUID from auth.users
UPDATE profiles
SET role = 'super_admin'
WHERE id = 'YOUR_USER_UUID_HERE';
```

Find your UUID:
```sql
SELECT id, email FROM auth.users ORDER BY created_at DESC LIMIT 5;
```

---

## Key Database Concepts

### Inventory System
- `inventory.quantity` = total physical stock
- `inventory.reserved` = items reserved in active orders (not yet confirmed paid)
- Available stock = `quantity - reserved`
- `reserve_inventory(variant_id, qty)` — called at checkout, returns boolean
- `deduct_inventory(variant_id, qty, order_id)` — called on payment confirmation
- `release_inventory(variant_id, qty, reason)` — called on cancellation/failure

### Order Flow
```
Cart → reserve_inventory → Create Order (pending)
  → SSLCommerz payment → deduct_inventory → Order (confirmed)
  → [Admin] → packed → shipped → out_for_delivery → delivered
  OR
  Payment failed → release_inventory → Order (cancelled)
```

### Row-Level Security
Every table has RLS enabled. Key rules:
- **Customers** only see their own data (orders, addresses, cart, etc.)
- **Public** can read active products, categories, bundles, delivery zones
- **Admin/super_admin** can read and write everything
- **warehouse_staff** can read/update inventory and orders

---

## Useful SQL Queries for Admin

```sql
-- Revenue today
SELECT COALESCE(SUM(total_amount), 0) as revenue_today
FROM orders
WHERE DATE(created_at) = CURRENT_DATE AND payment_status = 'paid';

-- Low stock variants
SELECT p.name_en, pv.sku, pv.size, pv.color,
       i.quantity, i.reserved, i.quantity - i.reserved as available
FROM inventory i
JOIN product_variants pv ON pv.id = i.variant_id
JOIN products p ON p.id = pv.product_id
WHERE i.quantity - i.reserved <= i.reorder_point
ORDER BY i.quantity - i.reserved ASC;

-- Orders needing attention (pending > 2 hours)
SELECT order_number, total_amount, payment_method, created_at
FROM orders
WHERE status = 'pending'
  AND created_at < NOW() - INTERVAL '2 hours'
ORDER BY created_at ASC;

-- Top selling products this month
SELECT p.name_en, SUM(oi.quantity) as units_sold, SUM(oi.total_price) as revenue
FROM order_items oi
JOIN products p ON p.id = oi.product_id
JOIN orders o ON o.id = oi.order_id
WHERE o.created_at >= DATE_TRUNC('month', NOW())
  AND o.payment_status = 'paid'
GROUP BY p.id, p.name_en
ORDER BY revenue DESC LIMIT 10;
```

---

## pg_cron (Supabase Pro only)

If on Supabase Pro, enable scheduled database jobs:

```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Refresh trending searches hourly
SELECT cron.schedule(
  'refresh-trending',
  '0 * * * *',
  $$SELECT refresh_trending_searches_fn()$$
);

-- Release expired payment reservations every hour
SELECT cron.schedule(
  'release-expired-reservations',
  '0 * * * *',
  $$SELECT release_expired_reservations()$$
);

-- Clean up stale guest carts daily at 2am
SELECT cron.schedule(
  'cleanup-guest-carts',
  '0 2 * * *',
  $$DELETE FROM carts
    WHERE user_id IS NULL
    AND updated_at < NOW() - INTERVAL '30 days'$$
);
```

On Supabase Free/Pro without pg_cron, these are handled by Vercel cron jobs.
