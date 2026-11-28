# Virar Organics

## Overview

Virar Organics is a full-stack e-commerce storefront and mini-CRM built for a fictional organic food business. It provides a customer-facing online store, persistent shopping cart, authenticated checkout with Cash on Delivery (COD) and Razorpay TEST mode payments, order tracking, bulk order enquiry intake, and a role-protected Admin & Sales CRM portal.

The implementation prioritizes server-side security, transactional correctness, race-condition-safe inventory reservation, and idempotent payment webhook handling.

---

## Tech Stack

- **Framework**: Next.js 16 (`App Router`, TypeScript, React 19, Cache Components / Partial Prerendering)
- **Styling**: Tailwind CSS v4
- **Database**: PostgreSQL
- **ORM**: Prisma 7 (`@prisma/client` + `@prisma/adapter-pg` + `pg`)
- **Authentication**: Auth.js / NextAuth v5 (`Credentials` provider, JWT session strategy)
- **Password Hashing**: `bcryptjs`
- **Validation**: Zod v4
- **Payments**: `razorpay` Node SDK (TEST mode) + `node:crypto` HMAC-SHA256 verification

---

## Features

### Customer
- Browse active organic products on `/` with partial case-insensitive search and category filtering
- View product detail pages (`/products/[slug]`) with live stock availability and clear `Out of stock` badges
- Register (`/register`), sign in (`/login`), and sign out (new registrations always receive the `CUSTOMER` role)
- Persistent `localStorage` cart (`/cart`) storing only `{ productId, quantity }` references, validated live against PostgreSQL prices and stock
- Authenticated checkout (`/checkout`) with saved or new shipping addresses, COD, and Razorpay TEST mode
- Order history (`/orders`) and order details (`/orders/[id]`) strictly scoped by ownership
- Bulk order enquiry form (`/bulk-enquiry`) that automatically creates a `Lead` with status `NEW`

### Admin (`ADMIN`)
- Operational dashboard (`/admin`) displaying **Orders Today**, **Revenue This Month**, **New Leads**, and **Today's Follow-ups**
- Product management (`/admin/products`): create, edit, search, filter, update stock, activate/deactivate, and safely remove/deactivate SKUs
- Order management (`/admin/orders`): inspect all customer orders, advance status (`PENDING → PAID → SHIPPED → DELIVERED`), cancel orders with atomic single-execution stock restoration, and release expired unpaid Razorpay orders (`>30m`)
- Full CRM lead management (`/admin/leads`, `/admin/leads/[id]`)

### Sales Executive (`SALES_EXECUTIVE`)
- Lead management (`/admin/leads`, `/admin/leads/[id]`): search by name/email/phone, filter by status, view Today's Follow-ups, update lead status (`NEW`, `CONTACTED`, `CONVERTED`, `LOST`), set follow-up dates, and add staff notes
- Blocked on the server (`403 Forbidden`) from Admin Dashboard, Product Management, Order Management, and customer order/payment APIs

---

## Architecture

### Request & Data Flow

```text
Browser
  → Next.js App Router (Server Components + Client Components + src/proxy.ts)
  → API Route Handlers (Zod validation + src/lib/rbac.ts guards)
  → Domain Services (src/lib/services/*)
  → Prisma 7 (@prisma/adapter-pg)
  → PostgreSQL
```

### Razorpay Payment & Webhook Flow

```text
Customer
  → POST /api/orders (server validates cart, reserves stock atomically, creates PENDING Order & Payment, creates Razorpay order)
  → Razorpay Checkout modal (TEST mode)
  → Optional client callback: POST /api/payments/razorpay/verify (verifies signature, marks Payment AUTHORIZED only)
  → Authoritative confirmation: POST /api/webhooks/razorpay
       ├─ Reads RAW body -> verifies x-razorpay-signature (HMAC-SHA256)
       ├─ Inserts unique WebhookEvent.eventId
       └─ payment.captured -> Payment CAPTURED + Order PAID
```

---

## Folder Structure

