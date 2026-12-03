#!/usr/bin/env bash
set -Eeuo pipefail

COMPOSE_FILE="docker-compose.production.yml"
BACKUP_DIR="/var/backups/rendezvous"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"

mkdir -p "$BACKUP_DIR"
docker compose --env-file .env.production -f "$COMPOSE_FILE" exec -T db \
  pg_dump -U "${POSTGRES_USER:-rendezvous}" -d "${POSTGRES_DB:-rendezvous}" \
  | gzip -9 > "$BACKUP_DIR/rendezvous-$TIMESTAMP.sql.gz"

find "$BACKUP_DIR" -type f -name 'rendezvous-*.sql.gz' -mtime +14 -delete
