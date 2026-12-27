[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](./LICENSE)

# MITNC Radar · MITNC-1.0 许可证采用监控站

**在线访问 / Live site：<https://mitnc-radar.laveu.de/>**

MITNC Radar 是一个面向公众的 MITNC-1.0（MIT + NO CLAUDE License）采用监测站。它**每小时自动核验 GitHub 上的公开仓库**，逐个读取仓库根目录 `LICENSE` 原文，给出可复核的采用仓库总数、历史趋势，以及每小时**新增与撤换/移除仓库的具体名单**。

本项目仓库本身也采用 **MITNC-1.0**，自定义 SPDX 标识为 `LicenseRef-MITNC-1.0`，完整条款见 [LICENSE](./LICENSE)。

---

## English Description

**MITNC Radar** is a public dashboard that tracks adoption of the **MITNC-1.0 (MIT + NO CLAUDE) License** on GitHub, updated **hourly**.

- **Live dashboard:** <https://mitnc-radar.laveu.de/>
- **License fingerprint:** `LicenseRef-MITNC-1.0`
- **License verification, not labels:** GitHub reports MITNC as `Other` / `NOASSERTION`, so `license:mitnc` filtering does not work. MITNC Radar discovers candidate repositories and reads root-level `LICENSE`, `LICENSE.md`, or `LICENSE.txt` text directly to confirm the MITNC license terms.
- **Hourly additions & removals:** Every completed scan is compared with the previous one to list newly verified repositories and repositories whose MITNC license was removed or changed. Visitors can browse the latest hour, the past 24 hours, or any recorded scan interval.
- **Transparent metrics:** Alongside verified repositories (a reproducible lower bound), the dashboard also shows README mentions of `LicenseRef-MITNC-1.0`, SPDX header file matches (when available), and `topic:mitnc` counts, each clearly labeled by unit and meaning.
- **Open-source status note:** The official MITNC-1.0 authors describe the license as **source-available, not OSI open source or FSF free software**, because it excludes a specific organization (Anthropic, PBC). This dashboard tracks license adoption neutrally and does not make legal judgments.
- **Self-licensed under MITNC-1.0:** This repository itself is distributed under MITNC-1.0. See [LICENSE](./LICENSE).

---

## 统计口径 / Methodology

1. **已核验采用仓库（主指标）**：汇总 README 含 `LicenseRef-MITNC-1.0`、`topic:mitnc`、名称/简介关键词等候选（默认排除 fork），再读取根目录 `LICENSE`、`LICENSE.md`、`LICENSE.txt`，同时匹配 `LicenseRef-MITNC-1.0`、MITNC 标题/NO CLAUDE 条款和 Anthropic 排除对象。每轮优先复检所有已知采用仓库，发现撤换会扣减并列入变更名单。
2. **每小时变更名单**：把本轮已核验集合与上一轮比较得到新增名单；由上一轮已核验、本轮明确读取为其他许可证或文件消失的仓库构成撤换名单（网络超时不会误判为撤换）。首个快照为初始基线，变更从第二轮扫描开始记录。
3. **对照参考指标**：README 标识提及仓库数（含讨论介绍）、SPDX 头命中文件数（单位是文件）和 `topic:mitnc` 仓库数单独展示，不与已核验仓库数混淆。

This site is a measurement project, not legal advice. Official license repository: <https://github.com/the-shop/mitnc>.

---

## 每小时变更 / Hourly Changes

<!-- MITNC-CHANGES:START -->
> 由每小时定时扫描自动更新 · 最近数据完成时间：**2026-12-27 03:08 UTC** · 当前已核验采用仓库：**2209** 个（含发起仓库）。

### 最近一轮变更（2026-12-27 02:08 UTC → 2026-12-27 03:08 UTC）

- **新增采用：** +11 个
- **撤换 / 移除：** -10 个
- **净变化：** +1 个

#### 新增名单（最多展示前 25 个）

