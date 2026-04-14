#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SERVER_ENV_FILE="${ROOT_DIR}/game/server/.env"
BACKUP_DIR="${ROOT_DIR}/backups"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"

if [[ ! -f "${SERVER_ENV_FILE}" ]]; then
  echo "Missing server env file: ${SERVER_ENV_FILE}" >&2
  exit 1
fi

mkdir -p "${BACKUP_DIR}"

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
OUTPUT_FILE="${1:-${BACKUP_DIR}/webgame_${TIMESTAMP}.dump}"

echo "Writing backup to ${OUTPUT_FILE}"

if command -v pg_dump >/dev/null 2>&1; then
  PGPASSWORD="${DB_PASSWORD}" pg_dump \
    --host="${DB_HOST}" \
    --port="${DB_PORT}" \
    --username="${DB_USER}" \
    --dbname="${DB_NAME}" \
    --format=custom \
    --file="${OUTPUT_FILE}"
else
  docker-compose -f "${ROOT_DIR}/docker-compose.yml" exec -T postgres sh -lc \
    "PGPASSWORD='${DB_PASSWORD}' pg_dump -U '${DB_USER}' -d '${DB_NAME}' -F c" > "${OUTPUT_FILE}"
fi

echo "Backup complete."
