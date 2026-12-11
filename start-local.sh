#!/bin/bash
# 本地启动项目副本（Windows / Git Bash）
#
# ┌──────────────────────────────────────────────────────────────────┐
# │ 默认 = 离线模式。所有服务都不连线上，读不到也写不到任何云端数据。 │
# │ 想看线上数据必须显式敲 `bash start-local.sh live`。               │
# └──────────────────────────────────────────────────────────────────┘
#
# 能起的三个：
#   status-embed  8787  模型状态监控
#   canvas-web    3003  画布前端（Next standalone）
#   overlay       3010  统一入口（反代 + 主控制台静态）
#
# 起不来的两个：
#   new-api/new-api            Linux ELF 二进制，Windows 无法执行
#   canvas-app/canvas-server   Linux ELF 二进制，Windows 无法执行
#
# 用法：
#   bash start-local.sh          离线启动（默认，安全）
#   bash start-local.sh live     连线上取数（只读浏览，别在页面上做写操作）
#   bash start-local.sh stop     全部停止

cd "$(dirname "$0")" || exit 1
ROOT="$(pwd)"
PIDDIR="$ROOT/.local-pids"
mkdir -p "$PIDDIR"

MODE="${1:-offline}"
case "$MODE" in
  live)
    # 只有这一条路径会碰线上。凭据只走环境变量，不落盘。
    : "${CLOUD_API:?set CLOUD_API, e.g. https://your-domain.example}"
    : "${CLOUD_TOKEN:?set CLOUD_TOKEN}"
    : "${CLOUD_UID:=1}"
    ;;
  offline|start|"")
    MODE=offline
    # 指向本地不存在的 3002，页面会空 —— 这正是「本地没有数据」该有的样子
    CLOUD_API="http://127.0.0.1:3002"
    CLOUD_TOKEN=""
    CLOUD_UID="1"
    ;;
esac

stop_all() {
  echo "停止本地服务..."
  for f in "$PIDDIR"/*.pid; do
    [ -f "$f" ] || continue
    pid=$(cat "$f")
    name=$(basename "$f" .pid)
    if kill "$pid" 2>/dev/null; then
      echo "  $name (pid $pid) 已停止"
    fi
    rm -f "$f"
  done
}

start_one() {
  local name="$1" dir="$2" port="$3"; shift 3
  if [ -f "$PIDDIR/$name.pid" ] && kill -0 "$(cat "$PIDDIR/$name.pid")" 2>/dev/null; then
    echo "  $name 已在运行 (pid $(cat "$PIDDIR/$name.pid"))"
    return
  fi
  ( cd "$ROOT/$dir" && env "$@" node server.js > "$ROOT/$name.log" 2>&1 & echo $! > "$PIDDIR/$name.pid" )
  sleep 1
  printf '  %-14s :%s  pid=%s\n' "$name" "$port" "$(cat "$PIDDIR/$name.pid" 2>/dev/null)"
}

case "$MODE" in
  stop)
    stop_all
    ;;
  offline)
    echo "启动本地服务（离线模式，不连线上）..."
    start_one status-embed status-embed 8787 \
      PORT=8787 NEWAPI_BASE_URL="$CLOUD_API" NEWAPI_ACCESS_TOKEN="$CLOUD_TOKEN" \
      NEWAPI_USER_ID="$CLOUD_UID" REFRESH_INTERVAL=20 CACHE_TTL_SECONDS=8

    start_one canvas-web canvas-web 3003 \
      PORT=3003 HOSTNAME=127.0.0.1

    start_one overlay overlay 3010 \
      SITE_SQUARE_PORT=3010 NEW_API_UPSTREAM="$CLOUD_API" \
      CANVAS_UPSTREAM=http://127.0.0.1:3003 STATUS_UPSTREAM=http://127.0.0.1:8787

    echo
    echo "等待就绪..."
    sleep 4
    for p in "/" "/__canvas" "/__status/embed" "/api/status"; do
      printf '  %-20s ' "$p"
      curl -s -o /dev/null -w "http=%{http_code}\n" -m 15 "http://127.0.0.1:3010$p"
    done
    echo
    echo "入口: http://localhost:3010"
    echo "日志: $ROOT/*.log"
    echo
    echo "注意：本地没有 new-api 后端，/api/* 会返回 502 —— 这是正常的，"
    echo "      说明确实没连线上，本地也拿不到任何云端数据。"
    ;;
  live)
    echo "启动本地服务（LIVE 模式，反代线上 $CLOUD_API）..."
    start_one status-embed status-embed 8787 \
      PORT=8787 NEWAPI_BASE_URL="$CLOUD_API" NEWAPI_ACCESS_TOKEN="$CLOUD_TOKEN" \
      NEWAPI_USER_ID="$CLOUD_UID" REFRESH_INTERVAL=20 CACHE_TTL_SECONDS=8

    start_one canvas-web canvas-web 3003 \
      PORT=3003 HOSTNAME=127.0.0.1

    start_one overlay overlay 3010 \
      SITE_SQUARE_PORT=3010 NEW_API_UPSTREAM="$CLOUD_API" \
      CANVAS_UPSTREAM=http://127.0.0.1:3003 STATUS_UPSTREAM=http://127.0.0.1:8787

    echo
    echo "等待就绪..."
    sleep 4
    for p in "/" "/__canvas" "/__status/embed" "/api/status"; do
      printf '  %-20s ' "$p"
      curl -s -o /dev/null -w "http=%{http_code}\n" -m 15 "http://127.0.0.1:3010$p"
    done
    echo
    echo "入口: http://localhost:3010"
    echo "日志: $ROOT/*.log"
    echo
    echo "!! LIVE 模式：页面上的写操作会真的打到线上库，只浏览别动手。"
    echo "!! 用完立刻 bash start-local.sh stop"
    ;;
  *)
    echo "用法: bash start-local.sh [offline|live|stop]"
    ;;
esac
