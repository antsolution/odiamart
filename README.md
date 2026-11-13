# OdiaMart — Multi-Supermarket Grocery Marketplace with Quick Delivery

**OdiaMart** is an Odisha-focused online grocery marketplace platform connecting local supermarkets with customers and delivery partners, engineered for rapid **20–45 minute delivery** with strict supermarket tenant isolation and immutable inventory tracking.

---

## 🏛️ System Architecture

OdiaMart is structured as a **Modular Monolith Backend** powering **5 Connected Applications**:

```
OdiaMart/
├── backend/                   # Laravel 13 Modular REST API (/api/v1)
│   ├── app/Models/            # User, Supermarket, Branch, StoreUser, AuditLog, IdempotencyKey
│   ├── app/Http/Controllers/  # Auth, Admin\Supermarket, Public\Store, Store\Dashboard
│   ├── app/Http/Middleware/   # EnsureRole, EnsureStoreAccess, IdempotentRequest
│   ├── database/migrations/   # Strict multi-tenant schema with soft deletes & UUIDs
│   ├── database/seeders/      # Odisha real-world supermarkets (Utkal Fresh Mart, etc.)
│   └── tests/Feature/         # Feature & security isolation tests (PHPUnit / Pest)
├── apps/
│   ├── admin/                 # Marketplace Operations Admin (Port 5173)
│   ├── store/                 # Supermarket Owner & Staff Portal (Port 5174)
│   ├── pos/                   # Point-of-Sale Billing Terminal with Dexie.js (Port 5175)
│   ├── customer/              # Customer Shopping Grocery PWA (Port 5176)
│   └── delivery/              # Delivery Partner Rider PWA (Port 5177)
├── packages/
│   ├── types/                 # Shared TypeScript domain models & schemas
│   ├── i18n/                  # English and Odia bilingual localization dictionaries
│   ├── api-client/            # Shared typed API client with Sanctum interceptors
│   └── ui/                    # Shared Tailwind tokenized UI components
├── docker-compose.yml         # Container infrastructure (PHP 8.3 FPM, Nginx, MySQL 8, Redis)
└── openapi.yaml               # Central OpenAPI 3.1 Specification
```

---

## 🎨 Visual Identity & Brand Guide

- **Primary Green:** `#14533D` (Marketplace headers, trust accents)
- **Fresh Green:** `#55B86A` (Fresh produce tags, verified indicators)
- **Saffron:** `#F4A340` (Odisha cultural accent, fast delivery badges)
- **Charcoal:** `#252B29` (High-contrast typography)
- **White:** `#FFFFFF` (Clean surfaces & cards)

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **PHP 8.3+** with `pdo_mysql`, `pdo_sqlite`, `bcmath`, `curl`, `intl`, `mbstring`, `openssl`, `zip`
- **Composer** (v2.x)
- **Node.js** (v20+ or v24+) & **npm**
- **Docker & Docker Compose** (optional for production MySQL 8 & Redis)

### 2. Backend Setup
```bash
cd backend
composer install
php artisan migrate:fresh --seed
php artisan serve --port=8000
```
Backend API will be live at `http://localhost:8000/api/v1`.

### 3. Frontend Monorepo Setup
```bash
# In the repository root:
npm install

# Run any of the 5 applications:
npm run dev:admin       # OdiaMart Admin -> http://localhost:5173
npm run dev:store       # OdiaMart Store -> http://localhost:5174
npm run dev:pos         # OdiaMart POS   -> http://localhost:5175
npm run dev:customer    # OdiaMart Customer PWA -> http://localhost:5176
npm run dev:delivery    # OdiaMart Delivery PWA -> http://localhost:5177
```

---

## 🔐 Default Demo Accounts (Pre-seeded)

| Role | Email | Password | Access Portal |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@odiamart.com` | `Password@123` | OdiaMart Admin (Port 5173) |
| **Store Owner** | `owner.utkal@odiamart.com` | `Password@123` | OdiaMart Store (Port 5174) |
| **POS Cashier** | `cashier.utkal@odiamart.com` | `Password@123` | OdiaMart POS (Port 5175) |
| **Customer** | `customer@odiamart.com` | `Password@123` | OdiaMart Customer PWA (Port 5176) |
| **Delivery Rider** | `delivery@odiamart.com` | `Password@123` | OdiaMart Delivery PWA (Port 5177) |

---

## 🧪 Automated Testing

### Backend Tests
```bash
cd backend
php artisan test
```
*11 tests, 37 assertions passing: verifies API health, Sanctum authentication, store data isolation, role-based access, and supermarket approval workflows.*

### Frontend Tests
```bash
npm test
```
*Vitest unit tests passing for bilingual localization (`@odiamart/i18n`) and the API client (`@odiamart/api-client`).*

---

## 🛡️ Security & Business Rule Controls

1. **Strict Store Isolation (`EnsureStoreAccess` middleware):** Store owners and POS cashiers can only query and mutate data belonging to their assigned supermarket and branch. Attempting to query another store returns HTTP 403.
2. **Supermarket Verification Gate:** Only supermarkets marked as `verified` and `active` appear in `/api/v1/public/stores`. Unverified supermarkets (such as *Kalinga Mega Bazaar*) remain invisible to customer shopping apps until approved by Admin.
3. **Immutable Audit Ledger:** All verification events, setting changes, and logins are recorded in `audit_logs` with timestamps, actor IDs, and IP addresses.
4. **Idempotent Requests:** Mutating endpoints validate `Idempotency-Key` headers to protect against network retries or duplicate billing.
