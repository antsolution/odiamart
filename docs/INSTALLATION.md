# OdiaMart Installation & Setup Guide

## 1. System Prerequisites

Ensure you have the following installed on your machine:
- **Node.js**: v20+ or v24+
- **pnpm**: v10+ or v12+ (`npm install -g pnpm`)
- **PHP**: 8.3+ with extensions: `pdo_mysql`, `pdo_sqlite`, `bcmath`, `curl`, `intl`, `mbstring`, `openssl`, `zip`
- **Composer**: 2.x
- **Docker & Docker Compose**: (Optional for local MySQL & Redis)

---

## 2. Monorepo Installation

Clone the repository and install all frontend workspaces:

```bash
# In the root repository directory:
pnpm install
```

---

## 3. Backend Setup (Laravel)

```bash
cd backend

# Copy environment file
cp .env.example .env

# Generate application key
php artisan key:generate

# Run database migrations and realistic Odisha supermarket seeders
php artisan migrate:fresh --seed

# Start the Laravel REST API server
php artisan serve --port=8000
```

The API will be operational at `http://localhost:8000/api/v1`.
Verify with:
```bash
curl http://localhost:8000/api/v1/health
```

---

## 4. Starting the 5 Frontend Applications

You can start each application independently using pnpm workspace filters:

```bash
# 1. OdiaMart Admin (Port 5173)
pnpm dev:admin

# 2. OdiaMart Store (Port 5174)
pnpm dev:store

# 3. OdiaMart POS (Port 5175)
pnpm dev:pos

# 4. OdiaMart Customer PWA (Port 5176)
pnpm dev:customer

# 5. OdiaMart Delivery PWA (Port 5177)
pnpm dev:delivery
```

---

## 5. Running Automated Tests

### Backend Feature & Unit Tests:
```bash
cd backend
php artisan test
```

### Frontend Tests (Vitest across shared packages):
```bash
pnpm test
```