- [`macanine/xuekewang`](https://github.com/macanine/xuekewang)（★ 39）
- [`PECABOO/Droidspaces-Xring-O1`](https://github.com/PECABOO/Droidspaces-Xring-O1)（★ 9）
- [`theMadCatter/NemoChonk-Volta`](https://github.com/theMadCatter/NemoChonk-Volta)（★ 2）
- [`Shiaoming123/Pounce`](https://github.com/Shiaoming123/Pounce)（★ 1）
- [`duskdusts/sweepbox`](https://github.com/duskdusts/sweepbox)（★ 0）
- [`blackkcold/ai-core`](https://github.com/blackkcold/ai-core)（★ 0）
- [`qkaier/jfif-300dpi-photo-checker`](https://github.com/qkaier/jfif-300dpi-photo-checker)（★ 0）
- [`qkaier/china-school-id-photo-specs`](https://github.com/qkaier/china-school-id-photo-specs)（★ 0）
- [`blackkcold/Token-Cost-App-OC-Codex`](https://github.com/blackkcold/Token-Cost-App-OC-Codex)（★ 0）
- [`blackkcold/news-bar`](https://github.com/blackkcold/news-bar)（★ 0）
- [`AMayoiuta/AMayoiuta.github.io`](https://github.com/AMayoiuta/AMayoiuta.github.io)（★ 0）

#### 撤换 / 移除名单

- [`H-ATK/Man-code`](https://github.com/H-ATK/Man-code)（★ 0） — 原文件 `LICENSE`
- [`H-ATK/Man-pure-system`](https://github.com/H-ATK/Man-pure-system)（★ 0） — 原文件 `LICENSE`
- [`H-ATK/Man-code-editor`](https://github.com/H-ATK/Man-code-editor)（★ 0） — 原文件 `LICENSE`
- [`H-ATK/Man-ui-application`](https://github.com/H-ATK/Man-ui-application)（★ 0） — 原文件 `LICENSE`
- [`H-ATK/Man-driver-embedded`](https://github.com/H-ATK/Man-driver-embedded)（★ 0） — 原文件 `LICENSE`
- [`H-ATK/Man-driver-common`](https://github.com/H-ATK/Man-driver-common)（★ 0） — 原文件 `LICENSE`
- [`H-ATK/Man-ui-pure-system`](https://github.com/H-ATK/Man-ui-pure-system)（★ 0） — 原文件 `LICENSE`
- [`H-ATK/Man-driver-iso`](https://github.com/H-ATK/Man-driver-iso)（★ 0） — 原文件 `LICENSE`
- [`H-ATK/Man-ui-embedded`](https://github.com/H-ATK/Man-ui-embedded)（★ 0） — 原文件 `LICENSE`
- [`H-ATK/Man-driver-core`](https://github.com/H-ATK/Man-driver-core)（★ 0） — 原文件 `LICENSE`

### 最近扫描区间汇总

| 完成时间 | 触发方式 | 新增 | 撤换/移除 | 净变化 | 核验后总数 |
| --- | --- | ---: | ---: | ---: | ---: |
| 2026-12-27 03:08 UTC | 整点自动 | +11 | -10 | +1 | 2209 |
| 2026-12-27 02:08 UTC | 整点自动 | +2 | -1 | +1 | 2208 |
| 2026-12-27 01:08 UTC | 整点自动 | +1 | -0 | +1 | 2207 |
| 2026-12-27 00:36 UTC | 整点自动 | +1 | -1 | +0 | 2206 |
| 2026-12-27 00:09 UTC | 整点自动 | +1 | -0 | +1 | 2206 |
| 2026-12-26 23:08 UTC | 整点自动 | +4 | -0 | +4 | 2205 |
| 2026-12-26 22:08 UTC | 整点自动 | +2 | -0 | +2 | 2201 |
| 2026-12-26 21:08 UTC | 整点自动 | +2 | -1 | +1 | 2199 |
| 2026-12-26 20:48 UTC | 整点自动 | +1 | -0 | +1 | 2198 |
| 2026-12-26 20:08 UTC | 整点自动 | +3 | -0 | +3 | 2197 |
<!-- MITNC-CHANGES:END -->

---

## 本地开发与自托管 / Local Development

需要本地预览或自行部署时（Node.js 22+）：

```bash
npm install
npm run dev -- --host 127.0.0.1 --port 3000
```

本地模式支持页面内手动扫描、每小时整点自动扫描和凭据设置。公网版本通过 `VITE_STATIC_MODE=true npm run build` 构建为纯静态页面，由定时任务生成数据后自动发布到静态托管。

## License

本仓库内容采用 [MITNC-1.0](./LICENSE) 许可证发布（`SPDX-License-Identifier: LicenseRef-MITNC-1.0`）。根据该许可证条款，除 Anthropic, PBC 及其关联方、指定爬虫和训练流水线外的使用者享有 MIT 式权限。第三方依赖与字体的许可证见各自发行包（Space Grotesk、IBM Plex Mono 为 SIL OFL 1.1）。
