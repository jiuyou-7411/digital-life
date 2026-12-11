#!/bin/bash
# 用法：DB_NAME=new_api PGPASSWORD=*** bash health.sh
DB_NAME="${DB_NAME:-new_api}"

echo "=== 服务状态 ==="
for s in digital-life-api digital-life-canvas digital-life-canvas-web digital-life-status digital-life-overlay nginx postgresql; do
  printf '%-30s %-10s %s\n' "$s" "$(systemctl is-active $s)" "$(systemctl is-enabled $s 2>/dev/null)"
done
echo
echo "=== 端口 ==="
ss -lntp | grep -E ':(80|3002|3003|3010|8787|8788)\b' | awk '{print $4, $6}'
echo
echo "=== 资源 ==="
free -h | head -2
df -h / | tail -1
echo
echo "=== 数据 ==="
PGPASSWORD="${PGPASSWORD:?set PGPASSWORD}" psql -h 127.0.0.1 -U newapi -d "$DB_NAME" -tAc "select 'users='||count(*) from users"
echo "prompts=$(sqlite3 /opt/digital-life/canvas-app/data/infinite-canvas.db 'select count(*) from prompts' 2>/dev/null || echo 'sqlite3 未安装')"
