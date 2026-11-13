# OdiaMart — Multi-Supermarket Grocery Marketplace with Quick Delivery

**OdiaMart** is an Odisha-focused online grocery marketplace platform connecting local supermarkets with customers and delivery partners, engineered for rapid **20–45 minute delivery** with strict supermarket tenant isolation and immutable inventory tracking.

---

## 🏛️ Exact Project Structure

```
odiamart/
  backend/                     # Laravel 13 Modular Monolith REST API (/api/v1)
  frontend/                    # The 5 Frontend Applications (Vite + React + TS)
    admin/                     # OdiaMart Admin (Marketplace Administration & Supermarket Governance)
    store/                     # OdiaMart Store (Supermarket Owner & Staff Dashboard)
    pos/                       # OdiaMart POS (Point-of-Sale Billing Terminal)
    customer/                  # OdiaMart Customer (Grocery Shopping PWA)
    delivery/                  # OdiaMart Delivery (Delivery Partner PWA)
  packages/                    # Shared Frontend Packages (pnpm workspace)
    ui/                        # Tailwind CSS & shadcn/ui Design System
    api-client/                # Typed REST API Client with Sanctum Interceptors
    types/                     # Shared TypeScript Domain Models & Schemas
    utilities/                 # Helpers (INR formatting, Haversine distance, GSTIN/PIN validators)
    i18n/                      # Native Odia & English Bilingual Localization
  infrastructure/              # DevOps & Container Infrastructure
    docker/php/                # Custom PHP 8.3 FPM Dockerfile with extensions
    nginx/                     # Local Development Nginx Reverse Proxy
  docs/                        # Architecture, Docker, Installation & Environment Guides
  docker-compose.yml           # MySQL 8, Redis 7, PHP 8.3 FPM, and Nginx Services
  README.md
```

---

## 🎨 Visual Identity & Brand Guide

- **Primary Green:** `#14533D` (Marketplace headers, trust accents)
- **Fresh Green:** `#55B86A` (Fresh produce tags, verified indicators)
- **Saffron:** `#F4A340` (Odisha cultural accent, fast delivery badges)
- **Charcoal:** `#252B29` (High-contrast typography)
- **White:** `#FFFFFF` (Clean surfaces & cards)

---

## 🌐 Local Application URLs

| Application | Technology | Default Local URL | Description |
| :--- | :--- | :--- | :--- |
| **Central REST API** | Laravel 13 / PHP 8.3 | `http://localhost:8000/api/v1` | Central REST API & Health Check |
| **OdiaMart Admin** | React + TS + Vite | `http://localhost:5173` | Marketplace Operations & Supermarket Governance |
| **OdiaMart Store** | React + TS + Vite | `http://localhost:5174` | Supermarket Owner & Branch Management |
| **OdiaMart POS** | React + Dexie.js + Vite | `http://localhost:5175` | In-store Cashier Terminal & Barcode Scanner |
| **OdiaMart Customer** | React PWA + Vite | `http://localhost:5176` | Location-Aware Grocery Shopping (20–45 Mins SLA) |
| **OdiaMart Delivery** | React PWA + Vite | `http://localhost:5177` | Rider Partner Console & OTP Delivery Handover |

---

## 🏪 Phase 3 Supermarket Management Module

