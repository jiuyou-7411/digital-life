#!/bin/bash
systemctl daemon-reload
systemctl enable digital-life-api digital-life-canvas digital-life-canvas-web digital-life-status digital-life-overlay >/dev/null 2>&1

for s in digital-life-api digital-life-canvas digital-life-canvas-web digital-life-status digital-life-overlay; do
  systemctl restart "$s"
  sleep 1
done

sleep 8
echo "=== 服务状态:"
for s in digital-life-api digital-life-canvas digital-life-canvas-web digital-life-status digital-life-overlay; do
  printf '%-28s %s\n' "$s" "$(systemctl is-active $s)"
done
echo "=== 端口:"
ss -lntp | grep -E ':(3002|3003|3010|8787|8788)\b' || echo 'none'
