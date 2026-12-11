#!/bin/bash
set -e
export DEBIAN_FRONTEND=noninteractive

# 用法：DOMAIN=example.com SERVER_IP=203.0.113.10 bash ssl.sh
: "${DOMAIN:?set DOMAIN, e.g. DOMAIN=example.com}"
SERVER_IP="${SERVER_IP:-}"
CONF="${NGINX_CONF:-/etc/nginx/sites-available/digital-life.conf}"

echo "=== 1. 安装 certbot"
apt-get install -y -qq certbot python3-certbot-nginx >/dev/null 2>&1
certbot --version

echo "=== 2. 站点 server_name 加入域名"
if [ -n "$SERVER_IP" ]; then
  sed -i "s|server_name _;|server_name $DOMAIN $SERVER_IP _;|" "$CONF"
else
  sed -i "s|server_name _;|server_name $DOMAIN _;|" "$CONF"
fi
nginx -t && systemctl reload nginx
grep -n 'server_name' "$CONF"

echo "=== 3. 申请证书（HTTP-01）"
certbot --nginx -d "$DOMAIN" \
  --non-interactive --agree-tos --register-unsafely-without-email \
  --redirect --keep-until-expiring 2>&1 | tail -15

echo "=== 4. 结果"
certbot certificates 2>/dev/null | head -12