### 1. Database Architecture
- **`stores`**: Central supermarket registry with Business Name, Owner Name, Contact Phone, Email, Address, Town, District, State, Pincode, PAN, GSTIN, FSSAI Licence Number (14 digits), FSSAI Expiry Date, Bank Settlement Details (Bank Name, A/C #, IFSC, Branch), Commission Rate, and Verification Status.
- **`store_branches`**: Physical branches per supermarket with GPS coordinates (`latitude`, `longitude`), delivery radius (km), operational status (`active`, `inactive`, `temporarily_closed`), and live order acceptance toggle.
- **`store_hours`**: Weekly operating hours (Monday–Sunday) with opening/closing times and holiday/closure toggles per branch.
- **`delivery_zones`**: Quick delivery service radiuses (20–45 min SLA), base delivery fees, and free-delivery order thresholds.
- **`delivery_zone_pincodes`**: Explicitly serviced postal codes in Odisha (e.g., `751007` Saheed Nagar, `751024` Patia, `753012` Badambadi).
- **`store_documents`**: Regulatory and compliance document repository (`pan_card`, `gst_certificate`, `fssai_license`, `trade_license`, `bank_passbook_or_cheque`, `store_exterior_image`) with independent approval/rejection lifecycle.
- **`store_staff`**: Role-based supermarket personnel roster (`owner`, `manager`, `cashier`, `inventory_manager`, `order_picker`, `delivery_manager`) linked to specific branch assignments and RBAC permissions.

### 2. Verification State Machine
```
[ New Registration ]
         │
         ▼
    ( pending ) ──► [ Admin Review ] ──► ( under_review )
         │                                      │
         ▼                                      ▼
    [ Rejected ] ◄────────────────────── [ Approved (Live Orders) ]
         │                                      │
         │                                      ▼
         └────────────────────────────── [ Suspended (Paused) ]
                                                │
                                                ▼
                                         [ Reactivated ]
```
- **Strict Marketplace Protection**: Unverified stores (`pending`, `under_review`, `rejected`, `suspended`) are completely filtered out from public customer discovery and cannot receive online orders.
- **Strict Tenant Isolation**: Supermarket owners and staff can only view and mutate their own store branches, operating hours, compliance documents, and staff roster via `EnsureStoreAccess` middleware.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** v20+ or v24+ & **pnpm** v10+ or v12+ (`npm install -g pnpm`)
- **PHP 8.3+** & **Composer 2.x**
- **Docker & Docker Compose** (Optional for containerized MySQL & Redis)

### 2. Frontend Monorepo Setup (pnpm)
```bash
# In repository root:
pnpm install

# Run any of the 5 frontend applications:
pnpm dev:admin       # OdiaMart Admin -> http://localhost:5173
pnpm dev:store       # OdiaMart Store -> http://localhost:5174
pnpm dev:pos         # OdiaMart POS   -> http://localhost:5175
pnpm dev:customer    # OdiaMart Customer -> http://localhost:5176
pnpm dev:delivery    # OdiaMart Delivery -> http://localhost:5177
```

### 3. Backend Setup (Laravel)
```bash
cd backend
cp .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve --port=8000
```

Verify backend health probe:
```bash
curl http://localhost:8000/api/v1/health
```

### 4. Automated Testing
```bash
# Run backend PHPUnit / Pest tests (114 tests, 697 assertions):
cd backend
php artisan test

# Run frontend Vitest test suite (10 tests):
cd ..
pnpm test

# Build all 5 frontend apps + shared packages:
pnpm build
```

---

---

## 🛒 Phase 4 Scalable Grocery Product Catalogue & Multi-Store Pricing

### 1. Database Architecture
- **`categories`**: Hierarchical category tree (root categories, subcategories) with Odia script names (`name_or`), descriptions (`description_or`), icon emojis, and sort orders.
- **`brands`**: National and regional Odisha brands (OMFED, Aashirvaad, Tata Sampann, Fortune, Amul, Ruchi) with Odia translations.
- **`product_tax_rates`**: Standard GST slabs (0% fresh produce/milk, 5% packaged staples/oil, 12% processed foods, 18% household care) and HSN codes.
- **`products`**: Master benchmark catalogue products with bilingual names, SKUs, units of measure, weight-based boolean flags (`is_weight_based`), and published status.
- **`product_variants`**: Multi-variant packaging (e.g. 500g, 1kg, 5kg), benchmark MRP, and barcodes.
- **`product_images`**: High-resolution gallery images with primary flags.
- **`product_attributes`**: Structured bilingual attributes (e.g. Dietary Preference: 100% Vegetarian / ଶାକାହାରୀ).
- **`store_products`**: Independent supermarket listings with custom store selling price, MRP, auto-calculated discount %, stock status (`in_stock`, `low_stock`, `out_of_stock`), availability, and visibility.

### 2. Supermarket Pricing Engine & Isolation
- **Strict Tenant Price Isolation**: Global catalogue products do not enforce uniform pricing across supermarkets. For example, Aashirvaad Atta 1kg is sold at ₹58.00 at *Utkal Fresh Mart* (Bhubaneswar) and ₹60.00 at *Kalinga Mega Bazaar* (Cuttack).
- **Strict Selling Price Rule**: `selling_price <= mrp` is enforced with HTTP 422 validation.
- **Bilingual Odia Search**: Product discovery queries simultaneously search against English and Odia scripts (e.g. "Atta" and "ଅଟା").

---

## 📦 Phase 5 Inventory, Batch Tracking & Purchasing Module

### 1. Database Architecture
- **`suppliers`**: Regional and national FMCG vendor directory (OMFED Dairy, ITC Eastern Hub, Koraput Tribal Agro) with contact details, GSTIN, payment terms days, and status.
- **`purchase_orders`**: Purchase orders with complete lifecycle (`draft`, `issued`, `partially_received`, `received`, `cancelled`), subtotal, tax, and delivery schedules.
- **`purchase_order_items`**: Line items tracking ordered quantity, received quantity, and unit cost price.
- **`goods_receipts`**: Goods Received Notes (GRN) logging vendor invoice number, invoice date, and receipt audit notes.
- **`goods_receipt_items`**: Line items linking received quantities to generated inventory batches.
- **`inventory_batches`**: Lot-level tracking with batch numbers, manufacturing dates, expiration dates, unit cost prices, and status (`active`, `exhausted`, `expired`, `damaged`, `quarantine`).
- **`stock_reservations`**: 15-minute checkout cart locks preventing overselling during online shopping.
- **`stock_adjustments`**: Formal adjustment write-offs (`damaged`, `expired`, `theft_loss`, `audit_shortage`, `audit_surplus`, `customer_return`, `supplier_return`).
- **`inventory_movements`**: Immutable audit ledger recording before/after balances for physical and reserved stock.
- **`store_products` columns**: `physical_stock`, `reserved_stock`, `low_stock_threshold`.

### 2. Core Stock Calculation & Concurrency Guarantee
- **Critical Stock Formula**:
  $$\text{Available Stock} = \text{Physical Stock} - \text{Reserved Stock}$$
- **Atomic Transactions & Row Locking**: All online reservations, POS offline scans, and stock adjustments execute inside `DB::transaction` with `lockForUpdate()`.
- **Unified Inventory Ledger**: POS in-store checkout scanners and online shopping carts mutate the exact same physical/reserved balances.
- **Automated Batch Expiry & Low-Stock Alerts**: Batches expiring within 30 days trigger warnings, while products falling below `low_stock_threshold` trigger automated procurement prompts.

---

## 🧾 Phase 6 Supermarket Point-of-Sale (POS) System

### 1. Database Architecture
- **`pos_shifts`**: Cashier register shift management with `opening_cash`, `closing_cash`, `expected_cash`, and `cash_difference` variance reconciliation.
- **`pos_sales`**: Master sales ledger recording invoice numbers (`OM-POS-YYYYMMDD-XXXX`), client UUID idempotency tokens, branch isolation, tax, discounts, round-off, and conflict flags.
- **`pos_sale_items`**: Line items tracking store product IDs, barcode, quantities (including decimal weight), unit rates, and tax.
- **`pos_payments`**: Split tender settlements across Cash (tendered & change), UPI (UTR reference), and Cards (network, last 4 digits).
- **`pos_returns`**: Sales returns with reason, refund method, and status tracking.
- **`pos_return_items`**: Line items returned with physical condition audit (`resellable`, `damaged`, `expired`) and automated inventory restocking.

### 2. Offline-First PWA & Conflict Resolution
- **Dexie.js IndexedDB Store**: Local caching of product catalog (`products`) and offline sale queue (`offline_sales`).
- **Zero-Downtime Offline Checkout**: Fast offline billing when internet connectivity drops in Odisha towns.
- **Idempotency Guarantee**: Unique client-side transaction UUIDs prevent duplicate billing during re-synchronization.
- **Server Confirmation Rule**: Sales are never marked as synced until verified by server HTTP response.
- **Deficit & Conflict Policy**: Offline sales during inventory depletion are recorded with `$allowDeficit = true` in the ledger and flagged with `has_conflict = 1` for store manager review.
- **Keyboard Shortcuts**: `F2` (Barcode focus), `F4` (Payment checkout), `F8` (Returns & refunds), `F9` (Shift register float & close), `F10` (Background sync).

---

## 🛍️ Phase 7 Customer Marketplace & Grocery Shopping PWA

### 1. Database Architecture
- **`coupons`**: Promotional offers and discounts (`ODIAFIRST` 10% off, `FESTIVE50` flat ₹50 off) with minimum order thresholds, limits, and bilingual titles.
- **`orders`**: Master consumer orders tracking customer, supermarket, branch, delivery address snapshot, status, payment details, subtotal, delivery fee, packaging fee, taxes, discount, tip, total, and secure 4-digit `delivery_otp`.
- **`order_items`**: Order line items linking to store products with price, quantity, tax rate, and amounts.
- **`order_status_logs`**: Lifecycle audit trail tracking (`placed`, `confirmed`, `preparing`, `ready_for_pickup`, `out_for_delivery`, `delivered`, `cancelled`).
- **`customer_favourites`**: Wishlist of saved supermarkets and grocery items for 1-tap re-purchasing.
- **`customer_support_tickets`**: Ticket submission for delivery inquiries, missing items, and payment questions.

### 2. Marketplace Business Rules & PWA Highlights
- **Location-Based Discovery**: Neighborhood picker for Odisha localities (Saheed Nagar `751007`, Patia `751024`, Khandagiri `751030`, Badambadi `753012`).
- **Single-Supermarket Cart Restriction**: Enforces that all items in an order belong to one supermarket to guarantee 20–45 minute delivery. A confirmation modal provides explicit cart replacement if another store's item is selected.
- **Real-Time Stock Protection**: Products with 0 available stock (`physical_stock - reserved_stock <= 0`) are disabled and tagged "Out of Stock".
- **Stock Reservation Engine**: Orders immediately place a 45-minute reservation on store products to safeguard against concurrent POS offline checkouts.
- **Delivery Charges Policy**: Orders under ₹500 have a ₹29 delivery fee; orders ₹500 and above receive **FREE Delivery**.
- **Secure 4-Digit Handover OTP**: Generated at checkout and provided to delivery rider upon doorstep handover.
- **Real-Time Order Tracking**: 5-step visual delivery tracker, order cancellation support, and 1-click reorder.

---

## 💳 Phase 8 Order Lifecycle, Payments & Idempotency Management

### 1. Database Architecture & New Tables
- **`carts` & `cart_items`**: Server-side cart management supporting single-supermarket isolation.
- **`orders`**: Enhanced with lifecycle timestamps (`confirmed_at`, `picked_up_at`, `delivered_at`) and delivery OTP verification.
- **`order_addresses`**: Permanent immutable address snapshots for delivery destinations.
- **`order_status_history`**: Complete state transition audit ledger tracking old and new status, reasons, and actors.
- **`order_cancellations`**: Structured cancellation logging with reason categories, cancellation fees, and refund flags.
- **`order_substitutions`**: Out-of-stock product replacement proposal and customer approval workflow.
- **`payments` & `payment_transactions`**: Provider-independent payment ledger tracking authorizations, captures, declines, and gateway transaction IDs.
- **`refunds` & `refund_items`**: Full and partial refund processing tracking line-item disposition (`resellable`, `damaged`, `missing`, `rejected_substitution`).
- **`payment_webhooks`**: Cryptographically verified gateway webhooks logging SHA-256 payload hashes and event statuses.
- **`api_idempotency_keys`**: Transactional deduplication via `X-Idempotency-Key` preventing double-charges and race conditions.

### 2. Core Architectural Components
- **Strict Order State Machine (`OrderStateMachine`)**: Enforces deterministic forward transitions (`pending_payment` $\rightarrow$ `confirmed` $\rightarrow$ `accepted` $\rightarrow$ `picking` $\rightarrow$ `packed` $\rightarrow$ `rider_assigned` $\rightarrow$ `picked_up` $\rightarrow$ `out_for_delivery` $\rightarrow$ `delivered`), rejecting invalid status jumps with HTTP 422.
- **Automatic Stock Release on Failure**: Releasing reserved stock back to the physical pool upon cancellation, store rejection, or payment failure.
- **Provider-Independent Payment Adapters**: Polymorphic architecture supporting `cod` (Cash on Delivery), `manual_upi` (12-digit Indian UPI UTR verification), and `simulator` (instant authorization, card decline, refunds, and HMAC-SHA256 signed webhooks).
- **Comprehensive Documentation**: Complete specifications available in [`docs/ORDER_AND_PAYMENT_MANAGEMENT.md`](file:///c:/Users/ADMIN/Documents/OdiaMart/docs/ORDER_AND_PAYMENT_MANAGEMENT.md).

---

## 🛵 Phase 9 Delivery Partner Application & Dispatch System

### 1. Database Architecture & New Tables
- **`delivery_partners`**: Rider profile, vehicle information, licence, verification status, active status, ratings, and total earnings.
- **`rider_documents`**: KYC document verification records (Driving Licence, RC Book, Aadhaar, PAN, Vehicle Insurance).
- **`rider_availability`**: Online shift monitoring, GPS coordinates, battery level, and app versions.
- **`delivery_assignments`**: Order dispatch task offers with 60–90 second countdown expiration, distance in km, and calculated payout.
- **`delivery_tracking`**: Real-time GPS location breadcrumbs collected during active delivery missions.
- **`delivery_events`**: Immutable audit logs capturing dispatch milestones (`assignment_offered`, `assignment_accepted`, `order_picked_up`, `in_transit`, `otp_verified`, `delivered`).
- **`delivery_proofs`**: Doorstep handover verification with customer 4-digit OTP, signature, photo, and completion timestamps.
- **`delivery_pricing`**: Dynamic city fare matrix (base fare ₹30 for first 2 km, ₹10/km thereafter, surge multiplier, night/rain allowances).

### 2. Core Architectural Components
- **Intelligent Dispatch Engine (`DispatchService`)**: Candidate ranking based on proximity to store branch, max concurrent orders, active availability, and previous rejection history.
- **Provider-Independent Routing Interface (`RoutingServiceInterface`)**: `HaversineRoutingService` with road tortuosity factor ($1.25\times$) and vehicle speed models; `OsrmRoutingService` for road-network polyline routing with automatic fallback.
- **Realistic Dynamic ETA Engine (`EtaEstimationService`)**: Computes honest fulfillment ETAs combining store preparation, rider dispatch, road transit, and doorstep handovers — strictly preventing artificial 20-minute claims.
- **Privacy-First Geolocation Tracking**: Explicit user permission, sensible 20-second tracking intervals, active only during in-progress orders.
- **Comprehensive Documentation**: Complete specifications available in [`docs/DELIVERY_MANAGEMENT.md`](file:///c:/Users/ADMIN/Documents/OdiaMart/docs/DELIVERY_MANAGEMENT.md).

---

## 💰 Phase 10 Commissions & Financial Management

### 1. Database Architecture & New Tables
- **`commission_rules`**: Configurable commission rules by store, category, and product with percentage, fixed, or hybrid fee structures, priority weighting, and validity date ranges.
- **`store_settlements`**: Merchant settlement batches tracking GMV, product sales, commission amounts, 18% GST, adjustments, subscription/ad deductions, and final net payable balance.
- **`settlement_items`**: Order-level settlement line items capturing exact commission rule snapshot, base amounts, and GST.
- **`payout_transactions`**: Bank payout records tracking transfer mode (IMPS/NEFT/UPI/RTGS), gateway reference, bank UTR reference, and payment confirmation status.
- **`financial_ledger`**: Immutable double-entry general ledger recording balanced debit and credit movements across platform assets, liabilities, equity, revenues, and expenses.
- **`financial_accounts`**: Standard 13-account Chart of Accounts covering Escrow, Bank, Receivables, Payables, Revenue streams, and gateway expenses.

### 2. Core Architectural Components
- **Hierarchical Commission Engine (`CommissionEngine`)**: Deterministic 5-level rule resolution (`Product Rule > Category Rule > Store Rule > Store Default > Platform Default 8%`) with 18% statutory GST calculation and immutable rule auditing.
- **Multi-Channel Revenue Streams**: Native tracking for 5 distinct revenue sources: Store commissions, Delivery charges, Store subscriptions, Sponsored placements, and Promotional campaigns.
- **Immutable Double-Entry Ledger (`FinancialLedgerService`)**: Enforces strict write-once accounting rules at the model layer (`updating` and `deleting` throw `LogicException`), balanced debits/credits invariant ($\sum D = \sum C$), and verified Trial Balance auditing.
- **Audited Settlement Workflow (`SettlementService`)**: Automated periodic batch generation, net payable reconciliation, finance approval, and verified payout dispatch via sandbox/production adapters (`PayoutAdapterInterface`).
- **Comprehensive Documentation**: Complete specifications available in [`docs/COMMISSIONS_AND_FINANCIAL_MANAGEMENT.md`](file:///c:/Users/ADMIN/Documents/OdiaMart/docs/COMMISSIONS_AND_FINANCIAL_MANAGEMENT.md).

---

## 📊 Phase 11 Notifications, Analytics, Support & Marketing

### 1. Database Architecture & New Tables
- **`notifications`**: Omnichannel message store for customer, store, and rider notifications with read status and event metadata.
- **`notification_templates`**: Bilingual notification templates (English & Odia) with variable token interpolation (`{{order_number}}`, `{{store_name}}`, `{{amount}}`).
- **`support_tickets`**: Customer support incident management with categories (`delivery_delay`, `damaged_item`, `refund_request`), priorities, and resolution notes.
- **`support_messages`**: Threaded message histories between customers and support agents, with secure isolation for staff internal notes.
- **`reviews`**: Product ratings (1–5 stars), customer reviews, verified purchase detection, and store manager replies.
- **`banners`**: Promotional hero carousels and placement banners (`home_hero`, `category_banner`, `store_hero`, `checkout_banner`).
- **`coupons` & `coupon_redemptions`**: Campaign coupons with per-user redemption caps, minimum order thresholds, and store restrictions.
- **`customer_favourites`**: Customer bookmarking for supermarkets and preferred grocery items.
- **`loyalty_accounts` & `loyalty_transactions`**: OdiaMart coin reward system with automated accrual on order spend, tier progression (Bronze, Silver, Gold, Platinum), and checkout redemption.

### 2. Core Architectural Components
- **Provider-Independent Notification Engine (`NotificationService`)**: Pluggable adapter architecture supporting 10 core domain events across In-App, Firebase Cloud Messaging (FCM), SMS (MSG91/Fast2SMS), WhatsApp Business Cloud API, and Email.
- **Central Business Intelligence (`AdminAnalyticsService`)**: Live GMV, platform net revenue, delivery fee aggregation, supermarket performance rankings, delivery SLA monitoring, and low-stock exception alerts.
- **Store-Level Analytics (`StoreAnalyticsService`)**: Periodic sales breakdowns (daily, weekly, monthly) and comparative analysis between in-store POS transactions and online marketplace deliveries.
- **Comprehensive Documentation**: Complete specifications available in [`docs/NOTIFICATIONS_AND_ANALYTICS.md`](file:///c:/Users/ADMIN/Documents/OdiaMart/docs/NOTIFICATIONS_AND_ANALYTICS.md).

---

## 🚀 Phase 12 Production Readiness & Launch

### 1. Security & Defensive Hardening
- **OWASP HTTP Security Headers**: Global `SecurityHeaders` middleware injecting `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `X-XSS-Protection: 1; mode=block`, and HSTS preload.
- **Strict Rate Limiting**: Throttling configured in `AppServiceProvider`:
  - `throttle:otp`: 5 attempts/minute (prevents SMS bombing & brute force).
  - `throttle:login`: 5 attempts/minute (prevents credential stuffing).
  - `throttle:checkout`: 10 attempts/minute (prevents cart hoarding).
  - `throttle:api`: 60 requests/minute (general public API defense).
- **Multi-Store Isolation**: `EnsureStoreAccess` middleware guarantees zero cross-tenant data leaks, rejecting header spoofing with `403 Forbidden`.
- **File Upload Protection**: Document uploads strictly enforce MIME types (`pdf`, `jpg`, `jpeg`, `png`), max 10MB limit, and execution-disabled storage directories.
- **Payment Webhook Verification**: Cryptographic HMAC-SHA256 signature checking with replay defense via idempotency keys.
- **Network Isolation**: MySQL (3306) and Redis (6379) are strictly confined to internal Docker bridge networks with **zero public ports exposed**.

### 2. Automated Quality Assurance & Benchmarks
- **124 Backend Automated Tests**: 100% pass rate across 763 assertions (`php artisan test`).
- **10 Frontend Automated Tests**: 100% pass rate in Vitest monorepo (`pnpm test`).
- **Production Monorepo Build**: All 10 workspace packages compiled cleanly with Vite in production mode.
- **Sub-100 kB Gzip Bundle Sizes**: Customer PWA (66 kB), Admin (72 kB), Store (71 kB), POS (99 kB), Delivery (57 kB).
- **Sub-25ms API Latency**: Benchmark validated with average health check latency < 20ms and zero N+1 queries.
- **Stock Concurrency Guarantee**: Transactional `lockForUpdate()` prevents overselling during simultaneous checkouts.

### 3. Production Infrastructure & Operations
- **Production Multi-Container Compose**: [`infrastructure/docker/docker-compose.prod.yml`](file:///c:/Users/ADMIN/Documents/OdiaMart/infrastructure/docker/docker-compose.prod.yml) orchestrating Nginx, PHP 8.3 FPM, MySQL 8, Redis 7, Queue Worker, and Scheduler.
- **Hardened Nginx Proxy**: [`infrastructure/nginx/production.conf`](file:///c:/Users/ADMIN/Documents/OdiaMart/infrastructure/nginx/production.conf) with HTTP/2, TLS 1.3, Let's Encrypt integration, and subdomain routing.
- **Disaster Recovery Scripts**: Transactional database backup with SHA-256 checksums ([`infrastructure/scripts/backup.sh`](file:///c:/Users/ADMIN/Documents/OdiaMart/infrastructure/scripts/backup.sh)) and guarded recovery ([`infrastructure/scripts/restore.sh`](file:///c:/Users/ADMIN/Documents/OdiaMart/infrastructure/scripts/restore.sh)).
- **Log Rotation**: Automated daily rotation for Laravel and Nginx logs ([`infrastructure/logrotate/odiamart.conf`](file:///c:/Users/ADMIN/Documents/OdiaMart/infrastructure/logrotate/odiamart.conf)).
- **Production Environment Template**: Comprehensive configuration reference in [`backend/.env.production.example`](file:///c:/Users/ADMIN/Documents/OdiaMart/backend/.env.production.example).

### 4. Phase 12 Documentation & Reports

| Document | Purpose |
| :--- | :--- |
| [`docs/SECURITY_AUDIT_REPORT.md`](file:///c:/Users/ADMIN/Documents/OdiaMart/docs/SECURITY_AUDIT_REPORT.md) | Evidence-based security audit, OWASP compliance, and threat mitigation. |
| [`docs/TEST_REPORT.md`](file:///c:/Users/ADMIN/Documents/OdiaMart/docs/TEST_REPORT.md) | Complete test suite execution logs, assertion metrics, and defect resolutions. |
| [`docs/PERFORMANCE_REPORT.md`](file:///c:/Users/ADMIN/Documents/OdiaMart/docs/PERFORMANCE_REPORT.md) | Latency benchmarks, N+1 query audit, concurrency tests, and bundle sizes. |
| [`docs/PRODUCTION_DEPLOYMENT_GUIDE.md`](file:///c:/Users/ADMIN/Documents/OdiaMart/docs/PRODUCTION_DEPLOYMENT_GUIDE.md) | Ubuntu VPS step-by-step setup, Docker deployment, SSL, and queue workers. |
| [`docs/BACKUP_AND_RECOVERY_GUIDE.md`](file:///c:/Users/ADMIN/Documents/OdiaMart/docs/BACKUP_AND_RECOVERY_GUIDE.md) | Disaster recovery RPO/RTO SLAs, automated backups, and restoration runbook. |
| [`docs/PRODUCTION_CHECKLIST.md`](file:///c:/Users/ADMIN/Documents/OdiaMart/docs/PRODUCTION_CHECKLIST.md) | Pre-flight launch verification matrix covering security, database, and legal. |
| [`docs/PILOT_LAUNCH_CHECKLIST.md`](file:///c:/Users/ADMIN/Documents/OdiaMart/docs/PILOT_LAUNCH_CHECKLIST.md) | 30-day pilot rollout for 5–10 supermarkets in Bhubaneswar and Cuttack. |
| [`docs/KNOWN_ISSUES_AND_LIMITATIONS.md`](file:///c:/Users/ADMIN/Documents/OdiaMart/docs/KNOWN_ISSUES_AND_LIMITATIONS.md) | Architectural trade-offs, edge-case degradation, and Phase 13+ roadmap. |

---

## 🔐 Demo User Accounts

| Role | Portal | Email | Password |
| :--- | :--- | :--- | :--- |
| **Super Admin** | OdiaMart Admin | `admin@odiamart.com` | `Password@123` |
| **Operations Admin** | OdiaMart Admin | `ops@odiamart.com` | `Password@123` |
| **Finance Admin** | OdiaMart Admin | `finance@odiamart.com` | `Password@123` |
| **Store Owner** | OdiaMart Store | `owner.utkal@odiamart.com` | `Password@123` |
| **Store Manager** | OdiaMart Store | `manager.utkal@odiamart.com` | `Password@123` |
| **POS Cashier** | OdiaMart POS | `cashier.utkal@odiamart.com` | `Password@123` |
| **Delivery Partner** | OdiaMart Delivery | `delivery@odiamart.com` | `Password@123` |
| **Customer** | OdiaMart Customer | `customer@odiamart.com` | `Password@123` |
