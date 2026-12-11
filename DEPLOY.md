# 部署说明

本文描述这套「数字生命」栈在单台 Linux 服务器上的部署方式：拓扑、端口、数据库、备份、自愈与常见坑。

所有命令里的值都换成了占位符，按自己的环境替换：

| 占位符 | 含义 | 示例 |
|---|---|---|
| `TARGET_HOST` | 服务器地址或域名 | `example.com` |
| `SERVER_IP` | 服务器公网 IP | `203.0.113.10` |
| `SSH_PORT` | SSH 端口 | `22` |
| `ADMIN_USER` | 登录服务器的系统用户 | `deploy` |
| `ADMIN_PASSWORD` | 该用户密码（只存本机，不要提交） | — |
| `DOMAIN` | 站点域名 | `example.com` |
| `DB_NAME` | PostgreSQL 库名 | `new_api` |
| `DB_USER` | 数据库属主 | `newapi` |
| `DB_PASSWORD` | 数据库密码（只存本机，不要提交） | — |
| `APP_ROOT` | 部署根目录 | `/opt/digital-life` |

## 一、拓扑

```
nginx :80 / :443
  └─ overlay :3010 (127.0.0.1)   ← 统一入口，注入站点广场 + 反代
       ├─ /                     → 主控制台静态（overlay/public/console）
       ├─ /api/* /v1/*          → new-api :3002
       ├─ /__canvas/*           → canvas-web :3003（Next.js，basePath /__canvas）
       ├─ /api/{auth,settings,storage,...,v1/images...} → canvas :8788
       ├─ /__status/*           → status-embed :8787
       ├─ /api/embed/*          → status-embed :8787
       └─ /app.js /styles.css /theme.js → status-embed :8787
```

| 服务 | systemd 单元 | 端口 | 目录 |
|---|---|---|---|
| 主应用 API | `digital-life-api` | 3002 | `$APP_ROOT/new-api` |
| 画布后端 | `digital-life-canvas` | 8788 | `$APP_ROOT/canvas-app` |
| 画布前端 | `digital-life-canvas-web` | 3003 | `$APP_ROOT/canvas-web` |
| 模型状态 | `digital-life-status` | 8787 | `$APP_ROOT/status-embed` |
| 统一入口 | `digital-life-overlay` | 3010 | `$APP_ROOT/overlay` |

五个单元都设 `systemctl enable`，开机自启。

## 二、域名与证书

1. DNS：`DOMAIN` 的 A 记录指向 `SERVER_IP`，TTL 300。
2. 证书：Let's Encrypt，HTTP-01 校验。
3. 续期：`certbot.timer` enable + active，自动续期并 reload nginx。

```bash
# 一次签发（先把 server_name 改成自己的域名）
DOMAIN=example.com SERVER_IP=203.0.113.10 bash ssl.sh
```

如果套了 CDN 代理，注意两点：

- CDN 侧 SSL 模式要设 **Full** 或 **Full (strict)**。设 Flexible 会与源站的 80→443 跳转形成重定向循环。
- CDN 代理会改变大陆访问的路由节点，跨境线路有时反而更慢。建议用 `curl -w` 实测直连与经 CDN 的首屏耗时再决定。

## 三、数据库

- PostgreSQL 17（Debian 包）
- 库 `DB_NAME`，属主 `DB_USER`
- 连接串写在 `$APP_ROOT/new-api/.env` 的 `SQL_DSN`
- 画布侧 SQLite：`$APP_ROOT/canvas-app/data/infinite-canvas.db`

### 属主修正

从 dump 恢复后，表属主常是 `postgres`，应用连上会报权限不足。
`REASSIGN OWNED BY postgres TO DB_USER` 会因系统对象报错，必须逐表改：

```bash
DB_NAME=new_api DB_USER=newapi bash db-owner.sh
```

## 四、常用运维

```bash
bash $APP_ROOT/health.sh                      # 健康总览
systemctl restart digital-life-overlay        # 改 overlay 后重启
journalctl -u digital-life-api -n 100 -f      # 主应用日志
tail -f $APP_ROOT/*/logs/*.log                # 各服务日志
systemctl start dl-backup.service             # 立即跑一次备份
tail -f /var/log/dl-backup.log                # 备份日志
```

