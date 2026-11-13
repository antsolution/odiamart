# OdiaMart — Multi-Supermarket Grocery Marketplace with Quick Delivery

**OdiaMart** is an Odisha-focused online grocery marketplace platform connecting local supermarkets with customers and delivery partners, engineered for rapid **20–45 minute delivery** with strict supermarket tenant isolation and immutable inventory tracking.

---

## 🏛️ Exact Project Structure

```
odiamart/
  backend/                     # Laravel 13 Modular REST API (/api/v1)
  frontend/                    # The 5 Frontend Applications (Vite + React + TS)
    admin/                     # OdiaMart Admin (Marketplace Administration)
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
| **OdiaMart Admin** | React + TS + Vite | `http://localhost:5173` | Marketplace Operations & Supermarket Verification |
| **OdiaMart Store** | React + TS + Vite | `http://localhost:5174` | Supermarket Owner & Branch Management |
| **OdiaMart POS** | React + Dexie.js + Vite | `http://localhost:5175` | In-store Cashier Terminal & Barcode Scanner |
| **OdiaMart Customer** | React PWA + Vite | `http://localhost:5176` | Location-Aware Grocery Shopping (20–45 Mins SLA) |
| **OdiaMart Delivery** | React PWA + Vite | `http://localhost:5177` | Rider Partner Console & OTP Delivery Handover |

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** v20+ or v24+ & **pnpm** v10+ or v12+ (`npm install -g pnpm`)
- **PHP 8.3+** & **Composer 2.x**
- **Docker & Docker Compose** (Optional for containerized MySQL & Redis)

### 2. Frontend Monorepo Setup (pnpm)
```bash
# In the repository root:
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

### 4. Docker Infrastructure
```bash
# Start MySQL Community Server, Redis, PHP-FPM and Nginx with health checks:
docker compose up -d --build

# Verify container health:
docker compose ps
```

---

## 🔐 Pre-seeded Test Accounts

| Role | Email | Password | Assigned Portal |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@odiamart.com` | `Password@123` | OdiaMart Admin (`:5173`) |
| **Store Owner** | `owner.utkal@odiamart.com` | `Password@123` | OdiaMart Store (`:5174`) |
| **POS Cashier** | `cashier.utkal@odiamart.com` | `Password@123` | OdiaMart POS (`:5175`) |
| **Customer** | `customer@odiamart.com` | `Password@123` | OdiaMart Customer PWA (`:5176`) |
| **Delivery Rider** | `delivery@odiamart.com` | `Password@123` | OdiaMart Delivery PWA (`:5177`) |

---

## 🧪 Automated Testing

```bash
# Backend Feature & Unit Tests (11 passed, 37 assertions)
cd backend && php artisan test

# Frontend Unit Tests (Vitest across shared packages)
pnpm test
```
