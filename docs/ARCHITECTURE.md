# ShopSeeMe — System Architecture

> Production-ready eCommerce platform for Bangladesh.  
> Built on Next.js 15 (App Router) + Supabase + Tailwind CSS + Vercel.

---

## Table of Contents

1. [High-Level Architecture](#1-high-level-architecture)
2. [Tech Stack Decisions](#2-tech-stack-decisions)
3. [Database Design](#3-database-design)
4. [API Design](#4-api-design)
5. [Authentication & Security](#5-authentication--security)
6. [Payment Flow](#6-payment-flow)
7. [Inventory Management](#7-inventory-management)
8. [Search Architecture](#8-search-architecture)
9. [Performance Strategy](#9-performance-strategy)
10. [Frontend Architecture](#10-frontend-architecture)
11. [Admin System](#11-admin-system)
12. [Smart Pricing Engine](#12-smart-pricing-engine)
13. [Scaling Roadmap](#13-scaling-roadmap)
14. [Deployment](#14-deployment)

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                          CLIENT LAYER                                │
│  Next.js 15 App Router · Tailwind CSS · Zustand · PWA (offline)    │
│  Mobile-first (Bangladesh: 85%+ mobile traffic)                     │
└──────────────────────────────┬──────────────────────────────────────┘
                               │ HTTPS
                    ┌──────────▼──────────┐
                    │   Vercel Edge CDN   │
                    │  Singapore (sin1)   │
                    │  Global CDN cache   │
                    └──────────┬──────────┘
                               │
┌──────────────────────────────▼──────────────────────────────────────┐
│                        MIDDLEWARE LAYER                              │
│  src/middleware.ts                                                   │
│  ├── Auth guard (Supabase session check)                            │
│  ├── Rate limiting (per-IP, per-route)                              │
│  ├── COD fraud prevention                                           │
│  ├── Security headers (CSP, HSTS, XSS, Referrer-Policy)           │
│  └── i18n routing (/bn/* alias)                                     │
└────────────┬────────────────────────────┬────────────────────────────┘
             │                            │
┌────────────▼──────────┐    ┌────────────▼────────────────────────────┐
│   SERVER COMPONENTS   │    │          API ROUTES                     │
│   (SSR + ISR)        │    │  /api/orders, /api/products, etc.       │
│   Metadata + SEO     │    │  48 route handlers                      │
│   Structured Data    │    │  All server-side, no client secrets      │
└────────────┬──────────┘    └────────────┬────────────────────────────┘
             │                            │
┌────────────▼────────────────────────────▼────────────────────────────┐
│                       SUPABASE BACKEND                               │
│                                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────┐  ┌───────────┐  │
│  │  PostgreSQL  │  │     Auth     │  │  Storage  │  │ Realtime  │  │
│  │  34 tables   │  │  Email+OAuth │  │  4 buckets│  │ (future)  │  │
│  │  RLS on all  │  │  JWT tokens  │  │  CDN URLs │  │           │  │
│  └──────────────┘  └──────────────┘  └───────────┘  └───────────┘  │
└──────────────────────────────────────────────────────────────────────┘
             │
┌────────────▼────────────────────────────────────────────────────────┐
│                     EXTERNAL SERVICES                                │
│  SSLCommerz (payments) · Resend (email) · Algolia (search, opt.)   │
│  Sanity (CMS, opt.) · Google Analytics · Google OAuth              │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 2. Tech Stack Decisions

### Why Next.js 15 App Router?

- **ISR** (Incremental Static Regeneration) gives product pages <1s load time with automatic cache revalidation
- **Server Components** reduce JS bundle size — critical for Bangladesh 3G/4G users
- **Streaming + Suspense** lets the page shell load instantly while data fetches
- **Middleware** runs at the edge for auth checks without cold starts

### Why Supabase over Firebase/DynamoDB?

- **PostgreSQL** with full SQL power (complex inventory queries, CTEs, window functions)
- **Row-Level Security** (RLS) enforces data isolation at the database level, not application level
- **Auth** with email + OAuth out of the box, JWT-compatible
- **Storage** with CDN for product images/videos
- **Built-in** full-text search via `tsvector` (no Algolia needed initially)
- **Realtime** subscriptions for future live order tracking

### Why Tailwind CSS?

- No runtime CSS — all styles purged and inlined at build time
- Utility-first enables rapid UI iteration
- CSS variables for design tokens (brand colors, etc.) override Tailwind defaults
- Small final bundle on mobile

### Why Zustand over Redux?

- Minimal boilerplate for cart state
- Supports optimistic updates natively
- Works in both client components and server actions
- `devtools` middleware for debugging

### Why SSLCommerz?

- Only payment gateway supporting all Bangladeshi payment methods: Visa/MC + bKash + Nagad + Rocket + Dutch-Bangla + and more
- Simple redirect-based flow (no complex JS SDK needed)
- IPN for server-to-server payment verification
- Well-documented sandbox for testing

---

## 3. Database Design

### Core Design Principles

**Snapshot pattern for orders** — `order_items` stores a snapshot of `product_name`, `unit_price`, and `variant_info` at time of purchase. This ensures order history is immutable even if products are edited or deleted.

**Atomic inventory reservation** — PostgreSQL `FOR UPDATE` row lock in `reserve_inventory()` prevents race conditions under concurrent checkout load.

**Soft deletes** — Products are archived (`is_archived = true`), not hard-deleted, to preserve order history integrity.

**Search vectors** — `products.search_vector` is a `tsvector` column updated via trigger, enabling fast Supabase FTS without Algolia.

### Key Relationships

```
categories (hierarchical, parent_id self-ref)
  └── products
        ├── product_variants (size × color combinations)
        │     └── inventory (quantity, reserved per variant)
        │     └── product_media (images, videos)
        └── reviews
        └── recently_viewed
        └── flash_sale_products
        └── bundle_items

users (auth.users)
  └── profiles (role, preferences)
  └── addresses (multiple, one default)
  └── orders
  │     └── order_items (snapshot of product at purchase time)
  │     └── order_status_history (full audit trail)
  └── returns
  │     └── return_items
  └── wishlist
  └── carts
  │     └── cart_items
  └── notifications
  └── restock_alerts
  └── recently_viewed
  └── coupon_usage
  └── ab_assignments
```

### Inventory State Machine

```
inventory.quantity = total physical stock
inventory.reserved = holds for active orders

Available = quantity - reserved

reserve_inventory(variant_id, qty)
  → quantity unchanged, reserved += qty
  → Called at: checkout initiation
  → Returns: boolean (false if insufficient stock)

deduct_inventory(variant_id, qty, order_id)
  → quantity -= qty, reserved -= qty
  → Called at: payment confirmed (SSLCommerz success/IPN)
  → Logs to: inventory_log

release_inventory(variant_id, qty, reason)
  → reserved -= qty (quantity unchanged)
  → Called at: payment failed/cancelled/order cancelled
  → Logs to: inventory_log
```

### Order Status Machine

```
pending
  ├─→ confirmed  (payment confirmed or COD placed)
  │     ├─→ packed
  │     │     └─→ shipped
  │     │           ├─→ out_for_delivery
  │     │           │     └─→ delivered  ✓
  │     │           └─→ returned
  │     └─→ cancelled
  └─→ cancelled   (payment failed, timeout, or customer request)
```

All status changes are automatically logged to `order_status_history` via `trg_order_status` trigger.

---

## 4. API Design

### Conventions

- All routes under `/api/*`
- Response format: `{ data: T }` for success, `{ error: string }` for failures
- HTTP status codes follow REST semantics (200, 201, 400, 401, 403, 404, 409, 429, 500)
- Paginated responses: `{ data: T[], total: number, page: number, per_page: number }`
- Admin routes: always check `profiles.role` in addition to session auth

### Route Map

```
PUBLIC
  GET  /api/products               List products (search, filter, sort, paginate)
  GET  /api/products/:id           Single product
  GET  /api/bundles                Bundle deals
  GET  /api/flash-sales            Active flash sales
  GET  /api/search                 Full-text search + autocomplete + trending
  GET  /api/shipping/zones         Delivery zones and fees
  POST /api/coupons/validate       Validate a coupon code
  POST /api/restock                Subscribe to restock alert
  GET  /api/sitemap                XML sitemap

AUTHENTICATED (any user)
  GET/POST/PATCH/DELETE /api/cart         Cart management (guest + auth)
  GET/POST/DELETE       /api/wishlist     Wishlist management
  GET/PATCH             /api/notifications Notification list + mark read
  GET                   /api/account/recently-viewed
  GET/POST              /api/reviews      Product reviews
  POST                  /api/upload       File upload to Supabase Storage

  GET/POST              /api/orders       Order list / create order
  GET/PATCH             /api/orders/:id   Order detail / cancel
  POST                  /api/orders/:id/reorder
  GET/POST              /api/returns      Return request list / submit
  GET                   /api/account/profile
  PATCH                 /api/account/profile  Update profile
  GET/POST/PATCH/DELETE /api/account/addresses

PAYMENT WEBHOOKS (no auth — signature verified instead)
  POST /api/payment/success         SSLCommerz success redirect
  POST /api/payment/fail            SSLCommerz fail redirect
  POST /api/payment/cancel          SSLCommerz cancel redirect
  POST /api/payment/ipn             SSLCommerz IPN (server-to-server)

ADMIN ONLY
  GET/PATCH /api/admin/orders       Order management
  PATCH     /api/admin/orders/:id   Update order status / tracking
  GET       /api/admin/customers    Customer list
  GET/POST  /api/admin/coupons      Coupon management
  PUT/PATCH /api/admin/coupons/:id
  GET       /api/admin/reviews      Review moderation queue
  PATCH     /api/admin/reviews/:id  Approve/reject review
  DELETE    /api/admin/reviews/:id
  GET       /api/admin/returns      Return management
  PATCH     /api/admin/returns/:id  Update return status / issue refund
  GET       /api/analytics/summary  Dashboard analytics
  POST      /api/analytics/event    Track custom events
  PATCH     /api/inventory          Update stock level
  POST      /api/inventory          Bulk stock update
  POST      /api/products/bulk      Bulk product update/delete
  POST      /api/admin/algolia/reindex   Full Algolia reindex

CRON (CRON_SECRET auth)
  GET /api/cron/smart-pricing       Run smart pricing engine
  GET /api/cron/restock-notify      Send restock alert emails
  GET /api/cron/refresh-trending    Refresh trending searches view
  GET /api/cron/cleanup-carts       Delete stale guest carts
```

---

## 5. Authentication & Security

### Authentication Flow

```
Email/Password:
  User → POST /auth/login → Supabase Auth → JWT → Cookie → Middleware

Google OAuth:
  User → /auth/login → supabase.auth.signInWithOAuth('google')
       → Google → Supabase callback → /auth/callback/route.ts
       → Profile upsert → Redirect to /account

Session Management:
  - JWT stored in HTTP-only cookie (managed by @supabase/ssr)
  - Auto-refresh via middleware on every request
  - 1-hour JWT expiry, 30-day refresh token
```

### Security Layers

```
Layer 1: Middleware (src/middleware.ts)
  - Validates session on every request
  - Redirects unauthenticated users away from protected routes
  - Rate limiting: per-IP per-route
  - COD fraud: max 3 COD orders/hour per IP
  - Sets CSP, HSTS, X-Frame-Options, Referrer-Policy on all responses

Layer 2: API Route Guards
  - Every API route re-checks session independently
  - Admin routes check profiles.role after session
  - Cannot trust middleware alone (defense in depth)

Layer 3: Database RLS
  - Even if a bug bypasses Layer 1 and 2, RLS prevents data leakage
  - Customers can only SELECT/UPDATE their own rows
  - Anon users can only read public product/category data
  - Service role key (bypasses RLS) only used in server-side admin APIs

Layer 4: Payment Verification
  - SSLCommerz: val_id server-side validated via Validation API
  - Amount cross-checked against database total_amount (±1 BDT tolerance)
  - IPN hash verified with HMAC-MD5 + store password
```

---

## 6. Payment Flow

### SSLCommerz Integration

```
1. User clicks "Place Order"
   └── POST /api/orders
         ├── Validate cart items
         ├── Check inventory (reserve)
         ├── Calculate totals (subtotal + shipping + 15% VAT)
         ├── Validate coupon (if any)
         ├── Create order (status: pending, payment_status: pending)
         ├── Create order_items
         ├── POST to SSLCommerz init API
         └── Return { payment_url } to browser

2. Browser redirects to SSLCommerz payment page
   └── User pays via card / bKash / Nagad / Rocket / etc.

3a. Payment SUCCESS
    └── SSLCommerz redirects to /api/payment/success
          ├── Parse POST form data (val_id, tran_id, amount)
          ├── Validate with SSLCommerz Validation API
          ├── Cross-check amount vs order.total_amount
          ├── Update order: status=confirmed, payment_status=paid
          ├── deduct_inventory for all order items
          ├── Create notification for user
          └── Redirect to /orders/:id?payment=success

3b. Payment FAIL
    └── SSLCommerz redirects to /api/payment/fail
          ├── release_inventory (reserved → freed)
          ├── Update order: status=cancelled, payment_status=failed
          └── Redirect to /checkout/failed

3c. Payment CANCEL
    └── SSLCommerz redirects to /api/payment/cancel
          ├── release_inventory
          ├── Update order: status=cancelled
          └── Redirect to /checkout/failed

4. IPN (Instant Payment Notification) — server-to-server backup
   └── POST /api/payment/ipn (called by SSLCommerz servers)
         ├── Verify IPN HMAC hash
         ├── Skip if order already paid (idempotent)
         ├── Same validation logic as success handler
         └── Returns 200 OK (required by SSLCommerz)
```

### COD (Cash on Delivery)

```
1. User selects COD at checkout
   └── POST /api/orders
         ├── Validate cart + inventory (no reservation for COD)
         ├── Create order (status: confirmed, payment_status: pending)
         └── Return { is_cod: true, order_id }

2. Fraud prevention
   ├── Rate limit: max 3 COD orders per IP per hour
   ├── Admin can flag/block suspicious accounts
   └── Future: phone OTP verification for COD

3. Delivery
   └── Courier collects payment on delivery
         └── Admin marks order as delivered
               └── payment_status = paid (manual)
```

---

## 7. Inventory Management

### Concurrency Safety

The `reserve_inventory` PostgreSQL function uses `FOR UPDATE` row-level locking:

```sql
SELECT quantity - reserved INTO available
FROM inventory WHERE variant_id = p_variant_id FOR UPDATE;
```

This means under concurrent checkouts for the same variant, requests are serialized at the database level. No two users can over-reserve the same stock.

### Inventory Log

Every stock change is recorded in `inventory_log`:

| reason | trigger |
|--------|---------|
| `reservation` | Checkout initiated |
| `purchase` | Payment confirmed |
| `payment_failed` | Payment failed |
| `payment_cancelled` | Payment cancelled |
| `customer_cancelled` | Customer cancelled order |
| `return` | Item returned |
| `manual_adjustment` | Admin stock correction |
| `bulk_update` | Bulk admin import |
| `restock` | New stock received |

### Low Stock Alerts

When `inventory.quantity - inventory.reserved <= inventory.reorder_point`:
- Admin dashboard flags the variant as "Low Stock"
- Warehouse staff can view filtered low-stock list at `/admin/inventory`
- `restock_alerts` table notifies subscribed customers when stock is restored

---

## 8. Search Architecture

### Two-Tier Search Strategy

```
Tier 1 — Supabase Full-Text Search (default, always available)
  - products.search_vector (tsvector) updated via trigger
  - Weights: name (A) > brand (B) > tags (B) > description (C)
  - PostgreSQL websearch syntax: "kurti OR salwar"
  - Fallback: ILIKE fuzzy match if FTS returns < 3 results
  - Response cached: 60s at Vercel edge

Tier 2 — Algolia (optional, for scale)
  - Enable by setting NEXT_PUBLIC_ALGOLIA_APP_ID + ALGOLIA_ADMIN_KEY
  - Full-text, typo-tolerant, faceted search
  - Autocomplete with instant results (<50ms)
  - Reindex via POST /api/admin/algolia/reindex
  - Automatically used if env vars present (src/lib/algolia/index.ts)
```

### Search Features

- **Autocomplete** — `/api/search?type=autocomplete&q=kurti` — returns 6 products with images
- **Full search** — `/api/search?type=products&q=...` — full pagination, filters
- **Trending** — `/api/search?type=trending` — from `trending_searches` materialized view (refreshed hourly)
- **Search logging** — every query logged to `search_queries` for analytics

---

## 9. Performance Strategy

### Rendering Strategy

| Page | Strategy | Revalidation | Why |
|------|----------|-------------|-----|
| Home `/` | ISR | 60s | Dynamic flash sales + featured products |
| Product listing `/products` | Client-side (CSR) | Real-time | User applies filters dynamically |
| Product detail `/products/[slug]` | ISR | 300s (5min) | Price/stock changes infrequent |
| Order detail `/orders/[id]` | SSR | Per-request | Always fresh status |
| Account `/account` | SSR | Per-request | Personal data |
| Admin | SSR | Per-request | Needs live data |
| Static pages | Static | Build-time | Rarely change |

### Image Optimization

- Next.js `<Image>` with `formats: ['image/avif', 'image/webp']`
- `fill` + explicit `sizes` prop prevents layout shift (CLS = 0)
- Product thumbnails: `sizes="(max-width: 640px) 50vw, 25vw"`
- Priority images on above-fold cards (`priority={i < 4}`)
- Supabase Storage serves via CDN (global edge)
- `minimumCacheTTL: 86400` (1 day)

### Bundle Optimization

- `next-pwa` service worker caches fonts, images, static pages offline
- Code splitting via Next.js App Router (each page is its own chunk)
- Tailwind CSS: only used classes included in final bundle (<15KB)
- No large client-side libraries — recharts/d3 only in admin

### Database Query Optimization

- Composite indexes on frequently filtered columns
- `idx_products_search` GIN index for full-text search
- `idx_products_active` partial index (`WHERE is_active = TRUE`)
- `idx_orders_user` for customer order history queries
- Materialized view for trending searches (avoid COUNT queries on every request)

---

## 10. Frontend Architecture

### Component Hierarchy

```
RootLayout (server)
  └── Providers (client) — CartProvider + ToastProvider
        ├── Navbar (server — fetches user session)
        │     ├── CartDrawer (client — reads Zustand cart)
        │     └── Search overlay (client)
        └── Page Content
              ├── Server Components (data fetching, SEO)
              └── Client Components (interactivity)
```

### State Management

```
Global State (Zustand — cart.store.ts)
  - cart items, quantity, subtotal
  - optimistic updates (UI updates before server confirms)
  - persisted across navigation

Server State (React cache / SWR pattern)
  - product data, orders, addresses
  - fetched in Server Components where possible
  - Client fetch via /api/* routes elsewhere

Local State (React useState)
  - form inputs, modal open/close, tab selection
  - temporary UI state that doesn't need persistence
```

### Design System

Design tokens defined as CSS custom properties in `globals.css`:

```css
--brand-primary:    #D44040   /* ShopSeeMe Crimson */
--brand-secondary:  #2E5C4E   /* Deep Teal */
--brand-accent:     #F5B940   /* Warm Amber */
--brand-bg:         #FAFAF7   /* Warm Ivory background */
--brand-ink:        #1A1A18   /* Near-black text */
--font-display:     'Playfair Display'  /* headings */
--font-body:        'DM Sans'           /* body text */
```

All Tailwind classes reference these tokens via `brand-*` color scale.

---

## 11. Admin System

### Role Hierarchy

```
super_admin
  └── Can: everything including delete super_admins
admin
  └── Can: all products, orders, customers, coupons, reviews, returns, inventory
warehouse_staff
  └── Can: view + update inventory, view + update order status/tracking
customer
  └── Can: own orders, own cart, own wishlist, own reviews, own returns
```

### Admin Data Flow

```
Admin pages (Client Components)
  └── fetch → /api/admin/* routes
        └── requireAdmin() check (session + role)
              └── createAdminClient() — Supabase service role (bypasses RLS)
                    └── Direct database access
```

Service role client (`createAdminClient()`) bypasses RLS and is **only** instantiated inside server-side API routes that have already verified admin role. Never returned to the client.

---

## 12. Smart Pricing Engine

### Algorithm

```
Every 6 hours:
  FOR each active product:
    1. Get sales_last_7d (from order_items)
    2. Get current_stock (inventory.quantity - inventory.reserved)
    3. Load matching pricing_rules (by product_id OR global)
    4. Apply rules by priority:

       Rule: demand
         IF sold_last_7d >= demand_threshold AND stock_below <= threshold
         THEN price += base_price * price_increase (e.g. +10%)

       Rule: stock
         IF quantity > stock_above
         THEN price -= base_price * price_decrease (e.g. -15%)

       Rule: time
         IF current day in rule.days AND current hour in rule.hours
         THEN price -= base_price * discount (e.g. -5% on weekends)

    5. Apply safety caps:
       floor   = base_price * 0.60  (never below 60% of base)
       ceiling = base_price * 1.50  (never above 150% of base)

    6. Round to nearest integer (BDT has no subunits in display)

    7. IF |new_price - current_price| / current_price > 1%
       THEN UPDATE products.dynamic_price = new_price
```

### Price Priority

```
Display price = dynamic_price ?? sale_price ?? base_price + variant.price_offset
```

`dynamic_price` is always the final override. Set to `NULL` to disable smart pricing for a product.

---

## 13. Scaling Roadmap

### Phase 1: Launch (0–5k orders/month)
Current setup handles this comfortably.
- Vercel Hobby/Pro
- Supabase Free/Pro
- Supabase FTS for search
- Resend free tier (100 emails/day)

### Phase 2: Growth (5k–50k orders/month)
- Add Algolia for search (typo-tolerant, instant)
- Add Upstash Redis for cart sessions + rate limiting
  - Replace in-memory `rateLimitStore` in middleware
- Supabase Pro with PgBouncer connection pooling
- Add Cloudflare for DDoS protection + WAF
- Dedicated cron server (replace Vercel cron)

### Phase 3: Scale (50k+ orders/month)
- Read replicas for product queries (Supabase Pro)
- Split storefront + admin into separate Vercel deployments
- Message queue (Inngest / Trigger.dev) for:
  - Order processing pipeline
  - Email sending (replace direct Resend calls)
  - Inventory reconciliation
- Full Algolia integration with InstantSearch UI
- CDN for Supabase Storage (Cloudflare R2 mirror)
- Monitoring: Sentry (errors) + Datadog (APM)
- Multi-region Vercel deployment (add `bom1` for India)

### Performance Bottlenecks to Watch

| Threshold | Action |
|-----------|--------|
| >100 concurrent carts | Move sessions to Redis |
| >500k product records | Add Algolia (Supabase FTS degrades) |
| >10k req/min | Upgrade Vercel plan, add CDN |
| >50k orders/month | Add PgBouncer connection pooling |
| DB CPU >80% | Add read replica for product queries |

---

## 14. Deployment

### Vercel Configuration

```
Region:      sin1 (Singapore) — lowest latency for Bangladesh
Framework:   nextjs
Node.js:     20.x
```

### Environment Variables Required

```
NEXT_PUBLIC_SUPABASE_URL         ← Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY    ← Supabase anon key (safe in browser)
SUPABASE_SERVICE_ROLE_KEY        ← Server-only, admin access
NEXT_PUBLIC_BASE_URL             ← Your production domain
SSLCOMMERZ_STORE_ID              ← SSLCommerz merchant ID
SSLCOMMERZ_STORE_PASSWD          ← SSLCommerz merchant password
RESEND_API_KEY                   ← Resend email API key
CRON_SECRET                      ← Random secret for cron auth
EMAIL_FROM                       ← Sender email address
NEXT_PUBLIC_WHATSAPP_NUMBER      ← WhatsApp number (no +)
```

### CI/CD Pipeline (Recommended)

```
GitHub → Vercel (auto-deploy on push to main)

Branches:
  main        → Production (shopsee.me)
  staging     → Preview (staging.shopsee.me)
  feature/*   → Preview URLs

Database migrations:
  Run manually via Supabase CLI before deploying breaking changes.
  Never run migrations via app code (use supabase db push).
```

### Monitoring Checklist

- [ ] Vercel Analytics (built-in, enabled via @vercel/analytics)
- [ ] Vercel Speed Insights (built-in, enabled via @vercel/speed-insights)
- [ ] Google Analytics 4 (via NEXT_PUBLIC_GA_MEASUREMENT_ID)
- [ ] Supabase Dashboard — database metrics, slow queries
- [ ] SSLCommerz merchant dashboard — payment success rate
- [ ] Uptime monitoring — e.g. UptimeRobot, Better Uptime

---

*Last updated: May 2025*  
*Architecture version: 1.0.0*