```text
prisma/
├── migrations/                  # PostgreSQL migrations + CHECK constraints
├── schema.prisma                # Relational database schema
└── seed.ts                      # Idempotent development seed script
src/
├── app/
│   ├── admin/                   # Protected Admin & Sales CRM pages
│   ├── api/                     # REST endpoints (auth, products, cart, orders, leads, dashboard, webhooks)
│   ├── bulk-enquiry/            # Public bulk enquiry intake page
│   ├── cart/                    # Shopping cart page
│   ├── checkout/                # Authenticated checkout page
│   ├── login/ & register/       # Authentication pages
│   ├── orders/ & orders/[id]/   # Customer order history & detail pages
│   ├── products/[slug]/         # Product detail & 404 pages
│   └── page.tsx                 # Public storefront catalog
├── components/
│   ├── admin/                   # Admin & CRM client components
│   ├── auth/                    # Login, Register, Logout components
│   ├── layout/                  # Role-aware Navbar & Footer
│   └── store/                   # CartProvider, ProductCard, CheckoutForm, BulkEnquiryForm
├── lib/
│   ├── services/                # Transactional business logic (orders, products, leads, dashboard, webhook)
│   ├── auth.ts & auth.config.ts # Auth.js v5 configuration
│   ├── rbac.ts                  # requireAuth, requireRole, requireAdmin, requireStaff, requireOwnership
│   ├── prisma.ts                # Singleton Prisma 7 + pg Pool client
│   ├── razorpay.ts              # Razorpay SDK wrapper & HMAC-SHA256 signature verification
│   ├── cart-storage.ts          # localStorage cart sanitization & stock-bounded helpers
│   ├── currency.ts              # Integer paise -> INR formatting
│   ├── dates.ts                 # Today / current-month range helpers
│   └── http.ts                  # JSON request body parser helper
├── types/next-auth.d.ts         # Session & JWT role/id type augmentation
├── validators/                  # Zod schemas for all inputs
└── proxy.ts                     # Next.js 16 route navigation guard
```

---

## Database Design

