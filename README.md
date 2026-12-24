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
> 由每小时定时扫描自动更新 · 最近数据完成时间：**2026-12-24 02:08 UTC** · 当前已核验采用仓库：**1659** 个（含发起仓库）。

### 最近一轮变更（2026-12-24 01:08 UTC → 2026-12-24 02:08 UTC）

- **新增采用：** +19 个
- **撤换 / 移除：** -1 个
- **净变化：** +18 个

#### 新增名单（最多展示前 25 个）

- [`jLKmDMQk/Rules`](https://github.com/jLKmDMQk/Rules)（★ 3）
- [`moqing123456/CodexReader`](https://github.com/moqing123456/CodexReader)（★ 3）
- [`Tony9193/pdf-cross-probe`](https://github.com/Tony9193/pdf-cross-probe)（★ 2）
- [`Tony9193/K230Study`](https://github.com/Tony9193/K230Study)（★ 2）
- [`Tony9193/BH4HAPtool`](https://github.com/Tony9193/BH4HAPtool)（★ 1）
- [`Tony9193/Class_summary`](https://github.com/Tony9193/Class_summary)（★ 1）
- [`Tony9193/vocab-flashcards`](https://github.com/Tony9193/vocab-flashcards)（★ 1）
- [`Carrieraircraft/FOC-Studio`](https://github.com/Carrieraircraft/FOC-Studio)（★ 0）
- [`GaiusC/Vibe-Remote`](https://github.com/GaiusC/Vibe-Remote)（★ 0）
- [`roolrz/uv4r-rt4d-custom-firmware`](https://github.com/roolrz/uv4r-rt4d-custom-firmware)（★ 0）
- [`tagataga/honu-lab`](https://github.com/tagataga/honu-lab)（★ 0）
- [`TPLuG9527/nutriscope`](https://github.com/TPLuG9527/nutriscope)（★ 0）
- [`Tony9193/Morse_CH32V003`](https://github.com/Tony9193/Morse_CH32V003)（★ 0）
- [`Tony9193/Tony9193.github.io`](https://github.com/Tony9193/Tony9193.github.io)（★ 0）
- [`Tony9193/npad-pro-bootrom-rescue`](https://github.com/Tony9193/npad-pro-bootrom-rescue)（★ 0）
- [`Tony9193/KeGuang_Tomato`](https://github.com/Tony9193/KeGuang_Tomato)（★ 0）
- [`Tony9193/handicraft-erp-tool`](https://github.com/Tony9193/handicraft-erp-tool)（★ 0）
- [`Tony9193/K230-FeBallDetect`](https://github.com/Tony9193/K230-FeBallDetect)（★ 0）
- [`lau8e/magpie-opencode-go`](https://github.com/lau8e/magpie-opencode-go)（★ 0）

#### 撤换 / 移除名单

- [`gaetan-puleo/llama-cpp-strix-kfd-backend`](https://github.com/gaetan-puleo/llama-cpp-strix-kfd-backend)（★ 5） — 原文件 `LICENSE`

### 最近扫描区间汇总

| 完成时间 | 触发方式 | 新增 | 撤换/移除 | 净变化 | 核验后总数 |
| --- | --- | ---: | ---: | ---: | ---: |
| 2026-12-24 02:08 UTC | 整点自动 | +19 | -1 | +18 | 1659 |
| 2026-12-24 01:08 UTC | 整点自动 | +4 | -0 | +4 | 1641 |
| 2026-12-24 00:12 UTC | 整点自动 | +2 | -0 | +2 | 1637 |
| 2026-12-24 00:08 UTC | 整点自动 | +43 | -0 | +43 | 1635 |
| 2026-12-23 23:08 UTC | 整点自动 | +1 | -0 | +1 | 1592 |
| 2026-12-23 22:08 UTC | 整点自动 | +2 | -0 | +2 | 1591 |
| 2026-12-23 21:08 UTC | 整点自动 | +14 | -0 | +14 | 1589 |
| 2026-12-23 20:08 UTC | 整点自动 | +0 | -1 | -1 | 1575 |
| 2026-12-23 19:34 UTC | 整点自动 | +2 | -0 | +2 | 1576 |
| 2026-12-23 19:08 UTC | 整点自动 | +10 | -2 | +8 | 1574 |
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
