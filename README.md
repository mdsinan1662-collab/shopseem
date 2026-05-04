<div align="center">

# 🛍️ ShopSeeMe

**Bangladesh's Premier Clothing eCommerce Platform**

[![Next.js](https://img.shields.io/badge/Next.js-15.2-black?logo=next.js)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green?logo=supabase)](https://supabase.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8?logo=tailwindcss)](https://tailwindcss.com)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel)](https://vercel.com)

*Fast · Mobile-First · Built for Bangladesh*

</div>

---

## 🚀 Quick Start

### Requirements

| Tool | Version |
|------|---------|
| Node.js | ≥ 20.0 |
| npm | ≥ 10.0 |
| Supabase account | Free tier |
| Vercel account | Free tier |

### 1 — Install

```bash
cd shopsee-me
npm install
```

### 2 — Configure environment

```bash
cp .env.example .env.local
# Open .env.local and fill in all values
# Minimum required: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
```

### 3 — Set up database

**Option A — Supabase CLI (recommended):**
```bash
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

**Option B — Manual (Supabase SQL Editor), in order:**
```
supabase/migrations/001_schema.sql
supabase/migrations/002_rls.sql
supabase/migrations/003_performance.sql
supabase/migrations/004_functions.sql
supabase/seed/001_seed.sql          ← sample data
```

### 4 — Create storage buckets

In Supabase Dashboard → Storage, create: `products` (public), `avatars` (public), `documents` (private), `reviews` (public)

See `supabase/README.md` for bucket policy SQL.

### 5 — Enable Google OAuth

Supabase Dashboard → Authentication → Google → add Client ID & Secret
→ Redirect URL: `https://shopsee.me/auth/callback`

### 6 — Run

```bash
npm run dev
# Open http://localhost:3000
```

### 7 — Make yourself admin

```sql
UPDATE profiles SET role = 'super_admin'
WHERE id = 'YOUR_UUID';  -- from auth.users table
```

### 8 — Deploy

```bash
vercel --prod
# Add all .env.local values to Vercel → Settings → Environment Variables
```

---

## 🗺 Project Structure

```
shopsee-me/
├── src/
│   ├── app/                        # Next.js 15 App Router
│   │   ├── (pages)
│   │   │   ├── page.tsx            # Home — SSR, ISR 60s
│   │   │   ├── products/           # Product listing + detail
│   │   │   ├── search/             # Search with autocomplete
│   │   │   ├── flash-sales/        # Flash sale countdown
│   │   │   ├── bundles/            # Bundle deals
│   │   │   ├── checkout/           # 4-step checkout wizard
│   │   │   ├── orders/             # Order history + tracking
│   │   │   ├── account/            # User dashboard
│   │   │   ├── wishlist/           # Saved products
│   │   │   ├── returns/            # Return requests
│   │   │   ├── invoices/           # PDF invoice viewer
│   │   │   ├── auth/               # Login / Register / OAuth
│   │   │   ├── about/              # About ShopSeeMe
│   │   │   ├── contact/            # Contact form + WhatsApp
│   │   │   ├── size-guide/         # Size charts
│   │   │   ├── shipping/           # Delivery zones + FAQ
│   │   │   ├── privacy/            # Privacy policy
│   │   │   ├── terms/              # Terms of service
│   │   │   └── admin/              # Admin panel (10 pages)
│   │   └── api/                    # 48 API routes
│   │       ├── products/           # CRUD + bulk + recommendations
│   │       ├── orders/             # Create, list, cancel, reorder
│   │       ├── cart/               # Add, update, remove, guest carts
│   │       ├── payment/            # SSLCommerz success/fail/cancel/IPN
│   │       ├── inventory/          # Stock management
│   │       ├── wishlist/           # Add/remove wishlist
│   │       ├── reviews/            # Submit + list reviews
│   │       ├── search/             # Full-text + autocomplete + trending
│   │       ├── coupons/            # Validate coupon codes
│   │       ├── bundles/            # Bundle deals
│   │       ├── flash-sales/        # Flash sale data
│   │       ├── returns/            # Return requests
│   │       ├── restock/            # Back-in-stock alerts
│   │       ├── notifications/      # User notifications
│   │       ├── upload/             # File uploads to Supabase Storage
│   │       ├── analytics/          # Dashboard stats + event tracking
│   │       ├── sitemap/            # Dynamic XML sitemap
│   │       ├── account/            # Profile, addresses, recently viewed
│   │       ├── auth/               # Sign out
│   │       ├── flash-sales/        # Flash sale management
│   │       ├── admin/              # Admin-only: orders, customers,
│   │       │                       # coupons, reviews, returns, algolia
│   │       └── cron/               # Scheduled jobs (4)
│   ├── components/
│   │   ├── layout/                 # Navbar, Footer, HomePage, StaticPageLayout
│   │   ├── product/                # ProductCard, ProductDetail, Reviews,
│   │   │                           # ProductListing, FlashSales, Search,
│   │   │                           # Personalization (Recently Viewed, etc.)
│   │   ├── cart/                   # CartDrawer
│   │   ├── checkout/               # CheckoutPage (4-step)
│   │   ├── order/                  # OrderTracking, ReturnRequestForm
│   │   ├── account/                # AccountDashboard (6 tabs)
│   │   ├── admin/                  # AdminDashboard, AdminProducts,
│   │   │                           # AdminOrders (inline order mgmt)
│   │   └── shared/                 # Toast, Modal, CartProvider
│   ├── lib/
│   │   ├── supabase/               # client.ts, server.ts, database.types.ts
│   │   ├── sslcommerz/             # Payment gateway integration
│   │   ├── algolia/                # Search with Supabase FTS fallback
│   │   ├── sanity/                 # CMS client + schema definitions
│   │   ├── email/                  # Resend transactional emails
│   │   ├── pdf/                    # HTML invoice generator
│   │   └── analytics/              # Smart pricing engine + A/B testing
│   ├── store/
│   │   └── cart.store.ts           # Zustand cart (optimistic updates)
│   ├── hooks/                      # useCart, useDebounce, useWishlist,
│   │                               # useSearch, useMediaQuery, etc.
│   ├── types/
│   │   └── index.ts                # All TypeScript interfaces
│   ├── utils/
│   │   └── index.ts                # Price, date, validation, analytics helpers
│   ├── styles/
│   │   └── globals.css             # Design system, CSS variables, components
│   ├── middleware.ts               # Auth guard, rate limiting, security headers
│   └── app/
│       └── providers.tsx           # CartProvider + ToastProvider
├── supabase/
│   ├── migrations/                 # 4 ordered SQL migration files
│   ├── seed/                       # Sample data
│   ├── config.toml                 # Supabase CLI config
│   └── README.md                   # Full database guide
├── public/
│   ├── manifest.json               # PWA manifest
│   └── robots.txt                  # SEO robots rules
├── docs/
│   └── ARCHITECTURE.md             # Full system architecture
├── .env.example                    # Environment variables template
├── .eslintrc.json                  # ESLint rules
├── .gitignore                      # Git ignore rules
├── .prettierrc                     # Code formatter config
├── next.config.js                  # Next.js + PWA configuration
├── package.json                    # Dependencies and scripts
├── postcss.config.js               # PostCSS (Tailwind)
├── tailwind.config.ts              # Design tokens and theme
├── tsconfig.json                   # TypeScript configuration
└── vercel.json                     # Vercel deployment + cron jobs
```

---

## 🗄 Database (34 tables)

| Group | Tables |
|-------|--------|
| **Users** | `profiles`, `addresses` |
| **Catalog** | `categories`, `products`, `product_variants`, `product_media` |
| **Inventory** | `inventory`, `inventory_log` |
| **Shopping** | `wishlist`, `carts`, `cart_items`, `recently_viewed` |
| **Orders** | `orders`, `order_items`, `order_status_history` |
| **Reviews** | `reviews` |
| **Promotions** | `coupons`, `coupon_usage`, `bundles`, `bundle_items`, `flash_sales`, `flash_sale_products` |
| **Returns** | `returns`, `return_items`, `invoices` |
| **Delivery** | `delivery_zones`, `tax_config` |
| **Notifications** | `notifications`, `restock_alerts` |
| **Analytics** | `search_queries`, `page_views`, `trending_searches` (view) |
| **Pricing** | `pricing_rules` |
| **A/B Testing** | `ab_tests`, `ab_assignments` |

---

## 💳 Payment Flow

```
User → Checkout → POST /api/orders
  ├─ Inventory reserved (atomic, prevents overselling)
  ├─ Order created (status: pending, payment_status: pending)
  └─ SSLCommerz session initiated → redirect to payment page

User completes payment:
  ├─ POST /api/payment/success → server-side val_id validation
  │    → amount verified → inventory deducted → order confirmed
  └─ POST /api/payment/ipn   → backup verification (server-to-server)

Payment fails/cancelled:
  └─ Inventory released → order cancelled

COD orders:
  └─ Order confirmed immediately, payment_status = pending until delivery
```

---

## 🔐 Security

- **Supabase RLS** on all 34 tables — customers isolated to their own data
- **Server-side payment validation** — SSLCommerz `val_id` verified before order confirmation
- **IPN hash verification** — prevents fake payment notifications
- **COD fraud prevention** — rate limits COD orders per IP (3 per hour)
- **Admin role guard** — middleware + every API route checks role
- **CSP, HSTS, XSS headers** — set in middleware on every response
- **Inventory atomic reservation** — uses PostgreSQL `FOR UPDATE` lock
- **Service role key** — only used server-side, never in browser

---

## ⚡ Performance Targets (Bangladesh Mobile)

| Metric | Target | Strategy |
|--------|--------|----------|
| LCP | < 2.5s | ISR (60–300s), priority images, CDN |
| FID/INP | < 100ms | Code splitting, minimal JS bundles |
| CLS | 0 | Explicit image sizes, no layout shift |
| TTI | < 3.5s | Lazy loading, Suspense boundaries |
| Cart ops | < 300ms | Optimistic UI updates |
| Product page | < 1s | ISR + Vercel Edge Cache |

---

## 🛠 Admin Panel

Access at `/admin` (requires `admin` or `super_admin` role).

| Page | Features |
|------|----------|
| Dashboard | Revenue charts, order stats, top products |
| Products | CRUD table, bulk activate/deactivate/delete, modal form |
| Orders | Inline status updates, tracking numbers, expandable detail |
| Inventory | Inline stock editing, low-stock filter, reason logging |
| Coupons | Create/edit codes, usage tracking, expiry management |
| Customers | List with order count and total spend |
| Reviews | Approve/reject moderation queue with media |
| Returns | Approve returns, issue refunds with amount entry |
| Analytics | Revenue trends, conversion data (extends Dashboard) |
| Settings | Store config, payment gateway toggles |

---

## 🌐 Multi-Language

- **English** (default) and **Bengali** supported
- `lang` prop on all major components
- Route alias: `/bn/*` → same page, `lang="bn"` passed
- User preference stored in `profiles.preferred_lang`
- Bengali text included in products: `name_bn`, `description_bn`

---

## 📱 PWA Features

- Installable on Android and iOS
- Offline caching: fonts, product images, static pages, product API
- 4 app shortcuts: New Arrivals, My Orders, Flash Sales, Wishlist
- Service worker via `next-pwa` with workbox strategies
- Theme color: `#D44040` (ShopSeeMe crimson)

---

## 🧠 Smart Pricing Engine

Runs every 6 hours via Vercel cron. Adjusts `dynamic_price` based on:

| Rule Type | Trigger | Effect |
|-----------|---------|--------|
| `demand` | Sold > threshold in 7d + low stock | Price ↑ up to 15% |
| `stock` | Stock > 100 units | Price ↓ up to 20% (clearance) |
| `time` | Friday/Saturday | Auto 5% discount |
| `competitor` | Competitor price lower | Match + undercut |

Safeguards: never below 60% or above 150% of `base_price`.
Configure rules via `pricing_rules` table.

---

## 📧 Email Templates (Resend)

| Trigger | Subject | Template |
|---------|---------|---------|
| Order placed | `Order Confirmed — #SSM-...` | Order items, total, tracking link |
| Item restocked | `Back in Stock: [Product]` | Product name, shop now CTA |
| Return approved/refunded | `Return Update — Order #...` | Status message, refund amount |

---

## 🔄 Cron Jobs

| Job | Schedule | Purpose |
|-----|----------|---------|
| `/api/cron/smart-pricing` | Every 6 hours | Update dynamic prices |
| `/api/cron/restock-notify` | Every 30 min | Email back-in-stock alerts |
| `/api/cron/refresh-trending` | Hourly | Refresh trending searches view |
| `/api/cron/cleanup-carts` | Daily 2am | Remove 30-day-old guest carts |

All cron jobs are authenticated via `CRON_SECRET` header.

---

## 📦 npm Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Check code quality |
| `npm run lint:fix` | Auto-fix lint issues |
| `npm run type-check` | TypeScript type checking |
| `npm run format` | Format all files with Prettier |
| `npm run db:push` | Apply migrations via Supabase CLI |
| `npm run db:types` | Regenerate TypeScript DB types |
| `npm run analyze` | Bundle size analysis |

---

## 📄 License

Private — ShopSeeMe © 2025. All rights reserved.

---

<div align="center">

Built with ❤️ for Bangladesh

**[Website](https://shopsee.me)** · **[Support](mailto:support@shopsee.me)** · **[WhatsApp](https://wa.me/8801700000000)**

</div>
