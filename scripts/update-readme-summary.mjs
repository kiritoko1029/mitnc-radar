import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MonitorService } from '../server/monitor.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const README_PATH = path.join(ROOT, 'README.md');
const START = '<!-- MITNC-CHANGES:START -->';
const END = '<!-- MITNC-CHANGES:END -->';

const fmtUtc = (iso) => new Date(iso).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
const link = (fullName) => `[\`${fullName}\`](https://github.com/${fullName})`;

function repoLine(r, isRemoval = false) {
  const stars = r.stars != null ? `（★ ${r.stars}）` : '';
  const extra = isRemoval && r.licensePath ? ` — 原文件 \`${r.licensePath}\`` : '';
  return `- ${link(r.fullName)}${stars}${extra}`;
}

const service = new MonitorService();
const status = service.getStatus();
service.dispose();

const changes = status.changes || [];
const snapshots = status.snapshots || [];
const latest = changes[0] || null;
const lines = [];

lines.push(`> 由每小时定时扫描自动更新 · 最近数据完成时间：**${fmtUtc(status.summary.lastCompletedAt)}** · 当前已核验采用仓库：**${status.summary.verifiedCount}** 个（含发起仓库）。`);
lines.push('');
if (latest) {
  lines.push(`### 最近一轮变更（${fmtUtc(latest.fromAt)} → ${fmtUtc(latest.toAt)}）`);
  lines.push('');
  lines.push(`- **新增采用：** +${latest.addedCount} 个`);
  lines.push(`- **撤换 / 移除：** -${latest.removedCount} 个`);
  lines.push(`- **净变化：** ${latest.netChange >= 0 ? '+' : ''}${latest.netChange} 个`);
  lines.push('');
  lines.push('#### 新增名单（最多展示前 25 个）');
  lines.push('');
  if (latest.addedRepos.length) lines.push(...latest.addedRepos.slice(0, 25).map((r) => repoLine(r)));
  else lines.push('本轮无新确认的采用仓库。');
  lines.push('');
  lines.push('#### 撤换 / 移除名单');
  lines.push('');
  if (latest.removedRepos.length) lines.push(...latest.removedRepos.slice(0, 25).map((r) => repoLine(r, true)));
  else lines.push('本轮未观察到已核验仓库撤换许可证。');
  lines.push('');
  lines.push('### 最近扫描区间汇总');
  lines.push('');
  lines.push('| 完成时间 | 触发方式 | 新增 | 撤换/移除 | 净变化 | 核验后总数 |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: |');
  const triggerMap = { initial: '初始基线', scheduled: '整点自动', manual: '手动扫描' };
  for (const c of changes.slice(0, 10)) {
    lines.push(`| ${fmtUtc(c.toAt)} | ${triggerMap[c.trigger] || c.trigger} | +${c.addedCount} | -${c.removedCount} | ${c.netChange >= 0 ? '+' : ''}${c.netChange} | ${c.verifiedCount} |`);
  }
} else {
  lines.push('首个真实基线已建立，下一轮扫描完成后此处自动生成新增与撤换名单。');
  lines.push('');
  lines.push(`当前基线收录 **${snapshots.at(-1)?.verifiedCount ?? status.summary.verifiedCount}** 个已核验仓库。`);
}

const block = `${START}\n${lines.join('\n')}\n${END}`;
const old = fs.readFileSync(README_PATH, 'utf8');
if (!old.includes(START) || !old.includes(END)) {
  throw new Error('README 中缺少 MITNC-CHANGES 标记');
}
const updated = old.replace(new RegExp(`${START}[\\s\\S]*?${END}`), () => block);
fs.writeFileSync(README_PATH, updated, 'utf8');
console.log('README hourly changes updated, latest:', latest ? `${latest.addedCount}+/${latest.removedCount}-` : 'baseline');
