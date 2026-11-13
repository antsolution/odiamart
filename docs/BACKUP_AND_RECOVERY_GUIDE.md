# OdiaMart Disaster Recovery, Backup & Restoration Guide

**Document Version:** 1.0.0  
**Target Database:** MySQL 8.0 Enterprise Container (`odiamart_prod`)  
**Storage Architecture:** Local Encrypted Volume + Offsite AWS S3 / GCS Cloud Storage  
**Compliance Target:** RPO $\le 1\text{ hour}$, RTO $\le 30\text{ minutes}$

---

## 1. Disaster Recovery Objectives

In an e-commerce grocery marketplace managing real-time inventory, in-flight deliveries, and customer payments, data loss and downtime directly impact financial settlements and merchant trust.

| Metric | Target SLA | Strategy to Achieve SLA |
| :--- | :--- | :--- |
| **Recovery Point Objective (RPO)** | **$\le 1\text{ hour}$** | Daily full compressed backups at 02:00 IST + hourly binary log archival / transaction logs. |
| **Recovery Time Objective (RTO)** | **$\le 30\text{ minutes}$** | Containerized restoration automation via `infrastructure/scripts/restore.sh`. Pre-tested recovery scripts. |
| **Integrity Assurance** | **100% Cryptographic Verification** | Automated SHA-256 checksum generation and validation before database re-import. |
| **Backup Retention** | **30 Days Local, 365 Days Glacier** | Automatic local pruning older than 30 days; monthly snapshots transitioned to AWS S3 Glacier. |

---

## 2. Backup Architecture & Automation

Automated backups are managed by `infrastructure/scripts/backup.sh`.

### 2.1 Key Characteristics
1. **Zero Downtime (`--single-transaction`):** Backups utilize InnoDB MVCC snapshot isolation. Customers and cashiers can browse, checkout, and process POS transactions during backups without locking tables.
2. **Comprehensive Metadata:** Backups include stored routines, triggers, events, and utf8mb4 multi-language character mappings (preserving Odia script `ଓଡ଼ିଆ`).
3. **Data Compression:** Output is compressed using `gzip -9`, achieving an 80–85% reduction in disk storage.
4. **Integrity Checksums:** Every backup archive generates an accompanying `.sha256` checksum file.
5. **Offsite Cloud Replication:** Automatically syncs to AWS S3 or GCS bucket if credentials are set.

### 2.2 Cron Configuration
Configured on the host server crontab:
```cron
# Execute daily at 02:00 AM IST (low marketplace traffic window)
0 2 * * * /home/deployer/OdiaMart/infrastructure/scripts/backup.sh >> /var/log/odiamart_backup.log 2>&1
```

---

## 3. Database Restoration Runbook

Database restoration is governed by `infrastructure/scripts/restore.sh`.

### 3.1 Step 1: Locate and Validate the Target Backup
List existing backups and identify the required recovery point:
```bash
ls -lh /var/backups/odiamart/mysql/
```
Example backup file:
`/var/backups/odiamart/mysql/odiamart_odiamart_prod_20261113_020000.sql.gz`

### 3.2 Step 2: Verify Cryptographic Integrity
Verify the SHA-256 hash before executing restoration:
```bash
cd /var/backups/odiamart/mysql
sha256sum -c odiamart_odiamart_prod_20261113_020000.sql.gz.sha256
```
Must output:
```text
odiamart_odiamart_prod_20261113_020000.sql.gz: OK
```

### 3.3 Step 3: Run the Restoration Script
Execute the restoration script:
```bash
/home/deployer/OdiaMart/infrastructure/scripts/restore.sh /var/backups/odiamart/mysql/odiamart_odiamart_prod_20261113_020000.sql.gz
```

The script enforces strict guards:
1. **Safety Pre-Restoration Snapshot:** Before altering the database, a snapshot of the current state is automatically dumped to `/tmp/pre_restore_snapshot_TIMESTAMP.sql.gz`.
2. **Explicit Confirmation Prompt:** Prompts the operator:
   ```text
   CAUTION: This operation will OVERWRITE ALL DATA in database: 'odiamart_prod'
   Type 'YES_RESTORE_ODIAMART' to continue:
   ```
3. **Atomic Decompression & Import:** Pipes the gzip archive into `mysql` on the internal network.
4. **Migration Verification:** Automatically invokes `php artisan migrate:status` inside the API container to verify table consistency.

---

## 4. Disaster Recovery Scenarios & Playbooks

### Scenario A: Accidental Data Corruption or Erroneous Migration
- **Trigger:** An accidental batch update or corrupted migration modified tables.
- **Action:**
  1. Place platform in maintenance mode: `docker exec odiamart-api-prod php artisan down --secret="odiamart-admin-bypass"`
  2. Execute `restore.sh` pointing to the latest clean backup.
  3. Verify data integrity in admin dashboard.
  4. Bring application back online: `docker exec odiamart-api-prod php artisan up`
- **Estimated Downtime:** 10–15 minutes.

### Scenario B: Complete VPS Hardware Failure or Data Center Outage
- **Trigger:** Cloud provider instance destroyed or hardware failure.
- **Action:**
  1. Provision a new Ubuntu VPS instance in an alternate zone (e.g. AWS `ap-south-1b`).
  2. Run Section 1–4 of `PRODUCTION_DEPLOYMENT_GUIDE.md`.
  3. Download the latest backup from offsite S3/GCS:
     ```bash
     aws s3 cp s3://odiamart-production-assets/mysql/odiamart_latest.sql.gz /var/backups/odiamart/mysql/
     aws s3 cp s3://odiamart-production-assets/mysql/odiamart_latest.sql.gz.sha256 /var/backups/odiamart/mysql/
     ```
  4. Run `restore.sh /var/backups/odiamart/mysql/odiamart_latest.sql.gz`.
  5. Update DNS A records to point `odiamart.com` to the new VPS IP.
- **Estimated Recovery Time:** 20–25 minutes.

---

## 5. Routine Restoration Drills

To guarantee the reliability of disaster recovery plans, the engineering team must conduct quarterly restoration drills:

1. **Schedule:** Every 90 days on a staging/sandbox server.
2. **Procedure:** Download a random backup from the past 30 days, restore it to an isolated staging database, and run the automated test suite (`php artisan test`).
3. **Verification Checklist:**
   - [ ] Checksum verification passes.
   - [ ] All 124 backend tests pass against restored database.
   - [ ] Order status histories and financial ledgers retain zero balance errors.
   - [ ] Bilingual text (Odia script) renders cleanly without encoding corruption.
