import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Resvg } from '@resvg/resvg-js';
import { MonitorService } from '../server/monitor.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const SITE_URL = 'https://mitnc-radar.laveu.de';

const service = new MonitorService();
const status = service.getStatus();
service.dispose();

const count = status.summary.verifiedCount;
const formattedCount = count.toLocaleString('en-US');
const latestChange = (status.changes || [])[0];
const delta = status.summary.deltaFromPrevious;
const added = latestChange ? latestChange.addedCount : (delta != null && delta > 0 ? delta : 0);
const removed = latestChange ? latestChange.removedCount : (delta != null && delta < 0 ? -delta : 0);
const net = added - removed;
const version = Date.parse(status.summary.lastCompletedAt || '') || Date.now();

const deltaLabel = `${net >= 0 ? '+' : ''}${net} vs previous scan`;
const detailLabel = `+${added} added · ${removed} removed`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#36574c" stroke-width="1" stroke-opacity="0.32"/>
    </pattern>
    <radialGradient id="glow" cx="82%" cy="38%" r="55%">
      <stop offset="0%" stop-color="#2e5d4e" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#142521" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="#142521"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <!-- Right radar graphic -->
  <g transform="translate(1000 292)" opacity="0.95">
    <circle r="212" fill="none" stroke="#7fb3a0" stroke-opacity="0.24" stroke-width="1.6"/>
    <circle r="150" fill="none" stroke="#7fb3a0" stroke-opacity="0.28" stroke-width="1.6"/>
    <circle r="84" fill="none" stroke="#7fb3a0" stroke-opacity="0.34" stroke-width="1.6"/>
    <line x1="-228" y1="0" x2="228" y2="0" stroke="#7fb3a0" stroke-opacity="0.16" stroke-width="1"/>
    <line x1="0" y1="-228" x2="0" y2="228" stroke="#7fb3a0" stroke-opacity="0.16" stroke-width="1"/>
    <path d="M0 0 L186 -112 A217 217 0 0 0 124 -181 Z" fill="#ef6242" fill-opacity="0.16"/>
    <line x1="0" y1="0" x2="186" y2="-112" stroke="#ef6242" stroke-width="3" stroke-linecap="round"/>
    <circle cx="126" cy="-78" r="8" fill="#ef6242"/>
    <circle cx="-96" cy="104" r="5" fill="#8ae8c5"/>
    <circle cx="0" cy="0" r="5" fill="#d5e5de"/>
  </g>

  <!-- Brand header -->
  <g transform="translate(72 54)">
    <rect width="54" height="54" rx="14" fill="#1f3b33" stroke="#3d6759"/>
    <circle cx="27" cy="27" r="17" fill="none" stroke="#cbe4da" stroke-opacity="0.55" stroke-width="1.8"/>
    <circle cx="27" cy="27" r="10" fill="none" stroke="#cbe4da" stroke-opacity="0.38" stroke-width="1.6"/>
    <line x1="27" y1="27" x2="42" y2="13" stroke="#ef6242" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="37" cy="19" r="3.5" fill="#ef6242"/>
  </g>
  <text x="142" y="92" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="38" font-weight="700" fill="#f2f7f5">MITNC Radar</text>
  <rect x="936" y="60" width="192" height="42" rx="21" fill="#1e3a32" stroke="#3b6657"/>
  <text x="1032" y="87" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="18" font-weight="700" fill="#9fe4c9" letter-spacing="1">HOURLY UPDATED</text>

  <!-- Main counter -->
  <text x="72" y="196" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="25" font-weight="700" fill="#9cc4b6" letter-spacing="4">VERIFIED PUBLIC REPOSITORIES</text>
  <text x="66" y="368" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="152" font-weight="700" fill="#f5faf8" letter-spacing="-5">${formattedCount}</text>

  <!-- Change pills -->
  <rect x="72" y="406" width="286" height="50" rx="25" fill="#1f4639" stroke="#3e7d66"/>
  <text x="215" y="438" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="#8ee8c5">${deltaLabel}</text>
  <rect x="374" y="406" width="304" height="50" rx="25" fill="#2b2f28" stroke="#6f5a3c"/>
  <text x="526" y="438" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="21" font-weight="700" fill="#ffd4c7">${detailLabel}</text>

  <!-- Footer -->
  <line x1="72" y1="508" x2="1128" y2="508" stroke="#3a5c50" stroke-width="1"/>
  <text x="72" y="562" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="23" fill="#bad7cd">Hourly root LICENSE verification · MIT + NO CLAUDE</text>
  <text x="1128" y="562" text-anchor="end" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="25" font-weight="700" fill="#ff9d87">${SITE_URL.replace('https://', '')}</text>
