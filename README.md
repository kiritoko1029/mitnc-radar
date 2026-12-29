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
> 由每小时定时扫描自动更新 · 最近数据完成时间：**2026-12-29 06:08 UTC** · 当前已核验采用仓库：**2524** 个（含发起仓库）。

### 最近一轮变更（2026-12-29 05:09 UTC → 2026-12-29 06:08 UTC）

- **新增采用：** +16 个
- **撤换 / 移除：** -1 个
- **净变化：** +15 个

#### 新增名单（最多展示前 25 个）

- [`Kimi-Bo/Claude-Desktop-WFP-Guard`](https://github.com/Kimi-Bo/Claude-Desktop-WFP-Guard)（★ 1）
- [`zhaoyunsss/SpscBuffers`](https://github.com/zhaoyunsss/SpscBuffers)（★ 1）
- [`4fuu/style-ref-duration-picker`](https://github.com/4fuu/style-ref-duration-picker)（★ 0）
- [`servant1228/MagicLens`](https://github.com/servant1228/MagicLens)（★ 0）
- [`ycnjckl/vapk`](https://github.com/ycnjckl/vapk)（★ 0）
- [`zyj-nanjing/controllable-complexity`](https://github.com/zyj-nanjing/controllable-complexity)（★ 0）
- [`patrick-0079/suke-2027`](https://github.com/patrick-0079/suke-2027)（★ 0）
- [`Shujun-Chen/watchdawg`](https://github.com/Shujun-Chen/watchdawg)（★ 0）
- [`Shujun-Chen/travel-search-cn`](https://github.com/Shujun-Chen/travel-search-cn)（★ 0）
- [`Shujun-Chen/travel-search`](https://github.com/Shujun-Chen/travel-search)（★ 0）
- [`Shujun-Chen/pet-manager`](https://github.com/Shujun-Chen/pet-manager)（★ 0）
- [`Shujun-Chen/academicpages.github.io`](https://github.com/Shujun-Chen/academicpages.github.io)（★ 0）
- [`Shujun-Chen/VideoVault`](https://github.com/Shujun-Chen/VideoVault)（★ 0）
- [`Shujun-Chen/Shujun-Chen`](https://github.com/Shujun-Chen/Shujun-Chen)（★ 0）
- [`Shujun-Chen/HomePanel`](https://github.com/Shujun-Chen/HomePanel)（★ 0）
- [`Shujun-Chen/DoExercise`](https://github.com/Shujun-Chen/DoExercise)（★ 0）

#### 撤换 / 移除名单

- [`BillSchumacher/krait`](https://github.com/BillSchumacher/krait)（★ 0） — 原文件 `LICENSE`

### 最近扫描区间汇总

| 完成时间 | 触发方式 | 新增 | 撤换/移除 | 净变化 | 核验后总数 |
| --- | --- | ---: | ---: | ---: | ---: |
| 2026-12-29 06:08 UTC | 整点自动 | +16 | -1 | +15 | 2524 |
| 2026-12-29 05:09 UTC | 整点自动 | +5 | -0 | +5 | 2509 |
| 2026-12-29 04:44 UTC | 整点自动 | +18 | -0 | +18 | 2504 |
| 2026-12-29 03:37 UTC | 整点自动 | +7 | -6 | +1 | 2486 |
| 2026-12-29 02:08 UTC | 整点自动 | +7 | -0 | +7 | 2485 |
| 2026-12-29 01:08 UTC | 整点自动 | +2 | -0 | +2 | 2478 |
| 2026-12-29 01:00 UTC | 整点自动 | +1 | -0 | +1 | 2476 |
| 2026-12-29 00:14 UTC | 整点自动 | +4 | -0 | +4 | 2475 |
| 2026-12-28 23:08 UTC | 整点自动 | +1 | -1 | +0 | 2471 |
| 2026-12-28 22:09 UTC | 整点自动 | +5 | -0 | +5 | 2471 |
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
