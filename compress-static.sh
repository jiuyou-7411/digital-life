#!/usr/bin/env bash
# 为静态资源生成 gzip 预压缩副本，供 nginx gzip_static 直接发送
set -u

compress_tree() {
  local root="$1"
  local n=0
  [ -d "$root" ] || { echo "skip $root (missing)"; return; }
  while IFS= read -r -d '' f; do
    if [ ! -f "$f.gz" ] || [ "$f" -nt "$f.gz" ]; then
      gzip -9 -c "$f" > "$f.gz" 2>/dev/null && n=$((n + 1))
    fi
  done < <(find "$root" -type f \( -name '*.js' -o -name '*.css' -o -name '*.svg' -o -name '*.json' -o -name '*.woff' -o -name '*.ttf' \) -size +1k -print0)
  echo "$root: $n files compressed"
}

compress_tree /opt/digital-life/canvas-web/.next/static
compress_tree /opt/digital-life/overlay/public/console/static

echo "--- sizes ---"
du -sh /opt/digital-life/canvas-web/.next/static
du -sh /opt/digital-life/overlay/public/console/static
