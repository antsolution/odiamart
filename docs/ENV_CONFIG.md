# OdiaMart Environment Configuration

## Security Rules
1. Never commit `.env` files with production credentials or sensitive keys to Git.
2. Maintain `.env.example` files with safe, documented fallback placeholders.
3. Keep public API base URLs configurable per environment via `VITE_API_BASE_URL`.

---

## 1. Backend Environment (`backend/.env`)

| Variable | Description | Default / Dev Value |
| :--- | :--- | :--- |
| `APP_NAME` | Platform Name | `OdiaMart` |
| `APP_ENV` | Environment Type | `local` |
| `APP_KEY` | Laravel Encrypted Key | `base64:...` (Generated via `key:generate`) |
| `APP_DEBUG` | Debug mode | `true` |
| `APP_TIMEZONE` | Standard Local Display | `Asia/Kolkata` |
| `APP_URL` | Base Backend URL | `http://localhost:8000` |
| `DB_CONNECTION` | Database Driver | `mysql` (or `sqlite` for local test) |
| `DB_HOST` | Database Host | `127.0.0.1` (or `mysql` in Docker) |
| `DB_PORT` | Database Port | `3306` |
| `DB_DATABASE` | Database Name | `odiamart` |
| `DB_USERNAME` | Database User | `odiamart` |
| `DB_PASSWORD` | Database Password | `odiamart_secret` |
| `REDIS_HOST` | Redis Host | `127.0.0.1` (or `redis` in Docker) |
| `REDIS_PORT` | Redis Port | `6379` |
| `SANCTUM_STATEFUL_DOMAINS` | Allowed SPA Origins | `localhost:5173,localhost:5174,localhost:5175,localhost:5176,localhost:5177` |

---

## 2. Frontend Environments (`frontend/*/.env`)

All five frontend applications share a standardized variable structure:

| App | Location | `VITE_API_BASE_URL` | Default Port |
| :--- | :--- | :--- | :--- |
| **Admin** | `frontend/admin/.env` | `http://localhost:8000/api/v1` | `5173` |
| **Store** | `frontend/store/.env` | `http://localhost:8000/api/v1` | `5174` |
| **POS** | `frontend/pos/.env` | `http://localhost:8000/api/v1` | `5175` |
| **Customer** | `frontend/customer/.env` | `http://localhost:8000/api/v1` | `5176` |
| **Delivery** | `frontend/delivery/.env` | `http://localhost:8000/api/v1` | `5177` |
