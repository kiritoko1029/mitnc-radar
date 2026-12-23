# MITNC Radar — 许可证采用监控站

每小时查询 GitHub，核验有多少公开仓库采用了 **MITNC-1.0（MIT + NO CLAUDE License）**，并提供真实历史趋势、已核验仓库名录、撤换记录与 CSV 导出。

## 启动

```bash
npm install
npm run dev -- --host 127.0.0.1 --port 3000
```

生产模式（内置静态文件服务、同一套 API 与每小时定时器）：

```bash
npm run build
npm start -- --host 127.0.0.1 --port 3000
```

## 每小时自动任务

- 本地 Node 服务内置定时器在每个整点 `:00` 触发扫描；服务运行期间自动执行，与浏览器页面是否打开无关。
- 如果整点时上一轮尚未结束，会顺延而不是并发叠加。
- 服务重启时，若最近完成的快照已超过 65 分钟（或没有快照），会立即自动补扫一次。
- 可在页面右上角「设置」或概览卡片中暂停/恢复每小时任务。
- 所有状态原子写入 `app/data/state.json`，跨浏览器共享，不预填模拟历史。

## 统计口径

MITNC 官方自定义 SPDX 标识为 `LicenseRef-MITNC-1.0`。GitHub 将许可证文件识别为 `Other` / `NOASSERTION`，因此 `license:mitnc` 搜索无效（会返回 Validation Failed）。

本站展示四类口径不同的指标：

1. **已采用 MITNC-1.0 的公开仓库（主指标）**：从 README SPDX 标识、`topic:mitnc`、名称/简介及（认证时）代码检索汇集候选并排除 fork，再直接读取根目录 `LICENSE`、`LICENSE.md`、`LICENSE.txt` 原文，匹配 `LicenseRef-MITNC-1.0`、MITNC 标题/条款及 Anthropic 排除对象三个特征。每轮优先复检全部已知采用仓库，发现撤换会扣减并记录。它是**可公开复核的已核验下限**，非 GitHub 全量数学全集。
2. **README 标识提及**：GitHub Search API 对 `"LicenseRef-MITNC-1.0" in:readme fork:false` 返回的精确仓库数（包含讨论/介绍，非全部采用）。
3. **SPDX 头代码命中**：代码搜索 `"SPDX-License-Identifier: LicenseRef-MITNC-1.0"` 返回的文件数（一仓库可多文件命中）。
4. **`topic:mitnc`**：使用该主题标签的公开非 fork 仓库数。

MITNC 官方自我定位为 **source-available**，因点名排除特定组织而不属于 OSI 定义的开源软件，页面中已明确说明。

## GitHub 认证与限额

匿名 GitHub 搜索每 IP 每分钟仅 10 次，共享网络下容易耗尽。令牌解析顺序：

1. 页面「设置」中输入的临时令牌（仅驻留内存，重启失效）
2. 环境变量 `GITHUB_TOKEN` 或 `GH_TOKEN`（可复制 `.env.example` 为 `.env.local`）
3. 本机 `gh auth token`（已安装并登录 GitHub CLI 时自动使用）
4. 匿名请求

令牌仅发送给 `api.github.com`，不写入 `data/state.json`，也不会出现在浏览器状态响应里。第三方运行库与字体的开源许可证信息随各自 npm 包分发（Space Grotesk 与 IBM Plex Mono 均为 SIL OFL 1.1）。


## 公网部署（Cloudflare Pages + GitHub Actions）

公网版本使用纯静态模式构建，不依赖任何访问者的本地电脑：

1. **GitHub Actions**（`.github/workflows/mitnc-hourly.yml`）按 cron `7 * * * *` 每小时第 7 分钟运行 `scripts/seed-scan.mjs hourly` 与 `scripts/export-static.mjs`，把真实快照写回 `data/state.json`。
2. 构建静态站点：`VITE_STATIC_MODE=true npm run build`，数据随 `dist/data/` 同源分发。
3. 自动部署到 Cloudflare Pages（Direct Upload 项目），需要在 GitHub 仓库 **Settings → Secrets and variables → Actions** 配置：
   - `CLOUDFLARE_API_TOKEN`（权限：`Account → Cloudflare Pages → Edit`）
   - `CLOUDFLARE_ACCOUNT_ID`（Cloudflare 账户 ID）
   - 可选 Actions Variable：`PAGES_PROJECT_NAME`（默认 `mitnc-radar`）
4. 手动即时扫描：打开 GitHub 仓库的 Actions 页面，选择 **MITNC hourly scan and Pages deploy → Run workflow**。

本地交互测试也可用静态服务器直接托管 `dist/`，静态模式下前端自动从 `./data/` 读取数据。
