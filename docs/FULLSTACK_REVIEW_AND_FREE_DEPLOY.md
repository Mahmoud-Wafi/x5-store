# Arabia Store — Senior Fullstack Review, Improvements & Free Deployment Guide

> **Scope:** Comprehensive audit of the current Arabia Store codebase (Next.js 14 App Router + Django 5.2 DRF + PostgreSQL + Redis/Celery + Cloudflare R2) covering **features, UI/UX design, security/bugs, performance/SEO**, and a **step-by-step $0/month deployment plan** for Frontend, Backend, Database, Redis, and Media.
>
> **No code was modified** — this document is a roadmap you can execute phase by phase.

---

## Table of Contents
1. [Executive Summary & Architecture Snapshot](#1-executive-summary--architecture-snapshot)
2. [Critical Bugs & Production Blockers (Fix Before Deploying)](#2-critical-bugs--production-blockers-fix-before-deploying)
3. [Feature Improvements (Storefront & Admin)](#3-feature-improvements-storefront--admin)
4. [Design & UI/UX Improvements](#4-design--uiux-improvements)
5. [Security, Performance & SEO Improvements](#5-security-performance--seo-improvements)
6. [Recommended Prioritized Roadmap](#6-recommended-prioritized-roadmap)
7. [Free Deployment Architecture ($0/month Stack)](#7-free-deployment-architecture-0month-stack)
8. [Step-by-Step Free Deployment Guide](#8-step-by-step-free-deployment-guide)
9. [Free-Tier Gotchas & Production Checklist](#9-free-tier-gotchas--production-checklist)

---

## 1. Executive Summary & Architecture Snapshot

**What is already strong in your codebase:**
- Clean separation of concerns: **server-authoritative pricing & inventory** (`price_cart` engine used for both checkout and admin live preview).
- Proper database design: `Variant` (`product × color × size`) with `CheckConstraint(reserved_qty <= stock_qty)`, immutable `StockMovement` log, `OrderEvent` audit trail, and idempotency key on order creation.
- Smart Next.js `rewrites()` proxy (`/api/*`, `/admin/api/*` → Django) keeping session/CSRF cookies **first-party** across domains.
- Modern RTL Arabic design system (`Alexandria` + `IBM Plex Sans Arabic`), Framer Motion polish, responsive layouts, SEO metadata, `sitemap.ts`, `robots.ts`, and JSON-LD structured data.
- Upgraded admin workflow with KPI Overview, visual `OrderPipeline`, safe atomic payment approval/rejection, and embedded proof review.

**What stands between this project and a truly production-grade modern store:**
1. A few **production blockers** (missing `gunicorn`/`whitenoise`, missing proxy SSL header, ephemeral filesystem media if R2 isn't set, unimplemented production OTP delivery).
2. Missing **customer-facing account features** (order history page, payment rejection feedback on order page, saved addresses, account profile editing, wishlist sync).
3. Admin **scalability & power-user gaps** (pagination on orders/customers, editing order tracking/notes, printable invoice/packing slip, CSV export, banner/promotion polish).
4. **Search & conversion enhancements** (analytics, abandoned cart recovery, product reviews, related-color quick switch on cards, live promo countdowns).

---

## 2. Critical Bugs & Production Blockers (Fix Before Deploying)

These were spotted directly in the codebase and will cause real failures in production:

| Priority | Area | File | Issue | Recommended Fix |
|---|---|---|---|---|
| **P0** | Deployment | `backend/requirements.txt` | Missing WSGI server (`gunicorn`) and static file server (`whitenoise`). | Add `gunicorn`, `whitenoise`, and optionally `sentry-sdk`. |
| **P0** | SSL / Redirects | `backend/config/settings/prod.py` | `SECURE_SSL_REDIRECT = True` without `SECURE_PROXY_SSL_HEADER` causes **infinite redirect loops** behind Render/Koyeb/Railway/Cloudflare. | Add `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")` and `USE_X_FORWARDED_HOST = True`. |
| **P0** | Auth / OTP | `backend/apps/accounts/services.py` | `OTP_CONSOLE_ONLY = False` in prod, but the WhatsApp sending code is only a `# TODO` comment — **no customer can receive OTP codes in production**. | Implement WhatsApp Cloud API authentication template sending (or SMS provider like VictoryLink/Twilio/Firebase Phone Auth) before launch. |
| **P0** | Media Storage | `backend/apps/core/storage.py` | Falls back to local `MEDIA_ROOT` when `R2_ENDPOINT_URL` is empty. On free cloud hosts, disk is **ephemeral** — product images and payment screenshots vanish on restart/redeploy. | Require Cloudflare R2 (10 GB free, no egress fees) in production. |
| **P1** | Payment Upload | `backend/apps/payments/views.py` | `ProofUpload` accepts screenshots even if an order is already `paid`, `cancelled`, or `delivered`. Also doesn't validate file type via MIME/Pillow cleanly for oversized pixels. | Allow upload only when `order.status == "pending"` and reject others with HTTP `400`. |
| **P1** | File Handling | `backend/apps/dashboard_api/admin_views.py` | `ProofImage` calls `open(...)` without error handling (`FileNotFoundError` → 500) and hardcodes `content_type="image/jpeg"`. | Handle missing files cleanly (`404`), detect MIME type, and prefer R2 presigned URLs in prod. |
| **P1** | Cache Bug | `backend/apps/dashboard_api/admin_views.py` | Calls `cache.delete("filters:facets")`, but `Filters` stores keys per collection (`filters:facets:{coll}`). Updating products/CSV imports leaves **stale facets** for up to 5 minutes. | Use a cache version counter or delete all `filters:facets:*` keys (including `filters:facets:`). |
| **P1** | Banner Upload | `backend/apps/dashboard_api/admin_views.py` | `BannerVS.upload` doesn't catch invalid images like `ProductVS.upload_images` does (returns 500 instead of 400). | Wrap `save_product_image(f)` in `try/except` and validate size & image format. |
| **P1** | Shipping | `backend/apps/shipping/bosta.py` | Comment notes Bosta payload is untested against official API docs. | Verify fields against `docs.bosta.co` and log failures in `OrderEvent` instead of failing silently. |
| **P2** | Celery Free Tier | `backend/config/settings/base.py` | `close_expired_orders` and `send_order_whatsapp` rely on Celery worker + Beat running 24/7. | On a single free web instance, either run an external cron hitting a secret-protected endpoint (e.g., cron-job.org) for expiring orders, or run `CELERY_TASK_ALWAYS_EAGER = True` for notifications with retry fallback. |
| **P2** | Pagination | `backend/apps/dashboard_api/views.py` & `admin_views.py` | `OrderList` (`[:150]`), `CustomerList` (`[:200]`), `PaymentQueueFull` (`[:100]`) hard-slice instead of paginating. | Add DRF pagination (`page`, `page_size`, `count`, `next`, `previous`). |
| **P2** | Package Version | `frontend/package.json` | `framer-motion` is pinned to `^15.0.3` alongside React 18 — verify clean `npm run build` on Vercel (strict peer deps) and lock versions. | Confirm `npm ci && npm run build` passes cleanly in a fresh environment. |

---

## 3. Feature Improvements (Storefront & Admin)

### A. Storefront — Customer Experience & Conversion
1. **Customer Account & Order History (`/account` + `GET /api/orders`)**
   - Currently there is no `GET /api/orders` list endpoint — customers can only view an order if they remember its `#number`.
   - Build a proper account hub showing:
     - Profile info (editable name + verified phone number).
     - Complete **Order History** with status badges, total, and direct link to `/orders/[number]`.
     - Saved **Addresses** (one-click select during checkout!).
     - Quick link to **Wishlist**.
2. **In-App Payment Proof Status on `/orders/[number]`**
   - `OrderDetail` currently does not return `proofs`. When an admin **rejects** a transfer screenshot (e.g., blurry image or wrong amount), the customer doesn't see *why* on the order page.
   - Show the latest proof status (`بانتظار المراجعة` / `تم التأكيد` / `مرفوض + السبب`) and highlight the re-upload box immediately when rejected.
   - Add a **Copy button** next to the InstaPay handle & Vodafone Cash number on checkout and order pages.
3. **Promo Discovery & Urgency**
   - Show a clean **countdown timer** (`ينتهي خلال يومين و4 ساعات`) on the home `PromoBanner` and product pages when a promotion ends within 72 hours.
   - Show the **exact discounted preview price** directly on product cards and product detail pages when covered by a percentage or fixed-amount `Promotion` (clearly labeled as "Automatic discount in cart" or computed by the backend so frontend still never calculates money).
   - Add a dedicated `/offers` page listing all active promotions, bundles (`7 بسعر 2`), and covered products.
4. **Wishlist Enhancements**
   - Optional server sync for logged-in customers (so wishlist follows them from phone to laptop).
   - One-click **"Move to Cart"** size selector directly on wishlist cards.
   - "Low stock" or "Price dropped" badges inside `/wishlist`.
5. **Product Discovery & Trust**
   - **Color swatch switching on ProductCard**: Clicking a color dot swaps the card thumbnail image immediately without leaving the grid.
   - **Back-in-stock alert**: Let customers enter their WhatsApp/phone on out-of-stock sizes.
   - **Verified reviews & ratings**: Only customers with a `delivered` order for that product can leave a review (kills fake spam reviews).
   - **Smart "Complete the Look" / cross-sell** in the cart drawer (e.g., recommend matching pants/socks to hit a `min_subtotal` promo or free shipping threshold!).
   - **Free Shipping Progress Bar** in cart (if configured in `StoreSettings`).
6. **Cart Drawer (Slide-Over)**
   - Clicking the cart icon or adding an item opens a sleek slide-over drawer showing items, live server subtotal/discount, and instant Checkout CTA without losing scroll position on the catalog page.
7. **Support & Order Lookup**
   - Public `/track` page allowing lookup via `order number + phone` (with rate limiting) for faster customer self-service.
   - Floating WhatsApp help button on mobile/desktop with context-aware prefilled message (current product name or order number).
8. **Guest-to-Verified Checkout Polish**
   - Allow filling the shipping address form *before* OTP login, saving the draft in `sessionStorage`, so after verifying OTP the user lands right back with everything filled in.

### B. Admin Dashboard — Operations & Growth
1. **True Server Pagination & Bulk Actions**
   - Paginate Orders, Customers, Products, and Inventory.
   - Bulk select orders to mark `جاهز للشحن`, print packing slips, or export CSV for the courier.
2. **Printable Invoice / Packing Slip (RTL A4 & Thermal 80mm)**
   - One-click `طباعة الفاتورة` button inside each order showing Arabia Store logo, order `#`, QR code to track URL, items, sizes/colors, COD amount due on delivery, and address.
3. **Inline Order Editing & Internal Notes**
   - Ability to edit customer address/phone/tracking number while `pending`/`paid`/`ready` (logged in `OrderEvent`).
   - Add an **internal admin note** form (visible only to staff, separate from customer note).
   - Ability to add a manual **phone/WhatsApp order** directly from `/admin/orders/new`.
4. **Richer Analytics & Reports (`/admin/reports`)**
   - Replace plain CSS bar divs with a real interactive chart library (`recharts`): revenue vs profit (using `Variant.cost_price`!), orders over time, conversion funnel, payment method split (COD vs InstaPay vs Vodafone Cash), and top governorates.
   - Date range picker (`7d / 30d / 90d / Custom`) and CSV export.
   - **Gross Margin report**: Revenue − Cost of Goods Sold − Discounts − Shipping.
5. **Inventory & Catalog Efficiency**
   - Low-stock quick restock modal (`+10`, `+25`, custom) right inside `/admin/inventory` and Overview.
   - Bulk edit prices/stock across variants of a product.
   - Drag-and-drop **image reordering** and assigning images to specific **colors/variants** directly in `ProductForm`.
   - Duplicate product action (huge time saver for similar styles).
6. **Promotions & Banners UX**
   - Auto-sync / option to hide manual sale banners that duplicate an active promotion banner.
   - Clear "Scheduled / Live / Expired / Paused" filter tabs and status pills in `/admin/promotions` and `/admin/banners`.
   - Show exact **redemption count & total discount cost** next to each promotion.
7. **Admin Roles & Audit Log**
   - Support separate staff roles (e.g., **Owner** = full access + settings/prices/reports, **Orders Operator** = orders/payments review only, **Warehouse** = ready/shipped + inventory).
   - Dedicated audit log showing who confirmed payments, adjusted stock, changed prices, or modified settings.
8. **Notification Reliability**
   - Show WhatsApp notification delivery log (`sent` / `failed` + retry button) inside each order detail panel.
   - Browser/sound toast notification or unread badge when a new order or payment proof arrives while the dashboard tab is open.

---

## 4. Design & UI/UX Improvements

### Storefront Visual Polish
1. **Editorial Typography & Hierarchy**
   - Keep `Alexandria` strictly for display headlines, hero, KPI numbers, and section headers; keep `IBM Plex Sans Arabic` for body/UI.
   - Introduce subtle size/weight contrast between product title, discounted price, and crossed-out price across all cards.
2. **Product Card Refinement**
   - Keep image ratios strictly consistent (`aspect-[3/4]`) with soft rounded corners and subtle inset rings.
   - Add a slim hover **quick size selector bar** on desktop cards (`S M L XL`) so buyers can add straight from the grid in 1 click instead of opening a sheet.
   - Display a tasteful **"Sold out" / "Low stock"** micro-label when inventory is 0 or ≤ 3.
3. **Hero & Home Page Storytelling**
   - Add an **editorial Lookbook / Outfit Grid** ("تسوّق الإطلالة") or split lifestyle banner breaking up product rails.
   - Add a compact **Brands/Guarantees** or **Customer Reviews / Instagram Feed** strip near the bottom to build social proof.
   - Add subtle **blur-up image placeholders** (or neutral dominant tint) while high-res images load on slow 3G/4G connections in Egypt.
4. **Product Detail Page (PDP)**
   - Sticky right/left column summary on desktop while scrolling tall gallery images.
   - Visual **color-to-gallery filtering**: clicking a color swatch filters/scrolls to that color's images.
   - Interactive **Size Fit Indicator** ("المقاس مظبوط على الطول والوزن") + clean size chart table inside `SizeGuideContent`.
   - Mobile swipe dots + pinch-to-zoom lightbox polish.
5. **Micro-interactions & Accessibility**
   - Keep all animations `<= 300ms`, respect `prefers-reduced-motion` (already supported).
   - Check contrast ratios on all `yellow-400` / `navy-900` / `neutral-500` text pairings (ensure WCAG AA ≥ 4.5:1 for body text).
   - Add keyboard shortcut `/` or `Ctrl+K` to open the search modal immediately on desktop.
   - Ensure consistent empty states, error states (with "Retry" button), and skeleton loaders matching final card shapes (zero CLS).
6. **PWA (Progressive Web App)**
   - Add `manifest.json`, icons, and theme color (`#232438`) so mobile shoppers can "Add Arabia Store to Home Screen" with an app-like experience.

### Admin Dashboard Visual Polish
1. **Unified Modern Design Language**
   - Bring `ProductForm`, `PromotionForm`, `BannerForm`, `Inventory`, `Customers`, `Reports`, and `Settings` up to the same visual quality as the newly redesigned Overview / Orders / Payments pages (cards, section headers, pill filters, empty states, skeletons).
2. **Data Density & Clarity**
   - Add sticky table headers on long lists.
   - Color-coded left/right accent dots for quick scanning.
   - Smooth loading indicators on inline mutations (approve/reject/save) so double-clicks are impossible.
3. **Command Palette (`Ctrl+K`)**
   - Quick jump to any order `#`, product name, customer phone, or admin section in under a second.

---

## 5. Security, Performance & SEO Improvements

### Security Hardening
- **Rate limiting (DRF throttling)** on:
  - `/api/auth/otp/request` (by IP + phone) to prevent SMS/WhatsApp cost abuse.
  - `/api/auth/otp/verify` (prevent brute-forcing 6-digit OTPs; invalidate after 5 failed attempts).
  - `/api/orders` and `/api/orders/<n>/proof`.
  - `/admin/api/auth/login` (prevent password brute-force).
- **Strict environment validation** on startup (`prod.py` should crash if `SECRET_KEY` is still default or `DEBUG=True`).
- **CSP & Security Headers** in Next.js (`next.config.mjs`) and Django (`SECURE_HSTS_SECONDS`, `SECURE_CONTENT_TYPE_NOSNIFF`, `X_FRAME_OPTIONS = "DENY"`, `REFERRER_POLICY`).
- **Image upload safety**: enforce `Image.MAX_IMAGE_PIXELS` (zip/decompression bomb protection), validate actual magic bytes / allowed formats (`JPEG`, `PNG`, `WEBP`).
- **Session cookie hardening**: set `SESSION_COOKIE_HTTPONLY = True`, `SESSION_COOKIE_SAMESITE = "Lax"`, reasonable `SESSION_COOKIE_AGE`.
- **Database backups**: automated daily `pg_dump` or Neon point-in-time recovery.
- **Error monitoring**: Sentry free tier (both Django + Next.js) to catch production 500s immediately.

### Performance
- **Next.js ISR / Caching**:
  - Tag-based revalidation (`revalidateTag`) + a lightweight webhook from Django when products/promotions/banners change — updates appear **instantly** instead of waiting 60 seconds!
  - Use `next/image` (with R2 CDN URLs) or keep optimized responsive `srcset` (`400`, `800`, `1600` WebP already generated by Django — great!).
- **Database Indexing**:
  - Add indexes on `PaymentProof(order_id, status)`, `Order(created_at)`, `Promotion(is_active, start_at, end_at)` (already exists — verify with `EXPLAIN`), and GIN index on normalized product fields if catalog grows > 5,000 SKUs.
- **N+1 Query Check**:
  - Audit `BannerList` (`promotion_target` queries `Collection`/`Product` inside a loop) and `promo_badges` to ensure constant query counts even with many active promotions.
- **Bundle Size**:
  - Verify `framer-motion` uses `<LazyMotion features={domAnimation}>` if JS payload matters on mobile.

### SEO & Analytics
- Add **Open Graph + Twitter Card** metadata on collections, offers, and products (already mostly present — extend to `/wishlist`, `/offers`, and static pages).
- Integrate **Google Analytics 4 / Meta Pixel / TikTok Pixel** (essential for Egyptian fashion e-commerce ads!) with clean events: `view_item`, `add_to_cart`, `begin_checkout`, `purchase`.
- Add `BreadcrumbList` and `FAQPage` JSON-LD on `/shipping`, `/returns`, and `/size-guide`.
- Submit `https://yourdomain.com/sitemap.xml` to Google Search Console.

---

## 6. Recommended Prioritized Roadmap

| Phase | Goal | Key Items |
|---|---|---|
| **Phase 1 — Ship-Ready** | Fix blockers & deploy free | `gunicorn` + `whitenoise`, `SECURE_PROXY_SSL_HEADER`, Cloudflare R2, production OTP delivery, `ProofUpload` status check, facets cache invalidation fix, `ProofImage` error handling, DRF throttles. |
| **Phase 2 — Core Gaps** | Complete customer & admin journeys | `GET /api/orders` + `/account` page, proof status/reject reason on `/orders/[number]`, copy buttons for InstaPay/VF Cash, pagination on admin lists, printable invoice/packing slip, unified styling for remaining admin forms. |
| **Phase 3 — Growth** | Boost sales & retention | Slide-over cart drawer, countdown timers on promos, color swatch switching on cards, Meta/TikTok Pixel + GA4, verified product reviews, `/offers` page, gross-margin reports (`recharts`). |
| **Phase 4 — Scale** | Automation & polish | Verified Bosta webhook/status sync, abandoned cart WhatsApp reminders, admin roles & audit log, PWA manifest, `Ctrl+K` command palettes, wishlist sync. |

---

## 7. Free Deployment Architecture ($0/month Stack)

This is the most reliable **100% free (no credit card required on most tiers)** architecture that fits your exact stack (**Next.js 14 + Django 5.2 + PostgreSQL + Redis + Media Storage**):

```text
                       ┌─────────────────────────────┐
   Customer / Admin ──▶│   Vercel (Free Hobby Plan)  │
   (Browser / Mobile)  │   Next.js 14 Frontend       │
                       │   - Global CDN & SSL        │
                       │   - /api/* & /admin/api/*   │
                       │     rewrites -> Backend     │
                       └──────────────┬──────────────┘
                                      │ HTTPS (first-party cookies preserved)
                                      ▼
                       ┌─────────────────────────────┐
                       │   Render Free Web Service   │  (Alternative: Koyeb Free
                       │   Django 5.2 + Gunicorn     │   or Railway trial)
                       │   + WhiteNoise (admin CSS)  │
                       └──┬───────────┬───────────┬──┘
                          │           │           │
            ┌─────────────┘           │           └─────────────┐
            ▼                         ▼                         ▼
┌─────────────────────┐   ┌─────────────────────┐   ┌─────────────────────────┐
│ Neon Postgres (Free)│   │ Upstash Redis (Free)│   │ Cloudflare R2 (Free)    │
│ - Serverless PG 16+ │   │ - Cache + OTP/Celery│   │ - 10 GB storage         │
│ - Supports pg_trgm  │   │ - 10k cmds/day      │   │ - ZERO egress fees      │
│ - 0.5 GB storage    │   │ - TLS rediss://     │   │ - Public products +     │
│ (Alt: Supabase Free)│   │                     │   │   private payment proofs│
└─────────────────────┘   └─────────────────────┘   └─────────────────────────┘
```

### Why this exact combination works so well for Arabia Store:
| Layer | Provider | Free Tier Highlights | Alternative Free Option |
|---|---|---|---|
| **Frontend** | **Vercel** (Hobby) | Best-in-class Next.js 14 support, automatic HTTPS, instant deploys from GitHub, built-in `rewrites()`. | Netlify Free / Cloudflare Pages |
| **Backend** | **Render** (Free Web Service) | 750 free hrs/mo, auto-deploy from GitHub, free SSL. *(Sleeps after 15 min idle — see tip below.)* | **Koyeb** (Free Nano instance, stays warmer), **PythonAnywhere** (no sleeping, but stricter setup), **Oracle Cloud Always Free** (24 GB RAM ARM VM, zero sleep — requires card verification) |
| **Database** | **Neon** (Free) | Serverless PostgreSQL with `pg_trgm` extension supported, instant branching, auto-backups, **never deletes active projects**. | **Supabase** (500 MB free PG; pauses after 7 days idle unless active) |
| **Redis / Cache** | **Upstash** (Free) | Serverless Redis with TLS (`rediss://`), generous free tier, works seamlessly with Django `RedisCache`. | Skip Redis initially and use Django `DatabaseCache` or `LocMemCache` on single instance |
| **Media / Images** | **Cloudflare R2** (Free) | **10 GB free storage, ZERO bandwidth/egress charges**, S3-compatible — **your `storage.py` already supports it!** | Cloudinary Free (25 credits/mo) |
| **Cron Jobs** | **cron-job.org** (Free) | Pings your backend every 10 min to prevent Render free-tier sleep AND triggers order-expiry cleanup without needing Celery Beat! | GitHub Actions scheduled workflow |
| **Error Tracking** | **Sentry** (Free Developer) | 5,000 errors/mo across Django + Next.js. | Render logs |

> **Important Note on Vercel Hobby License:** Vercel's free Hobby plan is officially for personal / non-commercial projects. For a live commercial store generating revenue, consider **Cloudflare Pages** or upgrading to Vercel Pro once you have steady orders. (Similarly, check current free-tier limits on each provider before launching.)

---

## 8. Step-by-Step Free Deployment Guide

### Step 1 — Prepare the Repository (Small Config Checklist)
Before pushing to GitHub, make sure these exist in `backend/`:
1. Add to `backend/requirements.txt`:
   - `gunicorn>=22.0`
   - `whitenoise>=6.7`
2. Add a `backend/build.sh` script (used by Render):
   - Install requirements: `pip install -r requirements.txt`
   - Collect static files: `python manage.py collectstatic --noinput`
   - Run migrations: `python manage.py migrate --noinput`
3. Update `backend/config/settings/prod.py` to include:
   - `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")`
   - `USE_X_FORWARDED_HOST = True`
   - WhiteNoise middleware (right after `SecurityMiddleware`) and `CompressedManifestStaticFilesStorage`
   - `SESSION_COOKIE_SECURE = True`, `CSRF_COOKIE_SECURE = True`, `SESSION_COOKIE_SAMESITE = "Lax"`
   - Optional: `CELERY_TASK_ALWAYS_EAGER = True` if you aren't paying for a separate Celery worker process.
4. Make sure `.env`, `backend/media/`, `backend/celerybeat-schedule`, and `backend/.venv/` are in `.gitignore`.
5. Push the repo to **GitHub** (keep it private if desired — Vercel, Render, Neon, and Upstash all work with private repos).

---

### Step 2 — Set Up Free PostgreSQL on **Neon**
1. Create a free account at [neon.tech](https://neon.tech).
2. Create a new project (choose **Frankfurt / `eu-central-1`** or **London** — lowest latency to Egypt!).
3. Open the **SQL Editor** and enable the trigram extension required by your search:
   ```sql
   CREATE EXTENSION IF NOT EXISTS pg_trgm;
   ```
4. Copy the **Connection String** (use the *Direct* or *Pooled* URL):
   ```text
   postgres://USER:PASSWORD@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require
   ```
5. Save this as `DATABASE_URL`.

---

### Step 3 — Set Up Free Redis on **Upstash**
1. Create a free account at [upstash.com](https://upstash.com).
2. Create a Redis database in **Frankfurt (`eu-central-1`)**.
3. Copy the TLS Redis URL (`rediss://default:PASSWORD@xxx.upstash.io:6379`).
4. Save this as `REDIS_URL`.

> *Alternative (even simpler):* If you hit Upstash's command limit or want fewer moving parts at launch, switch `CACHES` in `prod.py` to `LocMemCache` (for single-worker Gunicorn) and run tasks eagerly.

---

### Step 4 — Set Up Free Media Storage on **Cloudflare R2**
Your `backend/apps/core/storage.py` is **already written for Cloudflare R2**!
1. Create a free account at [dash.cloudflare.com](https://dash.cloudflare.com).
2. Go to **R2 Object Storage → Create bucket** → name it `x5-store` (or split into two buckets: public products vs private proofs; currently both use `R2_BUCKET` with `products/` and `proofs/` prefixes).
3. **Important Security Setting:**
   - Enable a **Public Access URL** (`r2.dev` subdomain or custom subdomain like `media.yourdomain.com`) **OR** serve only `products/*` publicly via a Cloudflare Worker/Transform Rule so `proofs/*` (customer payment screenshots!) are **never publicly browsable**.
   - Even simpler free isolation: create a bucket policy/public domain only if you separate `proofs/` into a private bucket, since `ProofImage` already generates presigned URLs!
4. Go to **Manage R2 API Tokens → Create API Token** with **Object Read & Write** scoped to `x5-store`.
5. Save:
   - `R2_ENDPOINT_URL` (`https://<ACCOUNT_ID>.r2.cloudflarestorage.com`)
   - `R2_ACCESS_KEY_ID`
   - `R2_SECRET_ACCESS_KEY`
   - `R2_BUCKET` (`x5-store`)
   - `R2_PUBLIC_BASE_URL` (`https://pub-xxx.r2.dev` or your custom media domain)

---

### Step 5 — Deploy Django Backend on **Render** (Free)
1. Create a free account at [render.com](https://render.com).
2. Click **New → Web Service** → connect your GitHub repo.
3. Configure:
   - **Root Directory:** `backend`
   - **Region:** Frankfurt (EU Central) — matches Neon & Upstash!
   - **Runtime:** Python 3
   - **Instance Type:** Free
   - **Build Command:** `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate --noinput`
   - **Start Command:** `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --timeout 60`
4. Add **Environment Variables**:
   ```text
   DJANGO_SETTINGS_MODULE=config.settings.prod
   SECRET_KEY=<generate-a-long-random-50-char-string>
   DEBUG=False
   ALLOWED_HOSTS=<your-app>.onrender.com
   DATABASE_URL=<neon-postgres-url>
   REDIS_URL=<upstash-rediss-url>
   R2_ENDPOINT_URL=<r2-endpoint>
   R2_ACCESS_KEY_ID=<r2-access-key>
   R2_SECRET_ACCESS_KEY=<r2-secret-key>
   R2_BUCKET=x5-store
   R2_PUBLIC_BASE_URL=<r2-public-url>
   CORS_ALLOWED_ORIGINS=https://<your-frontend>.vercel.app
   CSRF_TRUSTED_ORIGINS=https://<your-frontend>.vercel.app,https://<your-app>.onrender.com
   PUBLIC_BASE_URL=https://<your-app>.onrender.com
   CELERY_TASK_ALWAYS_EAGER=True
   WHATSAPP_TOKEN=<optional>
   WHATSAPP_PHONE_NUMBER_ID=<optional>
   BOSTA_API_KEY=<optional>
   ```
5. Deploy! Once live, verify:
   - `https://<your-app>.onrender.com/api/collections` returns JSON `200 OK`.
   - Open Render **Shell** (or run locally with `DATABASE_URL` pointing to Neon) to create your admin user:
     ```bash
     python manage.py createsuperuser
     ```
   - Seed initial demo data if desired (`python manage.py seed_demo`).

---

### Step 6 — Deploy Next.js Frontend on **Vercel** (Free)
1. Create a free account at [vercel.com](https://vercel.com).
2. Click **Add New → Project** → import the same GitHub repo.
3. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Next.js (auto-detected)
   - **Build Command:** `npm run build`
4. Add **Environment Variables**:
   ```text
   API_ORIGIN=https://<your-app>.onrender.com
   NEXT_PUBLIC_SITE_URL=https://<your-frontend>.vercel.app
   NEXT_PUBLIC_WHATSAPP=201XXXXXXXXX
   ```
5. Deploy!
6. Go back to **Render Environment Variables** and double-check that `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` contain your **exact** Vercel production URL (and custom domain later, if you add one).
7. Update `frontend/src/app/sitemap.ts` / `NEXT_PUBLIC_SITE_URL` if you attach a custom domain later.

---

### Step 7 — Keep Free Backend Awake & Run Scheduled Tasks (Optional, Free)
Free Render services spin down after **15 minutes of inactivity** (causing a 30–50s cold start on the next visit).
1. Create a free account at [cron-job.org](https://cron-job.org).
2. Create a job every **10 minutes** calling:
   - `GET https://<your-app>.onrender.com/api/collections` (keeps the web dyno warm!).
3. Once you add a secret-protected endpoint for `close_expired_orders` (e.g., `POST /internal/cron/cleanup` checking an `X-Cron-Secret` header), schedule a second job every 15 minutes to auto-cancel expired unpaid orders and release reserved stock.

*(Note: Free Render gives **750 hours/month**, which is ~31.25 days — enough to keep 1 service warm 24/7 for free.)*

---

### Step 8 — Custom Domain (When Ready)
- Buy only the domain (~$8–$12/yr, e.g., `x5store.com` on Cloudflare Registrar at cost).
- Connect `x5store.com` to **Vercel** (DNS via Cloudflare) for free SSL.
- Update `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, and `NEXT_PUBLIC_SITE_URL`.

---

## 9. Free-Tier Gotchas & Production Checklist

### Known Free-Tier Limitations
- **Render Cold Starts:** First request after idle takes ~30–50s (mitigated by cron ping). Also note `512 MB RAM` — keep Gunicorn at `--workers 2` (or `--workers 1 --threads 4` if Pillow image uploads spike memory!).
- **Neon Storage (`0.5 GB`):** Plenty for thousands of products, customers, and orders (images live in R2, NOT in Postgres!).
- **Upstash Commands (`10,000/day`):** Avoid polling caches every second; `revalidate: 60` and 5-minute facet caches fit comfortably.
- **Background Workers:** Free hosts don't include a separate free Celery worker + Beat process alongside the web process. For day 1, run tasks eagerly (or trigger cleanup via cron). When traffic grows, add a ~$5–$7/mo worker or move to an Oracle Cloud / Hetzner VPS running Docker Compose.
- **R2 Privacy:** Never expose the `proofs/` prefix publicly. Separate public `products` and private `proofs` into two buckets, or use Cloudflare rules to block public GETs on `/proofs/*`.

### Pre-Launch Smoke Test Checklist
- [ ] `DEBUG=False` and unique random `SECRET_KEY` set on Render.
- [ ] Admin login (`/admin`) works and stays logged in after refresh (verifies cookies + CSRF through Next.js rewrite).
- [ ] Product creation + multi-image WebP upload works and images persist after a backend redeploy (proves R2 works).
- [ ] Promotion creation works (Arabic names with `%`, symbols, long titles) and appears on header strip, home banner, hero carousel, and `/search?on_sale=1`.
- [ ] Search works for Arabic, English, synonyms (`شتا`, `winter`, `kids`, `اطفال`, `جاكت`), collections, and products.
- [ ] Customer OTP login works on a real phone (**no console-only OTP in prod**).
- [ ] End-to-end checkout: stock reserves → payment proof upload → admin sees proof in `/admin/payments` & `/admin/orders` → approve moves order to `paid` → ship → deliver commits stock & increments counts.
- [ ] Cancelling a pending order releases reserved stock back to available.
- [ ] `proofs/*` URL is **NOT** accessible when logged out (returns 403/404).
- [ ] Tested on 360px mobile, 768px tablet, and 1440px desktop.
- [ ] `sitemap.xml` and `robots.txt` load cleanly on the production domain.

---

### Quick Upgrade Trigger: When to Leave the Free Tier
Move to a paid tier (~$5–$10/mo VPS like Hetzner/DigitalOcean or Render Starter) when **any** of these happen:
1. You process **50+ orders/day** and want guaranteed zero cold starts + dedicated Celery worker/Beat.
2. You need **real WhatsApp OTP + Bosta webhooks** running continuously with automatic retries.
3. Database approaches **400 MB** or you want hourly automated backups/monitoring SLAs.
4. You want commercial-grade Vercel Pro SLA (or move Next.js onto the same VPS / Cloudflare).

