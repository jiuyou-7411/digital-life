<div align="center">

<img src="web/public/logo.png" alt="digital-life" width="96" />

# digital-life

**AI 网关 + 画布工作台 + 站点广场的一体化自部署栈**

[简体中文](./README.zh_CN.md) | [English](./README.en.md)

</div>

## 这是什么

本仓库是 [QuantumNous/new-api](https://github.com/QuantumNous/new-api) 的二次开发版本，在原有 AI 网关之上加了一层自建的应用外壳：

| 组件 | 作用 | 端口 |
|---|---|---|
| `new-api`（上游，已修改） | 模型网关：渠道、令牌、额度、计费、`/v1/*` 兼容层 | 3002 |
| `canvas-app` / `canvas-web` | 无限画布工作台（后端 + Next.js 前端） | 8788 / 3003 |
| `overlay` | 统一入口：站点广场、静态控制台、反向代理 | 3010 |
| `status-embed` | 模型可用性状态页，可嵌入 | 8787 |

生产环境前面再挂一层 nginx（80/443），由它反代到 `overlay:3010`。

完整部署、备份、调优与踩坑见 [DEPLOY.md](./DEPLOY.md)。

## 30 秒上手

```bash
git clone https://github.com/<your-account>/digital-life.git
cd digital-life

# 1. 配置
cp .env.example .env
# 编辑 .env：至少填 SQL_DSN / SESSION_SECRET

# 2. 起后端（Go）
go build -o new-api .
./new-api

# 3. 起前端（另开一个终端）
cd web && bun install && bun run dev
```

打开 `http://localhost:3000`，首次进入按提示创建管理员。

想一次把四个服务都跑起来（overlay + 画布 + 状态页 + 主站），用：

```bash
bash start-local.sh          # 离线模式，不连任何线上环境
bash start-local.sh stop     # 全部停止
```

## 配置

所有配置走环境变量或根目录 `.env`（模板见 [`.env.example`](./.env.example)）。

| 变量 | 默认 | 作用 |
|---|---|---|
| `PORT` | `3000` | 主应用监听端口 |
| `SQL_DSN` | — | 数据库连接串；不填则用内置 SQLite |
| `REDIS_CONN_STRING` | — | Redis 连接串，多机部署时必填 |
| `SESSION_SECRET` | — | 会话签名密钥，生产环境必须设置为随机值 |
| `FRONTEND_BASE_URL` | — | 前端地址，用于拼接邮件/回调链接 |
| `TRUSTED_PROXIES` | 私网 | Gin 可信反代列表；`none` 为严格模式 |

> `.env` 只放本机，不要提交、不要截图外发。

## 构建

```bash
# 后端
go build -trimpath -ldflags "-s -w" -o new-api .

# 前端
cd web && bun install && bun run build      # 产物在 web/dist

# 交叉编译到 Linux
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o dist-linux/new-api .
```

## 目录结构

```
.
├── main.go / controller / model / relay / service / router   # 上游 new-api 主体
├── web/                     # 主控制台前端（React + Vite）
├── canvas-web/              # 画布前端（Next.js）
├── overlay/                 # 统一入口：站点广场 + 反代 + 静态控制台
├── status-embed/            # 模型状态页
├── *.sh                     # 部署 / 备份 / 自愈 / 防火墙脚本
├── DEPLOY.md                # 部署手册
├── NOTICE                   # AGPLv3 第 7 条附加条款
└── THIRD-PARTY-LICENSES.md  # 第三方依赖许可清单
```

## 归属与修改说明

本项目基于 [QuantumNous/new-api](https://github.com/QuantumNous/new-api) 修改，
上游以 GNU Affero General Public License v3.0 发布。

Frontend design and development by New API contributors.

相对于上游的主要修改：

1. 新增 `overlay/` 统一入口服务（站点广场、静态控制台托管、多上游反代、HTML 注入）。
2. 新增 `status-embed/` 模型状态页服务。
3. 新增 `canvas-web/` 与 `canvas-app/` 画布工作台集成。
4. 新增部署与运维脚本：`ssl.sh`、`firewall.sh`、`watchdog.sh`、`backup.sh`、`health.sh`、`db-owner.sh`、`db-grant.sh`、`compress-static.sh` 等。
5. 调整 nginx 侧静态资源直发、预压缩、HTTP/2 与连接复用策略（见 `DEPLOY.md`）。
6. 若干前端构建与本地开发适配。

上游项目：<https://github.com/QuantumNous/new-api>

## License

[GNU Affero General Public License v3.0](./LICENSE)，并适用 [NOTICE](./NOTICE) 中的附加条款。
第三方依赖许可见 [THIRD-PARTY-LICENSES.md](./THIRD-PARTY-LICENSES.md)。
