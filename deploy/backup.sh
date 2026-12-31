#!/bin/sh
# Dumps the database and uploads it to s3://$S3_BUCKET/backups/thera-<UTC timestamp>.sql.gz.
# Exits non-zero if the dump or the upload fails. The dump goes to a file first (plain SQL, gzipped
# by pg_dump), so a failed pg_dump never leaves a truncated object in the bucket.
# POSIX sh: the postgres alpine image has no bash, hence no `pipefail`; there are no pipes here.
set -eu

: "${S3_BUCKET:?S3_BUCKET must be set}"
export PGHOST="${PGHOST:-db}"
export PGUSER="${POSTGRES_USER:-postgres}"
export PGPASSWORD="${POSTGRES_PASSWORD:?POSTGRES_PASSWORD must be set}"
export PGDATABASE="${POSTGRES_DB:-thera}"
export AWS_DEFAULT_REGION="${S3_REGION:-us-east-1}"

dest="s3://$S3_BUCKET/backups/thera-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
tmp="$(mktemp)"
# INT/TERM must exit explicitly: a trap that only cleans up would let the script carry on.
trap 'rm -f "$tmp"' EXIT
trap 'exit 1' INT TERM

echo "backup: dumping $PGDATABASE from $PGHOST"
pg_dump --compress=gzip --file="$tmp"
gzip -t "$tmp"

echo "backup: uploading to $dest"
aws s3 cp --only-show-errors "$tmp" "$dest"
echo "backup: done ($dest)"