</svg>`;

await fs.mkdir(PUBLIC_DIR, { recursive: true });
await sharp(Buffer.from(svg)).png({ quality: 92 }).toFile(path.join(PUBLIC_DIR, 'og-image.png'));

// --- Chinese OG card (resvg + bundled subset of Noto Sans SC Bold, OFL 1.1) ---
const fontPath = path.join(ROOT, 'assets', 'fonts', 'mitnc-zh-subset.ttf');
await fs.access(fontPath);

const zhSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="zgrid" width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#36574c" stroke-width="1" stroke-opacity="0.32"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="#142521"/>
  <rect width="1200" height="630" fill="url(#zgrid)"/>
  <g transform="translate(1000 292)" opacity="0.95">
    <circle r="212" fill="none" stroke="#7fb3a0" stroke-opacity="0.24" stroke-width="1.6"/>
    <circle r="150" fill="none" stroke="#7fb3a0" stroke-opacity="0.28" stroke-width="1.6"/>
    <circle r="84" fill="none" stroke="#7fb3a0" stroke-opacity="0.34" stroke-width="1.6"/>
    <line x1="-228" y1="0" x2="228" y2="0" stroke="#7fb3a0" stroke-opacity="0.16" stroke-width="1"/>
    <line x1="0" y1="-228" x2="0" y2="228" stroke="#7fb3a0" stroke-opacity="0.16" stroke-width="1"/>
    <path d="M0 0 L186 -112 A217 217 0 0 0 124 -181 Z" fill="#ef6242" fill-opacity="0.16"/>
    <line x1="0" y1="0" x2="186" y2="-112" stroke="#ef6242" stroke-width="3" stroke-linecap="round"/>
    <circle cx="126" cy="-78" r="8" fill="#ef6242"/>
    <circle cx="-96" cy="104" r="5" fill="#8ae8c5"/>
  </g>

  <g transform="translate(72 54)">
    <rect width="54" height="54" rx="14" fill="#1f3b33" stroke="#3d6759"/>
    <circle cx="27" cy="27" r="17" fill="none" stroke="#cbe4da" stroke-opacity="0.55" stroke-width="1.8"/>
    <circle cx="27" cy="27" r="10" fill="none" stroke="#cbe4da" stroke-opacity="0.38" stroke-width="1.6"/>
    <line x1="27" y1="27" x2="42" y2="13" stroke="#ef6242" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="37" cy="19" r="3.5" fill="#ef6242"/>
  </g>
  <text x="142" y="92" font-family="MITNC Radar Sans" font-size="38" font-weight="700" fill="#f2f7f5">MITNC Radar</text>
  <rect x="936" y="58" width="192" height="44" rx="22" fill="#1e3a32" stroke="#3b6657"/>
  <text x="1032" y="88" text-anchor="middle" font-family="MITNC Radar Sans" font-size="19" font-weight="700" fill="#9fe4c9">每小时自动更新</text>

  <text x="72" y="200" font-family="MITNC Radar Sans" font-size="38" font-weight="700" fill="#9cc4b6" letter-spacing="4">已核验公开仓库</text>
  <text x="66" y="372" font-family="MITNC Radar Sans" font-size="152" font-weight="700" fill="#f5faf8" letter-spacing="-4">${formattedCount}</text>

  <rect x="72" y="408" width="300" height="52" rx="26" fill="#1f4639" stroke="#3e7d66"/>
  <text x="222" y="442" text-anchor="middle" font-family="MITNC Radar Sans" font-size="23" font-weight="700" fill="#8ee8c5">较上次 ${net >= 0 ? '+' : ''}${net}</text>
  <rect x="388" y="408" width="320" height="52" rx="26" fill="#2b2f28" stroke="#6f5a3c"/>
  <text x="548" y="442" text-anchor="middle" font-family="MITNC Radar Sans" font-size="23" font-weight="700" fill="#ffd4c7">新增 ${added} · 撤换 ${removed}</text>

  <line x1="72" y1="508" x2="1128" y2="508" stroke="#3a5c50" stroke-width="1"/>
  <text x="72" y="562" font-family="MITNC Radar Sans" font-size="23" fill="#bad7cd">每小时核验根目录 LICENSE · MIT + NO CLAUDE</text>
  <text x="1128" y="562" text-anchor="end" font-family="MITNC Radar Sans" font-size="25" font-weight="700" fill="#ff9d87">${SITE_URL.replace('https://', '')}</text>
</svg>`;

const zhPng = new Resvg(zhSvg, {
  font: { fontFiles: [fontPath], loadSystemFonts: false, defaultFontFamily: 'MITNC Radar Sans' },
}).render().asPng();
await fs.writeFile(path.join(PUBLIC_DIR, 'og-image-zh.png'), zhPng);

const title = `MITNC Radar — ${formattedCount} verified repositories`;
const description = `Hourly LICENSE-text verification of MITNC-1.0 adoption on GitHub. Latest interval: +${added} added, ${removed} removed. Explore trends and hourly changes.`;
const imageUrl = `${SITE_URL}/og-image.png?v=${version}`;
const zhTitle = `MITNC Radar — ${formattedCount} 个已核验仓库`;
const zhDescription = `每小时核验 GitHub 根目录 LICENSE 原文。本轮新增 ${added} 个、撤换 ${removed} 个，实时追踪 MITNC-1.0 采用趋势与每小时变更。`;

await Promise.all([
  fs.writeFile(path.join(PUBLIC_DIR, 'og-meta.json'), JSON.stringify({ version: String(version), title, description, imageUrl, url: `${SITE_URL}/` }, null, 2), 'utf8'),
  fs.writeFile(path.join(PUBLIC_DIR, 'og-meta-zh.json'), JSON.stringify({ version: String(version), title: zhTitle, description: zhDescription, imageUrl: `${SITE_URL}/og-image-zh.png?v=${version}`, url: `${SITE_URL}/zh` }, null, 2), 'utf8'),
]);

console.log(`OG card generated: ${formattedCount} verified repos, version=${version}`);
