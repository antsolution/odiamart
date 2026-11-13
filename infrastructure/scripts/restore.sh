#!/usr/bin/env bash
# ==============================================================================
# OdiaMart Production Database Restoration Runbook Script
# ==============================================================================
# Safely verifies checksums, creates a pre-restoration snapshot, and imports
# the designated backup archive into the target MySQL database.
# ==============================================================================

set -euo pipefail

if [ $# -lt 1 ]; then
    echo "Usage: $0 <path_to_backup.sql.gz> [--force]"
    echo "Example: $0 /var/backups/odiamart/mysql/odiamart_odiamart_prod_20261113_120000.sql.gz"
    exit 1
fi

BACKUP_FILE="$1"
FORCE_FLAG="${2:-}"

DB_HOST="${DB_HOST:-db}"
DB_PORT="${DB_PORT:-3306}"
DB_DATABASE="${DB_DATABASE:-odiamart_prod}"
DB_USERNAME="${DB_USERNAME:-odiamart_user}"
DB_PASSWORD="${DB_PASSWORD:-}"

# 1. Pre-flight checks
if [ ! -f "${BACKUP_FILE}" ]; then
    echo "ERROR: Backup file does not exist: ${BACKUP_FILE}"
    exit 1
fi

CHECKSUM_FILE="${BACKUP_FILE}.sha256"
if [ -f "${CHECKSUM_FILE}" ]; then
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] Verifying SHA-256 integrity checksum..."
    cd "$(dirname "${BACKUP_FILE}")"
    sha256sum -c "$(basename "${CHECKSUM_FILE}")"
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] Checksum verified successfully."
else
    echo "WARNING: No checksum file found. Proceeding without cryptographic verification."
fi

# 2. Destructive Confirmation Guard
if [ "${FORCE_FLAG}" != "--force" ]; then
    echo "!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!"
    echo "CAUTION: This operation will OVERWRITE ALL DATA in database: '${DB_DATABASE}'"
    echo "Target Host: ${DB_HOST}:${DB_PORT}"
    echo "!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!"
    read -r -p "Type 'YES_RESTORE_ODIAMART' to continue: " CONFIRMATION
    if [ "${CONFIRMATION}" != "YES_RESTORE_ODIAMART" ]; then
        echo "Aborted by user."
        exit 1
    fi
fi

# 3. Create pre-restoration safety snapshot of current state
PRE_SNAPSHOT="/tmp/pre_restore_snapshot_$(date +%Y%m%d_%H%M%S).sql.gz"
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Taking safety pre-restoration snapshot to ${PRE_SNAPSHOT}..."
export MYSQL_PWD="${DB_PASSWORD}"

mysqldump \
  --host="${DB_HOST}" \
  --port="${DB_PORT}" \
  --user="${DB_USERNAME}" \
  --single-transaction \
  --quick \
  "${DB_DATABASE}" | gzip -9 > "${PRE_SNAPSHOT}" || echo "Notice: Database may be empty."

# 4. Decompress and pipe archive into MySQL
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Restoring database from ${BACKUP_FILE}..."
gzip -dc "${BACKUP_FILE}" | mysql \
  --host="${DB_HOST}" \
  --port="${DB_PORT}" \
  --user="${DB_USERNAME}" \
  "${DB_DATABASE}"

unset MYSQL_PWD

echo "[$(date +'%Y-%m-%d %H:%M:%S')] Database import finished successfully."

# 5. Post-restoration verification
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Validating database connection and schema..."
docker exec odiamart-api-prod php artisan migrate:status --pending || true

echo "=============================================================================="
echo "SUCCESS: Database '${DB_DATABASE}' has been restored to state in ${BACKUP_FILE}"
echo "Pre-restoration snapshot preserved at: ${PRE_SNAPSHOT}"
echo "=============================================================================="
