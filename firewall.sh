#!/bin/bash
set -e
export DEBIAN_FRONTEND=noninteractive

# 用法：SSH_PORT=22 bash firewall.sh
SSH_PORT="${SSH_PORT:-22}"

apt-get install -y -qq ufw >/dev/null 2>&1

ufw --force reset >/dev/null 2>&1
ufw default deny incoming >/dev/null
ufw default allow outgoing >/dev/null
ufw allow "$SSH_PORT"/tcp comment 'ssh' >/dev/null
ufw allow 80/tcp comment 'http' >/dev/null
ufw allow 443/tcp comment 'https' >/dev/null
ufw --force enable >/dev/null

echo "=== ufw status:"
ufw status verbose