Defined in [prisma/schema.prisma](file:///Users/pritichavan/Documents/benzene%20/prisma/schema.prisma):

- **Enums**: `Role` (`CUSTOMER`, `ADMIN`, `SALES_EXECUTIVE`), `OrderStatus` (`PENDING`, `PAID`, `SHIPPED`, `DELIVERED`, `CANCELLED`), `PaymentMethod` (`COD`, `RAZORPAY`), `PaymentStatus` (`PENDING`, `AUTHORIZED`, `CAPTURED`, `FAILED`, `REFUNDED`), `LeadStatus` (`NEW`, `CONTACTED`, `CONVERTED`, `LOST`).
- **Models**:
  - `User` — stores `email` (`@unique`), `passwordHash`, `role`, and relations to `Address`, `Order`, `Lead`, and `LeadNote`.
  - `Address` — customer shipping addresses owned by `userId`.
  - `Category` — product categories (`name` and `slug` unique).
  - `Product` — catalog SKUs with `priceInPaise`, `stock`, `isActive`, and `categoryId`.
  - `Order` — stores `orderNumber` (`@unique`), `userId`, `status`, `paymentMethod`, `totalAmountInPaise`, cancellation metadata, and a **shipping address snapshot** (`shippingName`, `shippingPhone`, `shippingLine1`, `shippingLine2`, `shippingCity`, `shippingState`, `shippingPostalCode`).
  - `OrderItem` — stores `productNameSnapshot`, `unitPriceInPaise`, `quantity`, and `lineTotalInPaise` at purchase time.
  - `Payment` — 1:1 with `Order` (`orderId` `@unique`), unique `razorpayOrderId` and `razorpayPaymentId`, `status`, `amountInPaise`, `paidAt`.
  - `WebhookEvent` — stores processed webhook deliveries with `eventId` (`@unique`) for idempotency.
  - `Lead` — bulk enquiry leads (`status` defaults to `NEW`, `followUpDate`, optional `productId` and `userId`).
  - `LeadNote` — timestamped CRM notes linked to `leadId` and `authorId`.

### Key Design Decisions
- **Integer Paise**: All monetary values (`priceInPaise`, `unitPriceInPaise`, `lineTotalInPaise`, `totalAmountInPaise`, `amountInPaise`) are stored as integers in paise to avoid floating-point rounding errors.
- **Immutable Order Snapshots**: Saving address fields on `Order` and product name/unit price on `OrderItem` ensures later edits to saved `Address` rows or `Product` prices do not alter historical orders.
- **Database Constraints**: Initial migration SQL adds PostgreSQL `CHECK` constraints (`"stock" >= 0`, `"priceInPaise" >= 0`, `"totalAmountInPaise" >= 0`, `"quantity" > 0`, `"unitPriceInPaise" >= 0`, `"requestedQuantity" > 0`).
- **Unique IDs**: `Payment.razorpayOrderId`, `Payment.razorpayPaymentId`, and `WebhookEvent.eventId` have PostgreSQL unique constraints.

---

## Critical Problem #1 — Stock Concurrency

To prevent overselling when two customers buy the last available unit simultaneously, Virar Organics never uses a "read stock in JS, check, then update" sequence.

Instead, [createOrder](file:///Users/pritichavan/Documents/benzene%20/src/lib/services/orders.ts) executes inside `prisma.$transaction`:

1. **Deterministic Ordering**: Cart items are merged and sorted by `productId` ascending before touching any product rows, so concurrent multi-product checkouts acquire PostgreSQL row locks in the same order and avoid deadlocks.
2. **Atomic Conditional Update**: For each item, the server runs:
   ```ts
   const updated = await tx.product.updateMany({
     where: {
       id: item.productId,
       isActive: true,
       stock: { gte: item.quantity },
     },
     data: {
       stock: { decrement: item.quantity },
     },
   });
   ```
   This compiles to a single PostgreSQL `UPDATE "Product" SET "stock" = "stock" - $qty WHERE "id" = $id AND "isActive" = true AND "stock" >= $qty`.
3. **Affected-Row Verification & Rollback**:
   - Under PostgreSQL `READ COMMITTED`, Transaction 1 locks the row, sees `stock = 1 >= 1`, updates `stock = 0`, and gets `updated.count = 1`.
   - Transaction 2 waits on the row lock until Transaction 1 commits, then re-evaluates `stock >= 1` against the committed `stock = 0`, updates `0` rows (`updated.count = 0`), and throws `OrderCreationError(409)`.
   - Throwing inside `prisma.$transaction` triggers a full `ROLLBACK`—if a multi-product order fails on item B, item A's stock deduction is rolled back and no partial order is created.
4. **Database Safety Net**: PostgreSQL's `CHECK ("stock" >= 0)` constraint guarantees negative stock is impossible even at the storage layer.

### Safe Order Cancellation & Stock Restoration
In `updateOrderStatusByAdmin`, cancelling an order runs an atomic conditional update inside `prisma.$transaction`:
`UPDATE "Order" SET "status" = 'CANCELLED' ... WHERE "id" = $id AND "status" IN ('PENDING', 'PAID')`.
Only when `updated.count === 1` are `OrderItem` quantities incremented back onto `Product.stock`. Repeated or concurrent cancellation calls return `409 Conflict` and never restore stock twice.

---

## Critical Problem #2 — Payment Webhook & Idempotency

Client-side checkout callbacks can be lost if the customer closes the browser immediately after paying or suffers a network drop, and client callbacks can also be spoofed. Therefore, **the server webhook (`/api/webhooks/razorpay`) is the authoritative source of payment completion**.

1. **Order Creation**: Server reserves stock, creates a `PENDING` `Order` and `PENDING` `Payment`, creates the Razorpay order using server-calculated `totalAmountInPaise`, and saves `razorpayOrderId`.
2. **Client Verification (`/api/payments/razorpay/verify`)**: Verifies HMAC-SHA256 of `${razorpayOrderId}|${razorpayPaymentId}` using `RAZORPAY_KEY_SECRET` and transitions `Payment.status` only from `PENDING → AUTHORIZED`. It never marks `Order` as `PAID` or `Payment` as `CAPTURED`.
3. **Raw Webhook Signature Verification (`/api/webhooks/razorpay`)**:
   - Reads the exact raw request payload via `await request.text()` before parsing JSON.
   - Computes HMAC-SHA256 over the raw body using `RAZORPAY_WEBHOOK_SECRET` and compares against `x-razorpay-signature` via `crypto.timingSafeEqual`.
   - Invalid or missing signatures are rejected immediately with `400 Bad Request`.
4. **Idempotency via `WebhookEvent.eventId`**:
   - Reads `x-razorpay-event-id` (or deterministically hashes event + payment ID + raw body when omitted).
   - Fast-path `findUnique` returns `200 OK { received: true, duplicate: true }` for sequential retries.
   - Inside `prisma.$transaction`, inserts `WebhookEvent` first. Concurrent duplicate deliveries hit PostgreSQL's `@unique` constraint on `WebhookEvent.eventId` (`P2002`), roll back cleanly, and return `200 OK` without updating orders, payments, or stock again.
5. **Payment State Transitions**:
   - `payment.captured` (and `order.paid`): verifies captured amount equals `Payment.amountInPaise`, ensures `Order.status === PENDING` and `Payment.status !== REFUNDED`, updates `Payment.status = CAPTURED` (saving `razorpayPaymentId` and `paidAt`), and updates `Order.status = PAID`.
   - `payment.failed`: updates `Payment.status = FAILED` (only from `PENDING`/`AUTHORIZED`) and leaves `Order.status = PENDING` (never `PAID`).
6. **Abandoned Unpaid Razorpay Orders**:
   - Because stock is reserved when creating a Razorpay order, abandoned checkouts could hold stock until cancelled. Failed payments are NOT released immediately so customers can retry against the same order; instead, admins can cancel stale `PENDING` orders individually or run `POST /api/admin/orders/release-expired` (also available via the button on `/admin/orders`) to atomically expire and restore stock for unpaid `PENDING`/`FAILED` Razorpay orders older than 30 minutes (`status = PENDING` transition check prevents touching orders that became `PAID`).

---

## Role-Based Authorization

Authorization is enforced server-side in every API handler and Server Component via [src/lib/rbac.ts](file:///Users/pritichavan/Documents/benzene%20/src/lib/rbac.ts) (`requireAuth`, `requireRole`, `requireAdmin`, `requireStaff`, `requireOwnership`), with [src/proxy.ts](file:///Users/pritichavan/Documents/benzene%20/src/proxy.ts) providing page-navigation redirects as defense-in-depth:

- **`ADMIN`**: Full access to `/admin`, `/admin/products`, `/admin/orders`, `/admin/leads`, `/api/dashboard`, `/api/admin/*`, `/api/leads*`, and order management.
- **`SALES_EXECUTIVE`**: Access restricted strictly to CRM leads (`/admin/leads`, `/api/leads*`). Blocked with `403 Forbidden` on dashboard, product management, and order management APIs.
- **`CUSTOMER`**: Storefront, cart, bulk enquiry, checkout, and own orders only (`requireOwnership` rejects cross-customer access with `403`, and blocks admin/CRM APIs with `403`).
- Unauthenticated requests receive `401 Unauthorized` on protected APIs or redirect to `/login` on protected pages.

---

## Environment Variables

Copy `.env.example` to `.env` (never commit `.env`):

### Server-Only Secrets & Config (never exposed to browser)
- `DATABASE_URL` — PostgreSQL connection string
- `AUTH_SECRET` / `NEXTAUTH_SECRET` — Secret for signing Auth.js JWT session cookies
- `NEXTAUTH_URL` — Base URL of the app (e.g. `http://localhost:3000`)
- `RAZORPAY_KEY_ID` — Razorpay TEST Key ID (`rzp_test_...`; live keys `rzp_live_...` are rejected)
- `RAZORPAY_KEY_SECRET` — Razorpay TEST Key Secret
- `RAZORPAY_WEBHOOK_SECRET` — Webhook secret configured in Razorpay Dashboard
- `SEED_ADMIN_PASSWORD`, `SEED_SALES_PASSWORD`, `SEED_CUSTOMER_PASSWORD` — Development/demo passwords read by `prisma/seed.ts`

### Public / Browser-Safe Variable
- `NEXT_PUBLIC_RAZORPAY_KEY_ID` — Public Razorpay TEST Key ID passed to Razorpay Checkout in the browser

---

## Local Setup, Migration & Seed Data

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env` from `.env.example` and ensure PostgreSQL is running.
3. Run database migrations and generate Prisma Client:
   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```
4. Seed development/demo data:
   ```bash
   npm run db:seed
   # or: npx prisma db seed
   ```
   The idempotent seed script ([prisma/seed.ts](file:///Users/pritichavan/Documents/benzene%20/prisma/seed.ts)) populates:
   - **4 Categories** & **12 Organic Products**
   - **5 Bulk Enquiry Leads** (with sample `LeadNote` entries and today's follow-up dates)
   - **3 Sample Orders** (`DELIVERED` COD, `PAID` Razorpay, `PENDING` COD)
   - **3 TEST/DEMO Users** (passwords read from `SEED_*_PASSWORD` env vars, with dev-only fallbacks when `NODE_ENV !== "production"`):
     - `ADMIN`: `admin@virarorganics.com`
     - `SALES_EXECUTIVE`: `sales@virarorganics.com`
     - `CUSTOMER`: `customer@virarorganics.com`
5. Run checks & start the app:
   ```bash
   npm run typecheck
   npm run lint
   npm run dev
   ```

---

## Deployment Preparation

This application is prepared for deployment on **Vercel** (Next.js) + a hosted **PostgreSQL** database (e.g. Neon, Supabase, or Railway), though it has not yet been deployed to a live hosting environment.

1. Set all environment variables from `.env.example` in your hosting platform.
2. Build & migration commands:
   - `postinstall` runs `prisma generate`.
   - Run `npx prisma migrate deploy` against the production PostgreSQL database before/during release.
   - Optionally run `npm run db:seed` (with `SEED_*_PASSWORD` env vars set) for demo data.
   - Build command: `npm run build` (`next build`); start command: `npm run start`.
3. **Razorpay Webhook Configuration** (in Razorpay Dashboard → Settings → Webhooks, Test Mode):
   - Webhook URL: `https://<your-domain>/api/webhooks/razorpay`
   - Secret: matches `RAZORPAY_WEBHOOK_SECRET`
   - Active Events: `payment.captured`, `payment.failed` (and optionally `order.paid`)

---

## Operational Scenarios

### A. Domain on GoDaddy & Hosting/Email on Hostinger — Emails Going to Spam
*(Note: No DNS records have been configured for Virar Organics by this repository; below is the setup checklist to resolve spam delivery.)*

When domain DNS is managed on GoDaddy and business email is hosted on Hostinger, receiving mail servers mark messages as spam if sender authentication and reverse DNS do not match Hostinger's outgoing mail servers:

1. **SPF (`TXT` record at `@`)**: Lists which mail servers are authorized to send email on behalf of your domain (e.g., Hostinger's `include:_spf.mail.hostinger.com ~all`). There must be **only one** SPF TXT record per domain; multiple SPF records cause SPF validation to fail (`PermError`).
2. **DKIM (`TXT` or `CNAME` record from Hostinger hPanel)**: Adds a cryptographic signature header to every outgoing email using Hostinger's private key, allowing recipients to verify via the domain's public key in DNS that the message was genuinely sent by Hostinger and was not tampered with in transit.
3. **DMARC (`TXT` record at `_dmarc`)**: Tells receiving mail servers what to do when SPF or DKIM fail (`p=none` initially for monitoring reports via `rua=`, then `p=quarantine` or `p=reject`) and enforces **alignment** between the `From:` header domain and the SPF/DKIM domain.
4. **How they work together**: SPF verifies the sending server IP, DKIM verifies message integrity and domain authorship, and DMARC ties both to the visible `From:` address and defines policy/reporting. Also confirm Hostinger's **MX** records match, ensure **PTR/rDNS** is clean on the sending IP (managed by Hostinger), and avoid spammy content/broken `Reply-To` headers.

### B. Website Suddenly Shows `502 Bad Gateway` at Night During a Sale
A `502 Bad Gateway` means the reverse proxy / platform edge (Nginx, Vercel, Render, etc.) could not get a valid response from the upstream Next.js application server. Practical debugging sequence for this stack:

1. **Check hosting/platform & reverse-proxy logs** (Vercel runtime logs, Nginx `/var/log/nginx/error.log`, or systemd/PM2 logs) to see whether upstream crashed, timed out, or refused connections (`ECONNREFUSED` / `upstream prematurely closed connection`).
2. **Verify the Next.js process is running** and check crash/restart loops (e.g., OOM kill during a traffic spike).
3. **Inspect build & runtime error logs** for unhandled exceptions in API routes (`/api/orders`, `/api/webhooks/razorpay`).
4. **Verify environment variables** are present and valid in the runtime environment (`DATABASE_URL`, `AUTH_SECRET`/`NEXTAUTH_SECRET`, `RAZORPAY_*`).
5. **Check PostgreSQL connectivity & connection limits**: during a sale, traffic spikes can exhaust `pg.Pool` / Postgres `max_connections` or stall transactions. Check DB health, active connections (`pg_stat_activity`), and lock waits.
6. **Check port & host binding**: ensure the app listens on the port/host expected by the proxy (`PORT`, `0.0.0.0`).
7. **Check recent code/API regressions** or external API hangs (e.g., Razorpay API calls timing out without timeout bounds and tying up workers).
8. **Reproduce locally with a production build** (`npm run build && npm run start`) using production-like data/env.
9. **Check reverse proxy / load balancer config** (upstream address, proxy timeouts, body size limits).
10. **Deploy the fix** (or scale pooler/DB connections/memory) and monitor error rates and `5xx` responses before reopening sale traffic.

### C. What Remains Unfinished & Future Improvements
- **Real Razorpay TEST Credentials & Live Deployment**: Local `.env` uses placeholders for `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`, so live API calls to Razorpay's servers and production Vercel deployment remain manual steps.
- **Automated Expiry Scheduler**: Unpaid Razorpay order stock release (`releaseExpiredRazorpayOrders`) is implemented as a transactional admin endpoint (`/api/admin/orders/release-expired`), while an automated cron trigger (e.g., Vercel Cron) was intentionally omitted to avoid extra infrastructure.
- **Transactional Emails**: Order confirmation and lead notification emails (e.g., via Resend/Nodemailer) are not yet wired.
- **Business Timezone Pinning**: Dashboard "Orders Today" and "Today's Follow-ups" use the server's local timezone; pinning `Asia/Kolkata` explicitly in `src/lib/dates.ts` would ensure consistent IST boundaries across cloud regions.
- **Pagination & Monitoring**: Admin/order/lead tables load unpaginated lists; adding cursor pagination, rate limiting on auth/enquiry endpoints, and structured error tracking (e.g., Sentry) would harden production scale.

---

## Known Limitations
- Because local `.env` does not contain real Razorpay TEST credentials, Razorpay order creation and webhook flows were verified using a deterministic mocked gateway order creator for order creation and real HMAC-SHA256 signed HTTP requests against `/api/webhooks/razorpay`.
- Client browser automation via Chrome DevTools was unavailable locally (`DevToolsActivePort` inactive), so cart `localStorage` sanitization and state logic were verified via unit tests alongside live Next.js production server HTTP/DB integration tests.
