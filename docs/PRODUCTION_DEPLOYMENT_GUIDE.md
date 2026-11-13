# OdiaMart Production Deployment Guide

**Target OS:** Ubuntu 22.04 LTS / 24.04 LTS (x86_64)  
**Minimum Hardware:** 4 vCPU, 8 GB RAM, 80 GB NVMe SSD  
**Recommended VPS Providers:** AWS EC2 (`t4g.xlarge` or `c6i.xlarge` in `ap-south-1` Mumbai), DigitalOcean, Linode, or Hetzner  
**Application Stack:** Docker Compose Multi-Container (Nginx Reverse Proxy, PHP 8.3-FPM, MySQL 8.0, Redis 7.2)

---

## 1. Initial Server Hardening & Prerequisites

Log in to your fresh Ubuntu server as `root` via SSH:

```bash
ssh root@YOUR_SERVER_IP
```

### 1.1 System Update & Package Installation
```bash
apt update && apt upgrade -y
apt install -y curl wget git unzip htop ufw fail2ban certbot python3-certbot-nginx
```

### 1.2 Create Deployer User & Grant Sudo
```bash
adduser deployer
usermod -aG sudo deployer
# Copy authorized SSH keys from root
mkdir -p /home/deployer/.ssh
cp /root/.ssh/authorized_keys /home/deployer/.ssh/
chown -R deployer:deployer /home/deployer/.ssh
chmod 700 /home/deployer/.ssh
chmod 600 /home/deployer/.ssh/authorized_keys
```

### 1.3 UFW Firewall Configuration
Enforce strict firewall rules. **Never expose MySQL (3306) or Redis (6379)**:
```bash
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp     # SSH
ufw allow 80/tcp     # HTTP (Certbot & Redirection)
ufw allow 443/tcp    # HTTPS (Encrypted Traffic)
ufw enable
```

### 1.4 Install Docker Engine & Docker Compose
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
usermod -aG docker deployer
systemctl enable docker
systemctl start docker
```

---

## 2. DNS Configuration

Point the following DNS **A Records** to your server's public IP address at your domain registrar:

| Domain / Subdomain | Type | Target IP | Application |
| :--- | :--- | :--- | :--- |
| `odiamart.com` | A | `YOUR_SERVER_IP` | Customer Grocery Marketplace PWA |
| `www.odiamart.com` | A | `YOUR_SERVER_IP` | Redirect to `odiamart.com` |
| `admin.odiamart.com` | A | `YOUR_SERVER_IP` | Supermarket Marketplace Admin Panel |
| `store.odiamart.com` | A | `YOUR_SERVER_IP` | Supermarket Merchant Store Portal |
| `pos.odiamart.com` | A | `YOUR_SERVER_IP` | Cashier Offline-First Point of Sale |
| `rider.odiamart.com` | A | `YOUR_SERVER_IP` | Delivery Partner Rider App |

Allow DNS records to propagate (verify with `dig odiamart.com +short`).

---

## 3. Provisioning SSL Certificates (Let's Encrypt)

Run Certbot standalone to generate the wildcard/multi-domain certificates before starting Nginx:

```bash
certbot certonly --standalone \
  -d odiamart.com \
  -d www.odiamart.com \
  -d admin.odiamart.com \
  -d store.odiamart.com \
  -d pos.odiamart.com \
  -d rider.odiamart.com \
  --email support@odiamart.com \
  --agree-tos \
  --no-eff-email
```

Certificates will be written to:
`/etc/letsencrypt/live/odiamart.com/fullchain.pem`  
`/etc/letsencrypt/live/odiamart.com/privkey.pem`

---

## 4. Codebase Deployment

Switch to user `deployer` and clone the repository:

```bash
su - deployer
git clone https://github.com/your-org/OdiaMart.git /home/deployer/OdiaMart
cd /home/deployer/OdiaMart
```

### 4.1 Install Node.js, pnpm, and Build Frontend Bundles
```bash
# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pnpm

