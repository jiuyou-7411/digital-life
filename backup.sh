#!/usr/bin/env bash
# digital-life 全量备份：PostgreSQL 逻辑备份 + SQLite 一致性快照 + 配置归档
# 用法：/opt/digital-life/backup.sh
set -euo pipefail

TS="$(date -u +%Y%m%d-%H%M%S)"
DEST="/opt/digital-life/backups"
STAGE="$DEST/stage-$TS"
KEEP=14
DB_NAME="${DB_NAME:-new_api}"
PGDB="${PGDB:-$DB_NAME}"
SQLITE_SRC="/opt/digital-life/canvas-app/data/infinite-canvas.db"
ARCHIVE="$DEST/digital-life-$TS.tar.gz"

mkdir -p "$DEST" "$STAGE"
trap 'rm -rf "$STAGE"' EXIT

echo "[1/6] pg_dump $PGDB"
su - postgres -c "pg_dump -Fc -d $PGDB" > "$STAGE/new_api.dump"

echo "[2/6] sqlite snapshot"
python3 - "$STAGE" "$SQLITE_SRC" <<'PY'
import os, sqlite3, sys
stage, src = sys.argv[1], sys.argv[2]
dst = os.path.join(stage, "infinite-canvas.db")
s = sqlite3.connect(f"file:{src}?mode=ro", uri=True)
d = sqlite3.connect(dst)
s.backup(d)
d.close(); s.close()
print("   sqlite ok:", os.path.getsize(dst), "bytes")
PY

echo "[3/6] overlay data"
mkdir -p "$STAGE/overlay-data"
cp -a /opt/digital-life/overlay/data/. "$STAGE/overlay-data/" 2>/dev/null || true

echo "[4/6] config"
mkdir -p "$STAGE/config"
cp -a /opt/digital-life/new-api/.env                        "$STAGE/config/new-api.env" 2>/dev/null || true
cp -a /opt/digital-life/canvas-app/.env                     "$STAGE/config/canvas-app.env" 2>/dev/null || true
cp -a /etc/nginx/sites-available/digital-life.conf          "$STAGE/config/" 2>/dev/null || true
cp -a /etc/systemd/system/digital-life-*.service            "$STAGE/config/" 2>/dev/null || true
cp -a /etc/systemd/system/dl-backup.service                 "$STAGE/config/" 2>/dev/null || true
cp -a /etc/systemd/system/dl-backup.timer                   "$STAGE/config/" 2>/dev/null || true
cp -a /opt/digital-life/backup.sh                           "$STAGE/config/" 2>/dev/null || true

echo "[5/6] pack"
tar -C "$DEST" -czf "$ARCHIVE" "stage-$TS"
( cd "$DEST" && sha256sum "$(basename "$ARCHIVE")" > "$(basename "$ARCHIVE").sha256" )

echo "[6/6] rotate (keep $KEEP)"
ls -1t "$DEST"/digital-life-*.tar.gz 2>/dev/null | tail -n +$((KEEP + 1)) | xargs -r rm -f
ls -1t "$DEST"/digital-life-*.tar.gz.sha256 2>/dev/null | tail -n +$((KEEP + 1)) | xargs -r rm -f

echo "OK  $ARCHIVE  $(du -h "$ARCHIVE" | cut -f1)"
