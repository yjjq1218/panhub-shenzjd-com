# PanHub 搜索工具

> 一个轻量的网盘资源搜索工具：聚合公开搜索源，返回去重后的分享链接。

**在线地址**：<https://panhub.zhangziyou.com>

## ✨ 核心特性

- **多源聚合**：Telegram 公开频道和已注册搜索插件，聚合去重、智能排序、插件熔断隔离
- **搜索控制**：可暂停/继续搜索，支持设置并发数和来源
- **链接探活**：服务端检测受支持平台链接的可用性
- **可选保护**：密码门、请求限流和机器人 UA 防护
- **多端部署**：Cloudflare Workers / Vercel / Docker

## 🚀 快速开始

```bash
npm install
npm run dev
```

生产构建：`npm run build`（默认 `cloudflare_module`，供 Cloudflare Workers CI 的 `wrangler versions upload` 使用）。Docker 构建显式设置 `NITRO_PRESET=node-server`。入口由 `wrangler.toml` 指向 `.output/server/index.mjs`。等价命令：`npm run build:cf`。

可选环境变量：`SEARCH_PASSWORD`（搜索密码门）、`LOG_LEVEL`（日志级别）、`NITRO_PRESET`（构建 preset）。

## 📦 支持平台

阿里云盘 / 夸克 / 百度网盘 / 115 / 迅雷 / UC / 天翼云盘 / 123 网盘 / 移动云盘

## API

- `GET/POST /api/search`：核心搜索接口
- `POST /api/check`：检查受支持平台的链接状态
- `GET /api/auth/status`、`POST /api/auth/unlock`：可选密码门
- `GET /api/health`：仅返回服务状态，不暴露插件清单

搜索词只在当前请求和必要的上游搜索调用中使用，不写入数据库、日志或分析接口；项目不包含公众号验证、热搜/Turso、推荐榜单、二维码或推广入口。

## 🛡️ 免责声明

- 不存储、不传播任何受版权保护的内容；资源链接均来自公开网络
- 请遵守当地法律法规与平台使用条款；侵权问题请联系源站处理

## 📄 说明

本仓库为本地部署和安全审计后的工具版本，请在遵守来源站点条款及当地法律的前提下使用。