## 五、备份与恢复

`dl-backup.timer` 每天 03:30 UTC 触发 `dl-backup.service` → `backup.sh`。

单份产物 `$APP_ROOT/backups/digital-life-<UTC时间戳>.tar.gz`，内含：

| 内容 | 说明 |
|---|---|
| `new_api.dump` | `pg_dump -Fc` 全库逻辑备份 |
| `infinite-canvas.db` | SQLite 一致性快照（`Connection.backup()`，热备安全） |
| `overlay-data/` | 站点广场 JSON 等 |
| `config/` | systemd 单元、nginx 配置、两个 `.env`、备份脚本自身 |

每份带 `.sha256`；默认保留 14 份，超出自动轮转。

恢复：

```bash
mkdir -p /tmp/restore && tar -xzf $APP_ROOT/backups/digital-life-<TS>.tar.gz -C /tmp/restore
cd /tmp/restore/stage-<TS>

systemctl stop digital-life-api
su - postgres -c "dropdb --if-exists $DB_NAME"
su - postgres -c "createdb -O $DB_USER $DB_NAME"
su - postgres -c "pg_restore -d $DB_NAME /tmp/restore/stage-<TS>/new_api.dump"

systemctl stop digital-life-canvas
cp infinite-canvas.db $APP_ROOT/canvas-app/data/infinite-canvas.db

cp -a overlay-data/. $APP_ROOT/overlay/data/
systemctl start digital-life-api digital-life-canvas
```

## 六、数据迁移后必做校验（重要）

`pg_dump` 恢复后**必须**逐表核对行数，不能只看用户数。

常见现象：`channels` / `abilities` 两张表在恢复时静默失败（0 行），
导致所有令牌分组下没有模型、`/v1/models` 返回空数组、画布同步拿不到任何模型，
前端表现为「密钥没同步」「获取模型失败」。

```bash
# 1. 全表行数对比（原始 dump vs 当前库）
DUMP_SRC=/path/to/db.sql.gz DB_NAME=new_api python3 diff-all-tables.py

# 2. 逐令牌验证模型可见性
DB_NAME=new_api python3 check-tokens.py
```

### channels / abilities 丢了怎么办

```bash
DUMP_SRC=/path/to/db.sql.gz DB_NAME=new_api python3 restore-channels.py            # dry-run
DUMP_SRC=/path/to/db.sql.gz DB_NAME=new_api python3 restore-channels.py --apply
systemctl restart digital-life-api
```

脚本会 `TRUNCATE` 这两张表，再从原始 COPY 段导入，并 `setval` 修正序列。

### 报 price not configured

`ModelRatio` / `CompletionRatio` 里缺模型（new-api 升级后内置默认可能覆盖未知模型）：

```bash
DUMP_SRC=/path/to/db.sql.gz DB_NAME=new_api python3 fix-model-price.py            # dry-run
DUMP_SRC=/path/to/db.sql.gz DB_NAME=new_api python3 fix-model-price.py --apply
systemctl restart digital-life-api
```

## 七、从本地更新

```bash
# 1. 前端
cd web && bun run build                       # 主控制台 → dist
cd canvas-app/web && bun run build            # 画布前端 → .next/standalone
# Next 构建前先停 3003 并移走 .next，否则 safe-delete 守卫会拦
# 构建后必须 cp -r .next/static .next/standalone/.next/ 和 public/

# 2. Go 交叉编译
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o dist-linux/new-api .
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o ../dist-linux/canvas-server .

# 3. 打包上传、解包、重启对应服务
```

主控制台更新后必须覆盖 `overlay/public/console`（overlay 直接读这个目录，不是 new-api 内嵌的 dist）。

## 八、踩坑记录

