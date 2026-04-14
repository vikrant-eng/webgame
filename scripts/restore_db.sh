#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SERVER_ENV_FILE="${ROOT_DIR}/game/server/.env"

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <backup-file>" >&2
  exit 1
fi

BACKUP_FILE="$1"

if [[ ! -f "${BACKUP_FILE}" ]]; then
  echo "Backup file not found: ${BACKUP_FILE}" >&2
  exit 1
fi

if [[ ! -f "${SERVER_ENV_FILE}" ]]; then
  echo "Missing server env file: ${SERVER_ENV_FILE}" >&2
  exit 1
fi

DATABASE_URL="$(
  set -a
  # shellcheck disable=SC1090
  source "${SERVER_ENV_FILE}"
  set +a
  printf '%s' "${DATABASE_URL:-}"
)"

if [[ -z "${DATABASE_URL}" ]]; then
  echo "DATABASE_URL is not set in ${SERVER_ENV_FILE}" >&2
  exit 1
fi

readarray -t DB_PARTS < <(
  DATABASE_URL="${DATABASE_URL}" python3 - <<'PY'
from urllib.parse import urlparse
import os

parsed = urlparse(os.environ["DATABASE_URL"])
print(parsed.username or "")
print(parsed.password or "")
print((parsed.hostname or "127.0.0.1"))
print(parsed.port or 5432)
print((parsed.path or "/postgres").lstrip("/"))
PY
)

DB_USER="${DB_PARTS[0]}"
DB_PASSWORD="${DB_PARTS[1]}"
DB_HOST="${DB_PARTS[2]}"
DB_PORT="${DB_PARTS[3]}"
DB_NAME="${DB_PARTS[4]}"

echo "Restoring ${BACKUP_FILE} into ${DB_NAME}"

if command -v pg_restore >/dev/null 2>&1; then
  PGPASSWORD="${DB_PASSWORD}" dropdb \
    --if-exists \
    --host="${DB_HOST}" \
    --port="${DB_PORT}" \
    --username="${DB_USER}" \
    "${DB_NAME}"

  PGPASSWORD="${DB_PASSWORD}" createdb \
    --host="${DB_HOST}" \
    --port="${DB_PORT}" \
    --username="${DB_USER}" \
    "${DB_NAME}"

  PGPASSWORD="${DB_PASSWORD}" pg_restore \
    --host="${DB_HOST}" \
    --port="${DB_PORT}" \
    --username="${DB_USER}" \
    --dbname="${DB_NAME}" \
    --clean \
    --if-exists \
    "${BACKUP_FILE}"
else
  docker-compose -f "${ROOT_DIR}/docker-compose.yml" exec -T postgres sh -lc \
    "PGPASSWORD='${DB_PASSWORD}' dropdb --if-exists -U '${DB_USER}' '${DB_NAME}' && \
     PGPASSWORD='${DB_PASSWORD}' createdb -U '${DB_USER}' '${DB_NAME}' && \
     PGPASSWORD='${DB_PASSWORD}' pg_restore -U '${DB_USER}' -d '${DB_NAME}' --clean --if-exists" < "${BACKUP_FILE}"
fi

echo "Restore complete."
