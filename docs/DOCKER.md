# OdiaMart Docker Infrastructure Guide

OdiaMart provides a complete containerized local environment using Docker Compose:

- **MySQL 8.0 Community Server**: Port `3306` with integrated health checks.
- **Redis 7 Alpine**: Port `6379` for queues and cache with integrated health checks.
- **PHP 8.3-FPM API**: Custom Alpine build with `pdo_mysql`, `redis`, `bcmath`, `zip`, `intl`.
- **Nginx**: Port `8000` for FastCGI proxying, gzip compression, and health verification.

---

## 1. Starting Services with Docker Compose

```bash
# Build and start all containers in background
docker compose up -d --build

# Check health and container status
docker compose ps
```

Expected healthy output:
```
NAME             IMAGE          COMMAND                  SERVICE   STATUS                    PORTS
odiamart-mysql   mysql:8.0      "docker-entrypoint.s…"   mysql     Up (healthy)              0.0.0.0:3306->3306/tcp
odiamart-redis   redis:7-alpine "docker-entrypoint.s…"   redis     Up (healthy)              0.0.0.0:6379->6379/tcp
odiamart-api     (custom build) "php-fpm"                api       Up (healthy)              9000/tcp
odiamart-nginx   nginx:alpine   "/docker-entrypoint.…"   nginx     Up (healthy)              0.0.0.0:8000->80/tcp
```

---

## 2. Docker Healthcheck Specifications

### MySQL Container Healthcheck:
```yaml
healthcheck:
  test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-u", "root", "-proot_secret"]
  interval: 5s
  timeout: 5s
  retries: 10
  start_period: 15s
```

### Redis Container Healthcheck:
```yaml
healthcheck:
  test: ["CMD", "redis-cli", "ping"]
  interval: 5s
  timeout: 3s
  retries: 5
  start_period: 5s
```

### Nginx Healthcheck:
```yaml
healthcheck:
  test: ["CMD", "wget", "-qO-", "http://localhost/api/v1/health"]
  interval: 10s
  timeout: 5s
  retries: 5
  start_period: 10s
```

---

## 3. Useful Docker Commands

```bash
# View live API and Nginx logs
docker compose logs -f api nginx

# Execute artisan commands inside the container
docker compose exec api php artisan migrate:fresh --seed

# Stop all containers
docker compose down
```