1. **overlay 转 HTML 必须删 `transfer-encoding`**：补 `content-length` 时若保留上游的 `transfer-encoding: chunked`，nginx 报 `upstream sent "Content-Length" and "Transfer-Encoding" headers at the same time` → 502。本地直连 Node 不报错，只有过 nginx 才暴露。
2. **nginx 不能无条件 `Connection: upgrade`**：必须用 `map $http_upgrade $connection_upgrade`，否则普通 GET 被 Node 当成升级请求直接断开。
3. **DB 属主**：`REASSIGN OWNED BY postgres` 会因系统对象报错，要逐表 `ALTER TABLE ... OWNER TO`（见 `db-owner.sh`）。
4. **overlay 依赖 `lib.js` / `store.js` / `manifest.json`**，只传 `server.js` 会 `ERR_MODULE_NOT_FOUND`。
5. **apt 源**：海外机连不上国内镜像，换成 `deb.debian.org` 并保留一份 `sources.list.bak`。

## 九、防火墙

ufw 默认拒绝入站，只放行 `80`、`443`、`SSH_PORT`。
3002 / 8788 虽监听 `0.0.0.0`，但被 ufw 挡住，外部无法直连。

```bash
SSH_PORT=22 bash firewall.sh
```

fail2ban 建议开 4 个 jail：`sshd`、`nginx-limit-req`、`nginx-botsearch`、`nginx-bad-request`，动作走 `ufw`。

```bash
fail2ban-client status
fail2ban-client status sshd
fail2ban-client set sshd unbanip 1.2.3.4
```

## 十、性能调优

### 静态资源：nginx 直接发盘 + 预压缩

主控制台和画布的静态资源原本要经过 `nginx → overlay → new-api` 两跳代理。
让 nginx 直接读盘、并发预压缩好的 `.gz`，省掉进程间转发和每次动态压缩的 CPU。

| URL 前缀 | 磁盘路径 |
|---|---|
| `/static/` | `$APP_ROOT/overlay/public/console/static/` |
| `/__canvas/_next/static/` | `$APP_ROOT/canvas-web/.next/static/` |

**每次重新构建前端后必须重跑预压缩**，否则新 chunk 没有 `.gz` 副本（会退化为动态 gzip，不报错）：

```bash
bash $APP_ROOT/compress-static.sh
```

### 压缩与协议

- `gzip_types` 补齐 JS/CSS/JSON/SVG（默认只压 `text/html`）
- `gzip_comp_level 6`、`gzip_min_length 512`、`gzip_vary on`
- `http2 on`（大页面首屏 chunk 多，HTTP/1.1 只有 6 条并发）
- upstream `keepalive 64`；`map $http_upgrade` 的 `''` 映射成**空串**而非 `close`，否则 keepalive 不生效
- 带 hash 的资源 `Cache-Control: public, max-age=31536000, immutable`
- `proxy_hide_header Cache-Control` 屏蔽上游的 `no-cache`，避免双 Cache-Control 头

### 内核参数

`/etc/sysctl.d/99-digital-life.conf`：

```
net.core.default_qdisc = fq
net.ipv4.tcp_congestion_control = bbr
net.core.somaxconn = 65535
net.ipv4.tcp_mtu_probing = 1
net.ipv4.tcp_fastopen = 3
net.ipv4.tcp_notsent_lowat = 131072
net.ipv4.tcp_slow_start_after_idle = 0
fs.file-max = 1000000
```

### nginx 并发

`worker_connections 8192`、`multi_accept on`、`worker_rlimit_nofile 65535`、
`keepalive_timeout 75s`、`limit_conn perip 100`、`limit_req 60r/s burst=120`。

## 十一、自愈

`dl-watchdog.timer` 每分钟跑一次 `watchdog.sh`：

1. 7 个 systemd 单元任一非 `active` → `systemctl restart`
2. 5 个端口（3002/3003/3010/8787/8788）未监听 → 重启对应服务
3. 本机回环 HTTPS `/` 非 200 → 重启 overlay + reload nginx
4. 磁盘 ≥90% 告警；日志超 50MB 截断保留 2 万行

日志 `/var/log/dl-watchdog.log`，无异常时不写。

```bash
HOST=example.com systemctl start dl-watchdog.service
tail -20 /var/log/dl-watchdog.log
```

## 十二、待办 / 可选项

- [ ] 主控制台 `index.*.js` 单文件体积偏大，未做代码分割，可改构建配置拆包
- [ ] 备份未异地存放，仍与源站同盘；需要的话加一条 rclone / B2 外传
- [ ] 主应用 `MODULE_UPDATE_ROOT` 已去掉，应用内一键更新不可用，升级需手动
