#!/bin/sh
# Runs backup.sh now and then every BACKUP_INTERVAL_SECONDS (default 24h). A failed run is logged
# loudly and retried next interval; the container keeps running. Without S3_BUCKET it logs and
# exits 0, so a local `docker compose up` works without S3 (the service uses restart: on-failure,
# so it stays stopped).
set -u

if [ -z "${S3_BUCKET:-}" ]; then
  echo "backup: S3_BUCKET is not set, backups are disabled"
  exit 0
fi

while true; do
  backup.sh || echo "backup: FAILED (exit $?), retrying in ${BACKUP_INTERVAL_SECONDS:-86400}s" >&2
  sleep "${BACKUP_INTERVAL_SECONDS:-86400}"
done
