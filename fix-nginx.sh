#!/bin/bash
set -e

# 1) 在 http 块里加 connection_upgrade 映射（幂等）
if ! grep -q 'connection_upgrade' /etc/nginx/nginx.conf; then
python3 - <<'PY'
import re
p='/etc/nginx/nginx.conf'
s=open(p).read()
block='\n\tmap $http_upgrade $connection_upgrade {\n\t\tdefault upgrade;\n\t\t\'\'      close;\n\t}\n'
# 插到 http { 之后
i=s.index('http {')+len('http {')
s=s[:i]+block+s[i:]
open(p,'w').write(s)
print('map inserted')
PY
fi

# 2) 站点配置使用变量
sed -i 's|proxy_set_header Connection "upgrade";|proxy_set_header Connection $connection_upgrade;|' /etc/nginx/sites-available/digital-life.conf

nginx -t
systemctl reload nginx
echo '--- reload done'
grep -n 'connection_upgrade' /etc/nginx/nginx.conf /etc/nginx/sites-available/digital-life.conf
