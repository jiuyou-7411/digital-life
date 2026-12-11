#!/bin/bash
pkill -9 -f certbot 2>/dev/null
sleep 3
rm -f /tmp/rt.log
setsid nohup bash -c 'certbot renew --dry-run > /tmp/rt.log 2>&1; echo "EXIT_$?" >> /tmp/rt.log' </dev/null >/dev/null 2>&1 &
disown
echo started
