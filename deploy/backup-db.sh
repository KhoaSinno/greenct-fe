#!/usr/bin/env bash
# Nightly PostgreSQL backup to Cloudflare R2 private prefix `backups/`
# Cron example (02:30 daily):
#   30 2 * * * /path/to/greenvn/deploy/backup-db.sh >> /var/log/ctge-backup.log 2>&1

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="${SCRIPT_DIR}/../.env"

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

DATE_TAG="$(date +%Y-%m-%d_%H%M%S)"
TMP_FILE="/tmp/ctge-db-${DATE_TAG}.sql.gz"
PG_CONTAINER="${PG_CONTAINER:-ctge-postgres}"
PG_USER="${POSTGRES_USER:-postgres}"
PG_DB="${POSTGRES_DB:-cantho_green_expo}"

echo "[$(date -Iseconds)] Starting PostgreSQL backup for ${PG_DB}..."
docker exec "$PG_CONTAINER" pg_dump -U "$PG_USER" "$PG_DB" | gzip -9 > "$TMP_FILE"

if [[ -n "${R2_BUCKET_NAME:-}" && -n "${R2_ENDPOINT:-}" && -n "${R2_ACCESS_KEY_ID:-}" && -n "${R2_SECRET_ACCESS_KEY:-}" ]]; then
  AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" \
  AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
  aws s3 cp "$TMP_FILE" "s3://${R2_BUCKET_NAME}/backups/db-${DATE_TAG}.sql.gz" \
    --endpoint-url "$R2_ENDPOINT" \
    --region auto
  echo "[$(date -Iseconds)] Uploaded backup to R2: backups/db-${DATE_TAG}.sql.gz"
  rm -f "$TMP_FILE"
else
  LOCAL_BACKUP_DIR="${SCRIPT_DIR}/backups"
  mkdir -p "$LOCAL_BACKUP_DIR"
  mv "$TMP_FILE" "${LOCAL_BACKUP_DIR}/db-${DATE_TAG}.sql.gz"
  find "$LOCAL_BACKUP_DIR" -name "db-*.sql.gz" -mtime +30 -delete
  echo "[$(date -Iseconds)] Saved local backup: ${LOCAL_BACKUP_DIR}/db-${DATE_TAG}.sql.gz"
fi