# Install monorepo dependencies and compile production builds
pnpm install --frozen-lockfile
pnpm build
```

Verify that all `dist/` directories exist:
- `frontend/customer/dist`
- `frontend/admin/dist`
- `frontend/store/dist`
- `frontend/pos/dist`
- `frontend/delivery/dist`

---

## 5. Backend Configuration & Environment Secrets

### 5.1 Create Production `.env`
```bash
cp backend/.env.production.example backend/.env
```

Edit `backend/.env` with your secure credentials:
```bash
nano backend/.env
```
Ensure you provide:
- `APP_KEY`: Generate via `docker run --rm -v $(pwd)/backend:/var/www/backend php:8.3-cli php -r "echo 'base64:'.base64_encode(random_bytes(32)).PHP_EOL;"`
- `DB_PASSWORD`: Strong 32-character random string.
- `DB_ROOT_PASSWORD`: Strong 32-character random string.
- `REDIS_PASSWORD`: Strong 32-character random string.
- Live Payment & SMS credentials (Razorpay, Fast2SMS DLT).

---

## 6. Docker Container Orchestration

### 6.1 Start Containers
```bash
cd /home/deployer/OdiaMart/infrastructure/docker

# Export database and redis passwords for docker-compose substitution
export DB_PASSWORD="YOUR_CHOSEN_DB_PASSWORD"
export DB_ROOT_PASSWORD="YOUR_CHOSEN_ROOT_PASSWORD"
export REDIS_PASSWORD="YOUR_CHOSEN_REDIS_PASSWORD"

docker compose -f docker-compose.prod.yml up -d --build
```

### 6.2 Check Container Status
```bash
docker compose -f docker-compose.prod.yml ps
```
All 6 services must display `Up`:
1. `odiamart-nginx-prod` (ports 80, 443)
2. `odiamart-api-prod`
3. `odiamart-mysql-prod` (internal only, NO host ports)
4. `odiamart-redis-prod` (internal only, NO host ports)
5. `odiamart-worker-prod`
6. `odiamart-scheduler-prod`

---

## 7. Database Initialization & Optimization

Execute database migrations and seed baseline platform roles, master catalogue categories, and GST tax rules:

```bash
# Run database migrations
docker exec -it odiamart-api-prod php artisan migrate --force

# Seed RBAC, Master Catalogue & Initial Data
docker exec -it odiamart-api-prod php artisan db:seed --class=OdiaMartSeeder --force

# Create public storage symlink
docker exec -it odiamart-api-prod php artisan storage:link

# Compile configuration, routes, and events for maximum production speed
docker exec -it odiamart-api-prod php artisan config:cache
docker exec -it odiamart-api-prod php artisan route:cache
docker exec -it odiamart-api-prod php artisan event:cache
docker exec -it odiamart-api-prod php artisan view:cache
```

---

## 8. Verification & Smoke Testing

Test the production deployment from your local terminal:

```bash
# 1. Verify API Health Endpoint
curl -i https://odiamart.com/api/v1/health

# Expected response:
# HTTP/2 200
# {"status":"healthy","platform":"OdiaMart API","services":{"database":{"status":"connected"},"cache":{"status":"connected"}}}

# 2. Verify Security Headers
curl -I https://odiamart.com | grep -E "Strict-Transport-Security|X-Frame-Options|X-Content-Type-Options"

# 3. Verify Customer PWA Serves HTML
curl -s https://odiamart.com | grep "<title>"

# 4. Verify Admin Dashboard Serves HTML
curl -s https://admin.odiamart.com | grep "<title>"

# 5. Verify POS Serves Offline Service Worker
curl -s https://pos.odiamart.com/manifest.json | grep "OdiaMart"
```

---

## 9. Automated Backup & Log Rotation Setup

### 9.1 Configure Daily Automated Backup Cron
Add the backup job to user `deployer`'s crontab:
```bash
crontab -e
```
Add:
```cron
# Run daily database backup at 02:00 AM IST
0 2 * * * /home/deployer/OdiaMart/infrastructure/scripts/backup.sh >> /var/log/odiamart_backup.log 2>&1
```

### 9.2 Configure Logrotate
Install the logrotate configuration:
```bash
sudo cp /home/deployer/OdiaMart/infrastructure/logrotate/odiamart.conf /etc/logrotate.d/odiamart
sudo chmod 644 /etc/logrotate.d/odiamart
sudo logrotate -d /etc/logrotate.d/odiamart
```

---

## 10. Rolling Update & Deployment Pipeline

When deploying updates to production:

```bash
cd /home/deployer/OdiaMart
git pull origin main

# Build frontend packages
pnpm install --frozen-lockfile
pnpm build

# Run any pending migrations
docker exec -it odiamart-api-prod php artisan migrate --force

# Clear and re-cache framework config
docker exec -it odiamart-api-prod php artisan optimize:clear
docker exec -it odiamart-api-prod php artisan config:cache
docker exec -it odiamart-api-prod php artisan route:cache

# Restart queue worker to pick up new code
docker restart odiamart-worker-prod
```
