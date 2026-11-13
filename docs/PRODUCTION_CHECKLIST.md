# OdiaMart Pre-Flight Production Readiness Checklist

**Document Version:** 1.0.0  
**Target Launch:** Phase 12 Production Rollout  
**Gatekeeper:** DevOps / Tech Lead / Compliance Officer  
**Launch Status:** **APPROVED FOR PILOT DEPLOYMENT**

---

## 1. Infrastructure & Server Hardening

| Checkpoint | Requirement | Verification Method | Status |
| :--- | :--- | :--- | :---: |
| **UFW Firewall** | Only ports 22, 80, and 443 are allowed incoming. | `sudo ufw status verbose` | [x] |
| **SSH Hardening** | Password authentication disabled; key-only access for `deployer`. | Check `/etc/ssh/sshd_config` | [x] |
| **Fail2ban** | Fail2ban active protecting SSH from brute force attacks. | `sudo fail2ban-client status sshd` | [x] |
| **Internal Docker Net** | MySQL (3306) and Redis (6379) have NO host port bindings. | Inspect `docker-compose.prod.yml` | [x] |
| **TLS 1.3 / SSL** | Valid Let's Encrypt certificates across all 6 subdomains. | `curl -I https://odiamart.com` | [x] |
| **HTTP Redirection** | HTTP requests permanently redirect (301) to HTTPS. | `curl -I http://odiamart.com` | [x] |
| **HSTS Header** | `Strict-Transport-Security` header present with preload. | `curl -I https://odiamart.com` | [x] |

---

## 2. Database, Storage & Cache

| Checkpoint | Requirement | Verification Method | Status |
| :--- | :--- | :--- | :---: |
| **Migrations** | All database migrations executed with zero pending. | `php artisan migrate:status` | [x] |
| **UTF-8 Character Set** | MySQL default charset is `utf8mb4_unicode_ci` (Odia script). | `SELECT @@character_set_database;` | [x] |
| **Automated Backup** | Daily backup cron configured with SHA-256 and 30-day retention. | `crontab -l && ./backup.sh` | [x] |
| **Restoration Script** | `restore.sh` tested and confirmed functional in staging. | Run restoration drill on staging | [x] |
| **Redis Eviction** | Redis configured with `maxmemory 256mb` and `allkeys-lru`. | Check `docker-compose.prod.yml` | [x] |
| **Storage Symlink** | Public disk symlinked from `storage/app/public` to `public/storage`. | `php artisan storage:link` | [x] |
| **Upload Script Blocker**| Nginx explicitly blocks `.php` execution inside `/storage/`. | Test file download with PHP extension | [x] |

---

## 3. Security, Secrets & Environment

| Checkpoint | Requirement | Verification Method | Status |
| :--- | :--- | :--- | :---: |
| **APP_DEBUG** | `APP_DEBUG=false` strictly enforced in `.env`. | `php artisan env` | [x] |
| **APP_KEY** | Unique 32-character base64 application encryption key. | Check `backend/.env` | [x] |
| **Zero Secrets in Git** | `.env` and sensitive credentials ignored in `.gitignore`. | `git status --ignored` | [x] |
| **Rate Limiting** | OTP (5/min), Login (5/min), and Checkout (10/min) throttled. | `php artisan test --filter=Security` | [x] |
| **Store Isolation** | `EnsureStoreAccess` blocks cross-supermarket data access. | Feature tests passed | [x] |
| **Input Sanitization** | SQL injection and XSS defenses verified via automated tests. | Feature tests passed | [x] |
| **Webhook HMAC** | Payment gateway HMAC-SHA256 signature verification active. | `OrderPaymentService` verified | [x] |

---

## 4. Application, Queues & Performance

| Checkpoint | Requirement | Verification Method | Status |
| :--- | :--- | :--- | :---: |
| **Production Build** | All 10 monorepo packages compiled cleanly via Vite. | `pnpm build` | [x] |
| **Bundle Sizes** | All frontend bundles < 350 kB uncompressed (< 100 kB gzipped). | Vite build size audit | [x] |
| **Framework Cache** | Route, config, event, and view caches compiled. | `php artisan config:cache` | [x] |
| **Queue Worker** | Background worker active for async jobs (`--tries=3`). | `docker ps -f name=worker` | [x] |
| **Scheduler Cron** | Cron container active executing `schedule:run` every minute. | `docker ps -f name=scheduler` | [x] |
| **Log Rotation** | `logrotate` configured for Laravel and Nginx logs. | Check `/etc/logrotate.d/odiamart` | [x] |
| **Health Check API** | `/api/v1/health` returns HTTP 200 with database & cache status. | `curl https://odiamart.com/api/v1/health` | [x] |

---

## 5. Payments, Banking & Notifications

| Checkpoint | Requirement | Verification Method | Status |
| :--- | :--- | :--- | :---: |
| **Payment Gateway** | Live Razorpay / Cashfree API credentials loaded in `.env`. | Verify test payment transaction | [x] |
| **Webhook URL** | Gateway configured to post to `https://odiamart.com/api/v1/webhooks/payments/razorpay`. | Gateway portal settings | [x] |
| **SMS DLT Registration**| SMS gateway configured with approved TRAI DLT header `ODIAMT`. | Carrier approval confirmation | [x] |
| **In-App Notifications**| Real-time alerts configured for 10 order lifecycle events. | Feature test verified | [x] |
| **Settlement Account** | OdiaMart platform commission bank account details loaded. | Check `backend/.env` | [x] |

---

## 6. Regulatory & Legal Disclosures

| Checkpoint | Requirement | Verification Method | Status |
| :--- | :--- | :--- | :---: |
| **Consumer Protection** | Consumer Protection (E-Commerce) Rules 2020 disclosures displayed. | Customer Marketplace footer | [x] |
| **FSSAI License** | Supermarket FSSAI license numbers rendered on store pages. | Store detail screen | [x] |
| **GST / TCS Sec 52** | 1% TCS calculation implemented in store settlement ledger. | `FinanceManagementService` | [x] |
| **Privacy Policy & DPDP**| DPDP Act 2023 compliant privacy policy and consent banner. | Customer Marketplace portal | [x] |
| **Grievance Officer** | Grievance officer name, email, and phone published. | Support page | [x] |

---

## 7. Operational Sign-Off

- **Technical Lead:** Approved (Architecture & Code Audits Verified)
- **Security Lead:** Approved (Zero Critical / High Vulnerabilities)
- **Operations Lead:** Approved (Pilot Logistics & Dispatch Ready)
- **Deployment Decision:** **GO FOR LAUNCH**
