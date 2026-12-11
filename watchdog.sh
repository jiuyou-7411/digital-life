#!/usr/bin/env bash
# digital-life 看门狗：每分钟自检，异常自动拉起
# 由 dl-watchdog.timer 驱动
set -u

LOG=/var/log/dl-watchdog.log
# 用法：HOST=example.com systemctl start dl-watchdog.service
HOST="${HOST:-localhost}"
FAIL=0

say() { echo "$(date -u '+%F %T') $*" >> "$LOG"; }

# 1. systemd 单元
for u in nginx postgresql digital-life-api digital-life-canvas digital-life-canvas-web digital-life-status digital-life-overlay; do
  state=$(systemctl is-active "$u" 2>/dev/null)
  if [ "$state" != "active" ]; then
    say "UNIT $u is $state -> restart"
    systemctl restart "$u" >> "$LOG" 2>&1
    FAIL=1
  fi
done

# 2. 端口监听
for p in 3002 3003 3010 8787 8788; do
  if ! ss -tlnH "sport = :$p" 2>/dev/null | grep -q .; then
    say "PORT $p not listening"
    case $p in
      3002) systemctl restart digital-life-api ;;
      3003) systemctl restart digital-life-canvas-web ;;
      3010) systemctl restart digital-life-overlay ;;
      8787) systemctl restart digital-life-status ;;
      8788) systemctl restart digital-life-canvas ;;
    esac
    FAIL=1
  fi
done

# 3. HTTPS 端到端（本机回环，绕过外部网络）
code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 \
  --resolve "$HOST:443:127.0.0.1" "https://$HOST/" 2>/dev/null)
if [ "$code" != "200" ]; then
  say "HTTP / returned $code -> restart overlay+nginx"
  systemctl restart digital-life-overlay
  systemctl reload nginx 2>/dev/null || systemctl restart nginx
  FAIL=1
fi

# 4. 磁盘水位
use=$(df -P / | awk 'NR==2 {gsub("%","",$5); print $5}')
if [ "${use:-0}" -ge 90 ]; then
  say "DISK usage ${use}% — 需要清理"
fi

# 5. 日志瘦身（超过 50MB 截断，保留最近 20000 行）
for f in /var/log/dl-watchdog.log /var/log/dl-backup.log; do
  [ -f "$f" ] || continue
  sz=$(stat -c %s "$f" 2>/dev/null || echo 0)
  if [ "$sz" -gt 52428800 ]; then
    tail -n 20000 "$f" > "$f.tmp" && mv "$f.tmp" "$f"
    say "TRUNCATED $f (was $sz bytes)"
  fi
done

[ "$FAIL" -eq 0 ] || say "watchdog finished with actions"
exit 0
