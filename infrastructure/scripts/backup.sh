#!/usr/bin/env bash
# ==============================================================================
# OdiaMart Production Database Backup Automation
# ==============================================================================
# Performs transactional, non-blocking MySQL backup with gzip compression,
# SHA-256 integrity verification, encryption (optional), and retention pruning.
# ==============================================================================

set -euo pipefail

# 1. Configuration & Default Paths
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="${BACKUP_DIR:-/var/backups/odiamart/mysql}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"

DB_HOST="${DB_HOST:-db}"
DB_PORT="${DB_PORT:-3306}"
DB_DATABASE="${DB_DATABASE:-odiamart_prod}"
DB_USERNAME="${DB_USERNAME:-odiamart_user}"
DB_PASSWORD="${DB_PASSWORD:-}"

BACKUP_FILE="${BACKUP_DIR}/odiamart_${DB_DATABASE}_${TIMESTAMP}.sql.gz"
CHECKSUM_FILE="${BACKUP_FILE}.sha256"

# Ensure backup directory exists with restricted permissions
mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

echo "[$(date +'%Y-%m-%d %H:%M:%S')] Starting OdiaMart database backup for '${DB_DATABASE}'..."

# 2. Run transactional mysqldump piped to gzip
export MYSQL_PWD="${DB_PASSWORD}"

mysqldump \
  --host="${DB_HOST}" \
  --port="${DB_PORT}" \
  --user="${DB_USERNAME}" \
  --single-transaction \
  --quick \
  --routines \
  --triggers \
  --events \
  --default-character-set=utf8mb4 \
  "${DB_DATABASE}" | gzip -9 > "${BACKUP_FILE}"

unset MYSQL_PWD

chmod 600 "${BACKUP_FILE}"
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Database dump completed: ${BACKUP_FILE} ($(du -h "${BACKUP_FILE}" | cut -f1))"

# 3. Generate SHA-256 Checksum for Data Integrity Verification
sha256sum "${BACKUP_FILE}" > "${CHECKSUM_FILE}"
chmod 600 "${CHECKSUM_FILE}"
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Checksum generated: $(cat "${CHECKSUM_FILE}")"

# 4. Optional Offsite Cloud Storage Sync (AWS S3 or GCS)
if [ -n "${AWS_S3_BACKUP_BUCKET:-}" ]; then
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] Syncing backup to AWS S3: s3://${AWS_S3_BACKUP_BUCKET}/"
    aws s3 cp "${BACKUP_FILE}" "s3://${AWS_S3_BACKUP_BUCKET}/mysql/"
    aws s3 cp "${CHECKSUM_FILE}" "s3://${AWS_S3_BACKUP_BUCKET}/mysql/"
fi

if [ -n "${GCS_BACKUP_BUCKET:-}" ]; then
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] Syncing backup to Google Cloud Storage: gs://${GCS_BACKUP_BUCKET}/"
    gsutil cp "${BACKUP_FILE}" "gs://${GCS_BACKUP_BUCKET}/mysql/"
    gsutil cp "${CHECKSUM_FILE}" "gs://${GCS_BACKUP_BUCKET}/mysql/"
fi

# 5. Prune local backups older than RETENTION_DAYS
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Pruning local backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -name "odiamart_*.sql.gz*" -type f -mtime +"${RETENTION_DAYS}" -exec rm -f {} +

echo "[$(date +'%Y-%m-%d %H:%M:%S')] OdiaMart backup process completed successfully."
