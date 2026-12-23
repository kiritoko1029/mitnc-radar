import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DATA_DIR = path.resolve(MODULE_DIR, '..', 'data');
const OFFICIAL_REPO = 'the-shop/mitnc';
const DEFAULT_LICENSE_PATHS = ['LICENSE', 'LICENSE.md', 'LICENSE.txt'];
const USER_AGENT = 'MITNC-Radar-Monitor/1.0';
const MAX_LICENSE_BYTES = 600_000;

export const MITNC_QUERIES = {
  readme: '"LicenseRef-MITNC-1.0" in:readme fork:false',
  topic: 'topic:mitnc fork:false',
  meta: 'mitnc in:name,description fork:false',
  codeSpdx: '"SPDX-License-Identifier: LicenseRef-MITNC-1.0"',
  codeTitle: '"MIT + NO CLAUDE License (MITNC-1.0)" filename:LICENSE',
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nowIso() {
  return new Date().toISOString();
}

function cleanText(value, max = 500) {
  if (typeof value !== 'string') return '';
  return value.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function isValidFullName(name) {
  return typeof name === 'string' && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(name);
}

function rawUrl(fullName, branch, licensePath) {
  const branchPart = String(branch || 'HEAD')
    .split('/')
    .map(encodeURIComponent)
    .join('/');
  return `https://raw.githubusercontent.com/${fullName}/${branchPart}/${licensePath
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
}

export function isRootLicensePath(filePath) {
  return typeof filePath === 'string' &&
    !filePath.includes('/') &&
    /^(license|licence)(\.(md|txt))?$/i.test(filePath);
}

export function matchMitncLicense(text) {
  if (!text || text.length < 400) return false;
  const sample = text.slice(0, MAX_LICENSE_BYTES);
  return (
    sample.includes('LicenseRef-MITNC-1.0') &&
    (sample.includes('MIT + NO CLAUDE License') || sample.includes('NO CLAUDE EXCLUSION')) &&
    sample.includes('Anthropic')
  );
}

function extractCopyright(text) {
  const match = text.match(/^Copyright[^\r\n]{0,140}/im);
  return match ? cleanText(match[0], 140) : '';
}

function nextTopOfHour(from = Date.now()) {
  const d = new Date(from);
  d.setUTCMinutes(0, 0, 0);
  return new Date(d.getTime() + 60 * 60 * 1000).toISOString();
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 128 * 1024) {
        reject(new Error('请求体过大'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!body.trim()) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('JSON 格式不正确'));
      }
    });
    req.on('error', reject);
  });
}

function csvCell(value) {
  const s = value == null ? '' : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export class MonitorService {
  constructor(options = {}) {
    this.dataDir = options.dataDir || DEFAULT_DATA_DIR;
    this.statePath = path.join(this.dataDir, 'state.json');
    this.candidates = new Map();
    this.snapshots = [];
    this.removals = [];
    this.warnings = [];
    this.rateLimits = {};
    this.searchTimestamps = { search: [], code_search: [] };
    this.memoryToken = null;
    this.ghTokenCache = null;
    this.ghTokenCheckedAt = 0;
    this.authProfile = { authenticated: false, login: null, source: 'anonymous', checkedAt: null };
    this.settings = {
      scheduleEnabled: true,
      authPreference: 'auto', // auto | anonymous
      verifyLimit: 1600,
    };
    this.schedule = { nextRunAt: nextTopOfHour(), lastScheduledRunAt: null };
    this.run = {
      running: false,
      runId: null,
      trigger: null,
      phase: 'idle',
      startedAt: null,
      completedAt: null,
      durationMs: null,
      discovered: 0,
      newCandidates: 0,
      candidatePool: 0,
      targetCount: 0,
      toCheck: 0,
      checked: 0,
      verifiedFound: 0,
      removed: 0,
      message: '尚未开始扫描',
    };
    this.lastScanTotals = {
      readmeRepoCount: null,
      topicRepoCount: null,
      metaRepoCount: null,
      codeSpdxFileCount: null,
    };
    this.lastCodeNote = '';
    this.lastAuthLabel = 'anonymous';
    this.currentRunRemoved = [];
    this.timer = null;
    this.saveChain = Promise.resolve();
    this.lastManualStartAt = 0;
    this.disposed = false;
    this.loadEnvFile();
    this.loadState();
  }

  loadEnvFile() {
    for (const name of ['.env.local', '.env']) {
      const file = path.resolve(MODULE_DIR, '..', name);
      try {
        if (fs.existsSync(file) && typeof process.loadEnvFile === 'function') {
          process.loadEnvFile(file);
        }
      } catch {
        // Ignore malformed optional env files; explicit process env still works.
      }
    }
  }

  loadState() {
    try {
      if (!fs.existsSync(this.statePath)) return;
      const raw = JSON.parse(fs.readFileSync(this.statePath, 'utf8'));
      if (raw.settings && typeof raw.settings === 'object') {
        this.settings = { ...this.settings, ...raw.settings };
      }
      if (Array.isArray(raw.candidates)) {
        for (const item of raw.candidates) {
          if (item && isValidFullName(item.fullName)) {
            this.candidates.set(item.fullName.toLowerCase(), item);
          }
        }
      }
      if (Array.isArray(raw.snapshots)) this.snapshots = raw.snapshots.slice(-2000);
      if (Array.isArray(raw.removals)) this.removals = raw.removals.slice(0, 200);
      if (raw.lastScanTotals) this.lastScanTotals = { ...this.lastScanTotals, ...raw.lastScanTotals };
      if (raw.rateLimits) this.rateLimits = raw.rateLimits;
      const lastCompleted = this.snapshots.at(-1)?.completedAt;
      this.run.completedAt = lastCompleted || null;
      this.schedule.nextRunAt = raw.schedule?.nextRunAt || nextTopOfHour();
    } catch (error) {
      this.warnings.push(`读取本地缓存失败，已使用空缓存启动：${error.message}`);
    }
  }

  persist() {
    const payload = {
      version: 1,
      savedAt: nowIso(),
      settings: this.settings,
      schedule: this.schedule,
      candidates: Array.from(this.candidates.values()),
      snapshots: this.snapshots,
      removals: this.removals,
      lastScanTotals: this.lastScanTotals,
      rateLimits: this.rateLimits,
    };
    this.saveChain = this.saveChain
      .then(async () => {
        await fsp.mkdir(this.dataDir, { recursive: true });
        const tmp = `${this.statePath}.${process.pid}.tmp`;
        await fsp.writeFile(tmp, JSON.stringify(payload), 'utf8');
        await fsp.rename(tmp, this.statePath);
      })
      .catch((error) => {
        this.warnings.push(`保存状态失败：${error.message}`);
        this.warnings = this.warnings.slice(-20);
      });
    return this.saveChain;
  }

  async start() {
    await this.resolveAuthProfile();
    this.schedule.nextRunAt = nextTopOfHour();
    const lastCompleted = this.snapshots.at(-1)?.completedAt;
    const ageMs = lastCompleted ? Date.now() - Date.parse(lastCompleted) : Infinity;
    if (ageMs > 65 * 60 * 1000 && !this.run.running) {
      setTimeout(() => {
        this.startScan('scheduled').catch(() => {});
      }, 1200);
    }
    this.scheduleTimer();
  }

  scheduleTimer() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.schedule.nextRunAt = nextTopOfHour();
    if (!this.settings.scheduleEnabled || this.disposed) return;
    const delay = Math.max(1000, Date.parse(this.schedule.nextRunAt) - Date.now());
    this.timer = setTimeout(async () => {
      this.schedule.lastScheduledRunAt = nowIso();
      if (this.settings.scheduleEnabled && !this.run.running) {
        try {
          await this.startScan('scheduled');
        } catch (error) {
          this.warnings.push(`整点自动扫描失败：${error.message}`);
        }
      }
      this.scheduleTimer();
    }, delay);
    if (typeof this.timer.unref === 'function') this.timer.unref();
  }

  dispose() {
    this.disposed = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  async getGhToken() {
    if (this.ghTokenCache && Date.now() - this.ghTokenCheckedAt < 10 * 60 * 1000) {
      return this.ghTokenCache;
    }
    try {
      const { stdout } = await execFileAsync('gh', ['auth', 'token'], { timeout: 6000 });
      this.ghTokenCache = stdout.trim() || null;
    } catch {
      this.ghTokenCache = null;
    }
    this.ghTokenCheckedAt = Date.now();
    return this.ghTokenCache;
  }

  async getToken() {
    if (this.settings.authPreference === 'anonymous') return { token: null, source: 'anonymous' };
    if (this.memoryToken) return { token: this.memoryToken, source: 'session' };
    const envToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || null;
    if (envToken) return { token: envToken, source: 'env' };
    const ghToken = await this.getGhToken();
    if (ghToken) return { token: ghToken, source: 'gh' };
    return { token: null, source: 'anonymous' };
  }

  async resolveAuthProfile(force = false) {
    if (!force && this.authProfile.checkedAt && Date.now() - Date.parse(this.authProfile.checkedAt) < 10 * 60 * 1000) {
      return this.authProfile;
    }
    const { token, source } = await this.getToken();
    if (!token) {
      this.authProfile = { authenticated: false, login: null, source: 'anonymous', checkedAt: nowIso() };
      return this.authProfile;
    }
    let lastError = '';
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const res = await fetch('https://api.github.com/user', {
          headers: this.githubHeaders(token),
          signal: AbortSignal.timeout(12000),
        });
        this.recordRateHeaders(res.headers);
        if (res.ok) {
          const data = await res.json();
          this.authProfile = {
            authenticated: true,
            login: data.login || 'GitHub User',
            source,
            checkedAt: nowIso(),
          };
          return this.authProfile;
        }
        lastError = `令牌验证返回 HTTP ${res.status}`;
        if (res.status === 401) break;
      } catch (error) {
        lastError = `令牌信息查询超时：${error.message}`;
      }
      if (attempt === 0) await sleep(800);
    }

    if (source === 'gh') {
      try {
        const { stdout } = await execFileAsync('gh', ['api', 'user', '--jq', '.login'], { timeout: 8000 });
        const login = stdout.trim();
        if (login) {
          this.authProfile = { authenticated: true, login, source: 'gh', checkedAt: nowIso() };
          return this.authProfile;
        }
      } catch {
        // Fall through to non-fatal token notice; requests still use token headers.
      }
    }

    this.authProfile = {
      authenticated: false,
      login: null,
      source,
      tokenLoaded: true,
      error: `${lastError}（请求仍携带已加载凭据）`,
      checkedAt: nowIso(),
    };
    return this.authProfile;
  }

  githubHeaders(token) {
    const headers = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': USER_AGENT,
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }

  recordRateHeaders(headers) {
    const resource = headers.get('x-ratelimit-resource') || 'core';
    this.rateLimits[resource] = {
      limit: Number(headers.get('x-ratelimit-limit') || 0),
      remaining: Number(headers.get('x-ratelimit-remaining') || 0),
      reset: Number(headers.get('x-ratelimit-reset') || 0),
      used: Number(headers.get('x-ratelimit-used') || 0),
      updatedAt: nowIso(),
    };
  }

  async paceSearch(kind) {
    if (kind !== 'search' && kind !== 'code_search') return;
    const list = this.searchTimestamps[kind];
    const now = Date.now();
    while (list.length && now - list[0] > 55_000) list.shift();
    const authenticated = Boolean((await this.getToken()).token);
    const maxPerWindow = kind === 'code_search' ? 8 : authenticated ? 24 : 8;
    if (list.length >= maxPerWindow) {
      const waitMs = Math.max(250, 56_000 - (now - list[0]));
      await sleep(Math.min(waitMs, 65_000));
      return this.paceSearch(kind);
    }
    const minGap = kind === 'code_search' ? 400 : authenticated ? 300 : 6500;
    if (list.length && now - list[list.length - 1] < minGap) {
      await sleep(minGap - (now - list[list.length - 1]));
    }
    list.push(Date.now());
  }

  async githubGet(apiPath, { kind = 'search', timeoutMs = 22000 } = {}) {
    const { token } = await this.getToken();
    await this.paceSearch(kind);
    const url = apiPath.startsWith('https://') ? apiPath : `https://api.github.com${apiPath}`;
    const res = await fetch(url, {
      headers: this.githubHeaders(token),
      signal: AbortSignal.timeout(timeoutMs),
    });
    this.recordRateHeaders(res.headers);
    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text.slice(0, 200) };
    }
    if (!res.ok) {
      const err = new Error(data.message || `GitHub API HTTP ${res.status}`);
      err.status = res.status;
      err.reset = Number(res.headers.get('x-ratelimit-reset') || 0);
      err.retryAfter = Number(res.headers.get('retry-after') || 0);
      err.resource = res.headers.get('x-ratelimit-resource') || kind;
      throw err;
    }
    return data;
  }

  mapRepoItem(item, source, extraPaths = []) {
    if (!item || !isValidFullName(item.full_name)) return null;
    const key = item.full_name.toLowerCase();
    const existing = this.candidates.get(key);
    const now = nowIso();
    const spdx = item.license?.spdx_id || (item.license ? 'NOASSERTION' : null);
    const merged = {
      fullName: item.full_name,
      stars: typeof item.stargazers_count === 'number' ? item.stargazers_count : existing?.stars ?? null,
      language: item.language || existing?.language || null,
      description: cleanText(item.description || existing?.description || '', 320),
      topics: Array.isArray(item.topics) && item.topics.length ? item.topics.slice(0, 12) : existing?.topics || [],
      defaultBranch: item.default_branch || existing?.defaultBranch || 'HEAD',
      githubLicense: spdx || existing?.githubLicense || null,
      htmlUrl: item.html_url || existing?.htmlUrl || `https://github.com/${item.full_name}`,
      pushedAt: item.pushed_at || existing?.pushedAt || null,
      createdAt: item.created_at || existing?.createdAt || null,
      updatedAt: item.updated_at || existing?.updatedAt || null,
      sources: Array.from(new Set([...(existing?.sources || []), source])),
      firstSeenAt: existing?.firstSeenAt || now,
      lastSeenAt: now,
      lastCheckedAt: existing?.lastCheckedAt || null,
      firstVerifiedAt: existing?.firstVerifiedAt || null,
      lastVerifiedAt: existing?.lastVerifiedAt || null,
      verified: Boolean(existing?.verified),
      licensePath: extraPaths[0] || existing?.licensePath || null,
      copyright: existing?.copyright || '',
      stale: Boolean(existing?.stale),
      checkError: existing?.checkError || null,
      starsUnknown: item.stargazers_count == null && existing?.stars == null,
    };
    const isNew = !existing;
    this.candidates.set(key, merged);
    return { candidate: merged, isNew };
  }

  mapCodeItem(item) {
    const repo = item?.repository;
    if (!repo || !isValidFullName(repo.full_name)) return null;
    if (!isRootLicensePath(item.path)) return null;
    const pseudoItem = {
      full_name: repo.full_name,
      html_url: repo.html_url || `https://github.com/${repo.full_name}`,
      default_branch: repo.default_branch || undefined,
      description: undefined,
      stargazers_count: typeof repo.stargazers_count === 'number' ? repo.stargazers_count : undefined,
    };
    return this.mapRepoItem(pseudoItem, 'code', [item.path]);
  }

  async runSearchQuery({ query, source, maxPages, sort, order, onTotal }) {
    let page = 1;
    let totalPages = 1;
    let fetchedPages = 0;
    const warnings = [];
    while (page <= maxPages && page <= totalPages) {
      const params = new URLSearchParams({
        q: query,
        per_page: '100',
        page: String(page),
      });
      if (sort) params.set('sort', sort);
      if (order) params.set('order', order);
      try {
        const data = await this.githubGet(`/search/repositories?${params}`, { kind: 'search' });
        if (page === 1) {
          onTotal?.(data.total_count ?? 0);
          totalPages = Math.max(1, Math.ceil((data.total_count || 0) / 100));
          totalPages = Math.min(totalPages, 10); // GitHub Search caps at first 1,000 results.
        }
        const items = Array.isArray(data.items) ? data.items : [];
        if (!items.length) break;
        for (const item of items) this.mapRepoItem(item, source);
        fetchedPages += 1;
        this.run.discovered += items.length;
      } catch (error) {
        const msg = `${source} 第 ${page} 页：${error.message}`;
        warnings.push(msg);
        if (error.status === 403 || error.status === 429 || error.status === 422) {
          break;
        }
      }
      page += 1;
    }
    return { pagesFetched: fetchedPages, warnings };
  }

  async discover() {
    this.run.phase = 'discovering';
    this.run.message = '正在通过 GitHub 官方搜索 API 汇集候选仓库…';
    const authenticated = Boolean((await this.getToken()).token);
    this.lastAuthLabel = authenticated ? 'github-token' : 'anonymous';
    this.lastCodeNote = '';
    const runWarnings = [];
    let newCount = 0;
    const beforeSize = this.candidates.size;

    const queries = authenticated
      ? [
          { query: MITNC_QUERIES.readme, source: 'readme-spdx', maxPages: 10, sort: 'updated', order: 'desc', onTotal: (n) => (this.lastScanTotals.readmeRepoCount = n) },
          { query: `${MITNC_QUERIES.readme}`, source: 'readme-stars', maxPages: 2, sort: 'stars', order: 'desc' },
          { query: MITNC_QUERIES.topic, source: 'topic', maxPages: 4, onTotal: (n) => (this.lastScanTotals.topicRepoCount = n) },
          { query: MITNC_QUERIES.meta, source: 'repo-meta', maxPages: 2, onTotal: (n) => (this.lastScanTotals.metaRepoCount = n) },
        ]
      : [
          { query: MITNC_QUERIES.topic, source: 'topic', maxPages: 2, onTotal: (n) => (this.lastScanTotals.topicRepoCount = n) },
          { query: MITNC_QUERIES.readme, source: 'readme-spdx', maxPages: 4, sort: 'updated', order: 'desc', onTotal: (n) => (this.lastScanTotals.readmeRepoCount = n) },
          { query: MITNC_QUERIES.meta, source: 'repo-meta', maxPages: 1, onTotal: (n) => (this.lastScanTotals.metaRepoCount = n) },
        ];

    for (const q of queries) {
      if (this.disposed) break;
      const result = await this.runSearchQuery(q);
      runWarnings.push(...result.warnings);
    }

    if (authenticated) {
      // Never carry a stale code-file count from a previous environment/run.
      this.lastScanTotals.codeSpdxFileCount = null;
      // Code search discovers adopters that do not mention the SPDX id in README.
      try {
        const params = new URLSearchParams({ q: MITNC_QUERIES.codeSpdx, per_page: '100', page: '1' });
        const data = await this.githubGet(`/search/code?${params}`, { kind: 'code_search' });
        this.lastScanTotals.codeSpdxFileCount = data.total_count ?? 0;
        for (const item of data.items || []) {
          this.mapCodeItem(item);
        }
        this.run.discovered += (data.items || []).length;
      } catch (error) {
        this.lastCodeNote = '本轮 GitHub 代码检索触发限流，已跳过该辅助文件指标；主指标 LICENSE 原文核验不受影响。';
      }
      try {
        for (const page of [1, 2]) {
          const params = new URLSearchParams({ q: MITNC_QUERIES.codeTitle, per_page: '100', page: String(page) });
          const data = await this.githubGet(`/search/code?${params}`, { kind: 'code_search' });
          for (const item of data.items || []) {
            this.mapCodeItem(item);
          }
          this.run.discovered += (data.items || []).length;
        }
      } catch (error) {
        if (!this.lastCodeNote) this.lastCodeNote = '本轮扩展代码检索触发限流，已跳过；主指标 LICENSE 原文核验不受影响。';
      }
    } else {
      runWarnings.push('当前使用匿名 GitHub 请求：搜索额度较低，候选覆盖受限；本机 gh 登录或配置 GITHUB_TOKEN 后可自动启用全量 README 检索与代码检索。');
    }

    newCount = this.candidates.size - beforeSize;
    this.run.newCandidates = newCount;
    return runWarnings;
  }

  selectVerificationTargets(runStartedMs) {
    const all = Array.from(this.candidates.values());
    const knownVerified = all.filter((c) => c.verified);
    const sixHoursAgo = runStartedMs - 6 * 60 * 60 * 1000;
    const pending = all.filter((c) => {
      if (c.verified) return false;
      if (!c.lastCheckedAt) return true;
      const checkedMs = Date.parse(c.lastCheckedAt) || 0;
      const pushedMs = c.pushedAt ? Date.parse(c.pushedAt) || 0 : 0;
      return checkedMs < sixHoursAgo || pushedMs > checkedMs;
    });
    const priorityScore = (c) => {
      let score = 0;
      if (c.sources.includes('topic')) score += 30;
      if (c.githubLicense === 'NOASSERTION' || !c.githubLicense) score += 20;
      if (c.sources.includes('readme-spdx')) score += 15;
      score += Math.min(10, Math.log10((c.stars || 0) + 1) * 3);
      return score;
    };
    pending.sort((a, b) => {
      const diff = priorityScore(b) - priorityScore(a);
      if (diff !== 0) return diff;
      return (Date.parse(b.lastSeenAt || 0) || 0) - (Date.parse(a.lastSeenAt || 0) || 0);
    });
    const budget = Math.max(0, Number(this.settings.verifyLimit) || 1200);
    const selectedPending = pending.slice(0, budget);
    const knownIds = new Set(knownVerified.map((c) => c.fullName.toLowerCase()));
    const combined = [...knownVerified, ...selectedPending.filter((c) => !knownIds.has(c.fullName.toLowerCase()))];
    return { poolSize: all.length, pendingEligible: pending.length, toCheck: combined };
  }

  async fetchLicenseText(fullName, branch, licensePath, attempt = 0) {
    const url = rawUrl(fullName, branch, licensePath);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9000);
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'text/plain,*/*;q=0.8' },
        signal: ctrl.signal,
      });
      if (res.status === 404 || res.status === 410) {
        await res.body?.cancel().catch(() => {});
        return { status: res.status, definitive: true, found: false };
      }
      if (!res.ok) {
        await res.body?.cancel().catch(() => {});
        return { status: res.status, definitive: false, found: false };
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let text = '';
      let bytes = 0;
      while (bytes < MAX_LICENSE_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        text += decoder.decode(value, { stream: true });
      }
      await reader.cancel().catch(() => {});
      const found = matchMitncLicense(text);
      return { status: 200, definitive: true, found, text: found ? text : '' };
    } catch (error) {
      return { status: 0, definitive: false, found: false, error: error.name === 'AbortError' ? '读取超时' : error.message };
    } finally {
      clearTimeout(timer);
    }
  }

  async fetchLicenseTextWithRetry(fullName, branch, licensePath) {
    const first = await this.fetchLicenseText(fullName, branch, licensePath);
    if (first.definitive) return first;
    await sleep(800);
    return this.fetchLicenseText(fullName, branch, licensePath);
  }

  async verifyCandidate(candidate) {
    const now = nowIso();
    const wasVerified = Boolean(candidate.verified);
    const branch = candidate.defaultBranch || 'HEAD';
    const preferred = candidate.licensePath && isRootLicensePath(candidate.licensePath)
      ? candidate.licensePath
      : null;
    const results = [];
    let foundResult = null;

    const tryPaths = async (paths) => {
      const settled = await Promise.all(
        paths.map((p) => this.fetchLicenseTextWithRetry(candidate.fullName, branch, p).then((r) => ({ path: p, ...r }))),
      );
      results.push(...settled);
      return settled.find((r) => r.found) || null;
    };

    if (preferred) {
      const first = await tryPaths([preferred]);
      if (first) foundResult = first;
      else {
        const others = DEFAULT_LICENSE_PATHS.filter((p) => p !== preferred).slice(0, 2);
        foundResult = await tryPaths(others);
      }
    } else {
      foundResult = await tryPaths(['LICENSE', 'LICENSE.md']);
      if (!foundResult) {
        const anyDefinitive = results.some((r) => r.definitive);
        if (anyDefinitive) foundResult = await tryPaths(['LICENSE.txt']);
      }
    }

    const hadIndeterminate = results.length === 0 || results.some((r) => !r.definitive);
    candidate.lastCheckedAt = now;

    if (foundResult) {
      candidate.verified = true;
      candidate.licensePath = foundResult.path;
      candidate.firstVerifiedAt = candidate.firstVerifiedAt || now;
      candidate.lastVerifiedAt = now;
      candidate.stale = false;
      candidate.checkError = null;
      if (foundResult.text) candidate.copyright = extractCopyright(foundResult.text);
      if (candidate.stars == null || !candidate.description || candidate.defaultBranch === 'HEAD') {
        // Best-effort metadata enrichment only when token budget allows it.
        try {
          if ((await this.getToken()).token) {
            const data = await this.githubGet(`/repos/${candidate.fullName}`, { kind: 'core', timeoutMs: 8000 });
            candidate.stars = data.stargazers_count ?? candidate.stars;
            candidate.language = data.language || candidate.language;
            candidate.description = candidate.description || cleanText(data.description || '', 320);
            candidate.pushedAt = data.pushed_at || candidate.pushedAt;
            candidate.defaultBranch = data.default_branch || candidate.defaultBranch;
            candidate.topics = Array.isArray(data.topics) ? data.topics.slice(0, 12) : candidate.topics;
          }
        } catch {
          // Verification result stands even if metadata enrichment fails.
        }
      }
      this.run.verifiedFound += 1;
      return true;
    }

    if (hadIndeterminate) {
      if (wasVerified) {
        candidate.stale = true;
        candidate.checkError = '部分许可文件读取超时或受限，保留上次核验结果';
      } else {
        candidate.lastCheckedAt = null;
        candidate.checkError = '部分许可文件读取超时或受限，下轮自动重试';
      }
      return false;
    }

    candidate.verified = false;
    candidate.licensePath = null;
    candidate.stale = false;
    candidate.checkError = null;
    if (wasVerified) {
      this.run.removed += 1;
      const reason = '根目录许可证文件已移除、内容变更或读取为其他许可证';
      this.removals.unshift({
        fullName: candidate.fullName,
        htmlUrl: candidate.htmlUrl,
        checkedAt: now,
        previousPath: preferred,
        reason,
      });
      if (!Array.isArray(this.currentRunRemoved)) this.currentRunRemoved = [];
      this.currentRunRemoved.push(this.changeItem({ ...candidate, licensePath: preferred, reason }));
      this.removals = this.removals.slice(0, 200);
    }
    return false;
  }

  async runPool(items, worker, concurrency) {
    let cursor = 0;
    const workers = Array.from({ length: Math.min(concurrency, items.length || 1) }, async () => {
      while (cursor < items.length) {
        const index = cursor++;
        await worker(items[index], index);
      }
    });
    await Promise.all(workers);
  }

  async startScan(trigger = 'manual') {
    if (this.run.running) return { started: false, reason: '扫描正在进行中' };
    if (trigger === 'manual') {
      const elapsed = Date.now() - this.lastManualStartAt;
      if (elapsed < 15_000 && this.snapshots.length > 0) {
        return { started: false, reason: `手动触发过于频繁，请 ${Math.ceil((15_000 - elapsed) / 1000)} 秒后重试` };
      }
      this.lastManualStartAt = Date.now();
    this.currentRunRemoved = [];
    }

    await this.resolveAuthProfile();
    const startedAtMs = Date.now();
    const runId = `${startedAtMs.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    this.run = {
      running: true,
      runId,
      trigger,
      phase: 'discovering',
      startedAt: new Date(startedAtMs).toISOString(),
      completedAt: null,
      durationMs: null,
      discovered: 0,
      newCandidates: 0,
      candidatePool: this.candidates.size,
      targetCount: 0,
      toCheck: 0,
      checked: 0,
      verifiedFound: 0,
      removed: 0,
      message: '正在连接 GitHub 并搜索候选仓库…',
    };

    this.currentRunRemoved = [];
    // Run asynchronously; callers receive immediate progress state.
    this.executeScan(runId, trigger, startedAtMs).catch(async (error) => {
      this.run.running = false;
      this.run.phase = 'error';
      this.run.message = `扫描中止：${error.message}`;
      this.run.completedAt = nowIso();
      this.run.durationMs = Date.now() - startedAtMs;
      this.warnings.unshift(this.run.message);
      this.warnings = this.warnings.slice(0, 20);
      await this.persist();
    });

    return { started: true, runId };
  }

  async executeScan(runId, trigger, startedAtMs) {
    const runWarnings = await this.discover();
    if (this.disposed) return;
    const previousVerifiedKeys = new Set(
      Array.from(this.candidates.values()).filter((c) => c.verified).map((c) => c.fullName.toLowerCase()),
    );
    const selection = this.selectVerificationTargets(startedAtMs);
    this.run.candidatePool = selection.poolSize;
    this.run.targetCount = selection.toCheck.length;
    this.run.toCheck = selection.toCheck.length;
    this.run.phase = 'verifying';
    this.run.message = `正在逐一读取 ${selection.toCheck.length} 个候选仓库的根目录 LICENSE 原文…`;

    let saveTick = 0;
    await this.runPool(
      selection.toCheck,
      async (candidate) => {
        if (this.disposed) return;
        await this.verifyCandidate(candidate);
        this.run.checked += 1;
        saveTick += 1;
        if (saveTick % 60 === 0) {
          this.run.message = `原文核验中：已检查 ${this.run.checked}/${this.run.toCheck}，命中 ${this.run.verifiedFound} 个…`;
          this.persist();
        }
      },
      Number(process.env.MITNC_CONCURRENCY || 10),
    );

    this.run.phase = 'saving';
    this.run.message = '正在写入本地快照与仓库名录…';
    const completedAtMs = Date.now();
    const verifiedRepos = Array.from(this.candidates.values()).filter((c) => c.verified);
    const verifiedExcludingOfficial = verifiedRepos.filter(
      (c) => c.fullName.toLowerCase() !== OFFICIAL_REPO.toLowerCase(),
    ).length;

    const snapshot = {
      id: runId,
      trigger,
      startedAt: new Date(startedAtMs).toISOString(),
      completedAt: new Date(completedAtMs).toISOString(),
      durationMs: completedAtMs - startedAtMs,
      verifiedCount: verifiedRepos.length,
      verifiedExcludingOfficial,
      readmeRepoCount: this.lastScanTotals.readmeRepoCount,
      topicRepoCount: this.lastScanTotals.topicRepoCount,
      metaRepoCount: this.lastScanTotals.metaRepoCount,
      codeSpdxFileCount: this.lastScanTotals.codeSpdxFileCount,
      candidateCount: selection.poolSize,
      checkedCount: this.run.checked,
      toCheck: selection.toCheck.length,
      isBaseline: this.snapshots.length === 0,
      addedCount: this.snapshots.length === 0
        ? 0
        : verifiedRepos.filter((c) => !previousVerifiedKeys.has(c.fullName.toLowerCase())).length,
      addedRepos: this.snapshots.length === 0
        ? []
        : verifiedRepos
            .filter((c) => !previousVerifiedKeys.has(c.fullName.toLowerCase()))
            .map((c) => this.changeItem(c))
            .sort((a, b) => (b.stars || 0) - (a.stars || 0)),
      removedCount: this.snapshots.length === 0 ? 0 : this.currentRunRemoved.length,
      removedRepos: this.snapshots.length === 0 ? [] : this.currentRunRemoved.slice(),
      authMode: this.lastAuthLabel,
      warnings: runWarnings.slice(0, 8),
    };

    this.snapshots.push(snapshot);
    if (this.snapshots.length > 2000) this.snapshots = this.snapshots.slice(-2000);
    this.warnings = [...runWarnings.slice(-8), ...this.warnings].slice(0, 20);
    this.run.running = false;
    this.run.phase = 'done';
    this.run.completedAt = snapshot.completedAt;
    this.run.durationMs = snapshot.durationMs;
    this.run.message = `扫描完成：当前共 ${verifiedRepos.length} 个已核验仓库`;
    this.schedule.nextRunAt = nextTopOfHour(completedAtMs);
    this.scheduleTimer();
    await this.persist();
  }

  changeItem(c) {
    return {
      fullName: c.fullName,
      htmlUrl: c.htmlUrl || `https://github.com/${c.fullName}`,
      stars: typeof c.stars === 'number' ? c.stars : null,
      language: c.language || null,
      licensePath: c.licensePath || null,
      reason: c.reason || '',
    };
  }

  buildChanges() {
    const list = this.snapshots;
    const pool = Array.from(this.candidates.values());
    const result = [];
    for (let i = 1; i < list.length; i += 1) {
      const curr = list[i];
      const prev = list[i - 1];
      const startMs = Date.parse(prev.completedAt);
      const endMs = Date.parse(curr.completedAt);
      let added = Array.isArray(curr.addedRepos)
        ? curr.addedRepos
        : pool
            .filter((c) => c.firstVerifiedAt && Date.parse(c.firstVerifiedAt) > startMs && Date.parse(c.firstVerifiedAt) <= endMs)
            .map((c) => this.changeItem(c));
      let removed = Array.isArray(curr.removedRepos)
        ? curr.removedRepos
        : this.removals
            .filter((r) => Date.parse(r.checkedAt) > startMs && Date.parse(r.checkedAt) <= endMs)
            .map((r) => ({
              fullName: r.fullName,
              htmlUrl: r.htmlUrl,
              stars: null,
              language: null,
              licensePath: r.previousPath || null,
              reason: r.reason || '',
            }));
      added = [...added].sort((a, b) => (b.stars || 0) - (a.stars || 0));
      result.push({
        snapshotId: curr.id,
        fromAt: prev.completedAt,
        toAt: curr.completedAt,
        trigger: curr.trigger,
        addedCount: added.length,
        removedCount: removed.length,
        netChange: added.length - removed.length,
        verifiedCount: curr.verifiedCount,
        addedRepos: added,
        removedRepos: removed,
      });
    }
    return result.reverse();
  }

  publicCandidate(c) {
    return {
      fullName: c.fullName,
      owner: c.fullName.split('/')[0],
      name: c.fullName.split('/')[1],
      stars: c.stars,
      language: c.language,
      description: c.description,
      topics: c.topics || [],
      defaultBranch: c.defaultBranch || 'HEAD',
      githubLicense: c.githubLicense,
      htmlUrl: c.htmlUrl,
      licenseUrl: c.licensePath ? rawUrl(c.fullName, c.defaultBranch || 'HEAD', c.licensePath) : null,
      blobUrl: c.licensePath
        ? `https://github.com/${c.fullName}/blob/${encodeURIComponent(c.defaultBranch || 'HEAD')}/${c.licensePath
            .split('/')
            .map(encodeURIComponent)
            .join('/')}`
        : null,
      licensePath: c.licensePath,
      copyright: c.copyright || '',
      sources: c.sources || [],
      firstVerifiedAt: c.firstVerifiedAt,
      lastVerifiedAt: c.lastVerifiedAt,
      lastCheckedAt: c.lastCheckedAt,
      pushedAt: c.pushedAt,
      updatedAt: c.updatedAt,
      stale: Boolean(c.stale),
      isOfficial: c.fullName.toLowerCase() === OFFICIAL_REPO.toLowerCase(),
    };
  }

  getStatus() {
    const verifiedAll = Array.from(this.candidates.values()).filter((c) => c.verified);
    const officialCount = verifiedAll.filter((c) => c.fullName.toLowerCase() === OFFICIAL_REPO.toLowerCase()).length;
    const latest = this.snapshots.at(-1) || null;
    const previous = this.snapshots.at(-2) || null;
    const latestChecked = latest?.checkedCount ?? 0;
    const liveVerifiedCount = verifiedAll.length;
    const liveOfficialCount = officialCount;
    const totalStars = verifiedAll.reduce((sum, c) => sum + (c.stars || 0), 0);
    return {
      ok: true,
      codeNote: this.lastCodeNote,
      serverTime: nowIso(),
      settings: this.settings,
      schedule: {
        ...this.schedule,
        nextRunAt: nextTopOfHour(),
        intervalMinutes: 60,
        pausedReason: null,
      },
      auth: this.authProfile,
      rateLimits: this.rateLimits,
      run: {
        ...this.run,
        liveVerifiedCount,
        liveOfficialCount,
      },
      summary: {
        verifiedCount: liveVerifiedCount,
        verifiedExcludingOfficial: liveVerifiedCount - liveOfficialCount,
        officialRepoCount: officialCount,
        totalStars,
        latestSnapshotVerified: latest?.verifiedCount ?? null,
        deltaFromPrevious:
          latest && previous ? latest.verifiedCount - previous.verifiedCount : null,
        hasCompletedSnapshot: Boolean(latest),
        snapshotCount: this.snapshots.length,
        lastCompletedAt: latest?.completedAt || null,
        lastDurationMs: latest?.durationMs ?? this.run.durationMs,
        latestChecked: latestChecked || this.run.checked,
        latestToCheck: latest?.toCheck || this.run.toCheck,
        readmeRepoCount: this.lastScanTotals.readmeRepoCount,
        topicRepoCount: this.lastScanTotals.topicRepoCount,
        metaRepoCount: this.lastScanTotals.metaRepoCount,
        codeSpdxFileCount: this.lastScanTotals.codeSpdxFileCount,
        candidateCount: this.candidates.size,
      },
      snapshots: this.snapshots.slice(-720),
      changes: this.buildChanges().slice(0, 48),
      removals: this.removals.slice(0, 50),
      warnings: this.warnings.slice(0, 6),
      queries: MITNC_QUERIES,
    };
  }

  queryRepos(params) {
    const q = (params.get('q') || '').trim().toLowerCase();
    const language = (params.get('language') || '').trim();
    const sort = params.get('sort') || 'stars';
    const view = params.get('view') || 'verified';
    const includeOfficial = params.get('includeOfficial') !== 'false';
    const page = Math.max(1, Number(params.get('page')) || 1);
    const pageSize = Math.min(100, Math.max(5, Number(params.get('pageSize')) || 12));

    const all = Array.from(this.candidates.values());
    const languages = Array.from(
      new Set(all.filter((c) => c.verified && c.language).map((c) => c.language)),
    ).sort((a, b) => a.localeCompare(b));

    let filtered = all.filter((c) => {
      if (view === 'removed') return !c.verified && c.sources.length > 0 && Boolean(c.checkError || false);
      return c.verified;
    });
    // Removal history is stored separately to include repositories that later changed back.
    if (view === 'removed') {
      return {
        items: [],
        total: 0,
        page: 1,
        pageSize,
        languages,
      };
    }
    if (!includeOfficial) {
      filtered = filtered.filter((c) => c.fullName.toLowerCase() !== OFFICIAL_REPO.toLowerCase());
    }
    if (language) filtered = filtered.filter((c) => (c.language || '其他') === language);
    if (q) {
      filtered = filtered.filter((c) =>
        c.fullName.toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q) ||
        (c.language || '').toLowerCase().includes(q) ||
        (c.topics || []).some((t) => t.toLowerCase().includes(q)),
      );
    }
    filtered.sort((a, b) => {
      if (sort === 'recent') return (Date.parse(b.pushedAt || 0) || 0) - (Date.parse(a.pushedAt || 0) || 0);
      if (sort === 'verified') return (Date.parse(b.firstVerifiedAt || b.lastVerifiedAt || 0) || 0) - (Date.parse(a.firstVerifiedAt || a.lastVerifiedAt || 0) || 0);
      return (b.stars ?? -1) - (a.stars ?? -1);
    });
    const total = filtered.length;
    const start = (page - 1) * pageSize;
    return {
      items: filtered.slice(start, start + pageSize).map((c) => this.publicCandidate(c)),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      languages,
    };
  }
}

export async function handleApiRequest(service, req, res) {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  if (!url.pathname.startsWith('/api/')) return false;

  const sendJson = (status, payload) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(payload));
  };

  try {
    if (req.method === 'GET' && url.pathname === '/api/status') {
      sendJson(200, service.getStatus());
      return true;
    }
    if (req.method === 'GET' && url.pathname === '/api/repos') {
      sendJson(200, service.queryRepos(url.searchParams));
      return true;
    }
    if (req.method === 'GET' && url.pathname === '/api/export.csv') {
      const rows = Array.from(service.candidates.values())
        .filter((c) => c.verified)
        .sort((a, b) => (b.stars || 0) - (a.stars || 0))
        .map((c) =>
          [
            c.fullName,
            c.stars ?? '',
            c.language || '',
            c.licensePath || '',
            `https://github.com/${c.fullName}`,
            c.licensePath ? rawUrl(c.fullName, c.defaultBranch || 'HEAD', c.licensePath) : '',
            c.pushedAt || '',
            c.lastVerifiedAt || '',
            c.copyright || '',
          ]
            .map(csvCell)
            .join(','),
        );
      const header = 'repository,stars,language,license_file,repository_url,license_raw_url,pushed_at,last_verified_at,copyright\n';
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="mitnc-verified-${new Date().toISOString().slice(0, 10)}.csv"`);
      res.end('\uFEFF' + header + rows.join('\n'));
      return true;
    }
    if (req.method === 'POST' && url.pathname === '/api/refresh') {
      await readJsonBody(req);
      const result = await service.startScan('manual');
      sendJson(result.started ? 202 : 409, { ...result, status: service.getStatus() });
      return true;
    }
    if (req.method === 'POST' && url.pathname === '/api/settings') {
      const body = await readJsonBody(req);
      let message = '设置已保存';
      if (typeof body.scheduleEnabled === 'boolean') {
        service.settings.scheduleEnabled = body.scheduleEnabled;
        service.scheduleTimer();
      }
      if (body.authPreference === 'auto' || body.authPreference === 'anonymous') {
        service.settings.authPreference = body.authPreference;
        await service.resolveAuthProfile(true);
      }
      if (body.verifyLimit != null) {
        const limit = Number(body.verifyLimit);
        if (!Number.isFinite(limit) || limit < 300 || limit > 2500) {
          sendJson(400, { ok: false, error: '核验预算需在 300–2500 之间' });
          return true;
        }
        service.settings.verifyLimit = Math.round(limit);
      }
      if (typeof body.token === 'string' && body.token.trim()) {
        const token = body.token.trim();
        try {
          const check = await fetch('https://api.github.com/user', {
            headers: service.githubHeaders(token),
            signal: AbortSignal.timeout(12000),
          });
          service.recordRateHeaders(check.headers);
          if (!check.ok) {
            sendJson(400, { ok: false, error: `GitHub 拒绝了该令牌（HTTP ${check.status}），未保存` });
            return true;
          }
          const user = await check.json();
          service.memoryToken = token;
          service.settings.authPreference = 'auto';
          service.authProfile = { authenticated: true, login: user.login, source: 'session', checkedAt: nowIso() };
          message = `临时令牌已生效（${user.login}），仅保留在当前服务内存中`;
        } catch (error) {
          sendJson(400, { ok: false, error: `验证令牌失败：${error.message}` });
          return true;
        }
      }
      if (body.clearToken === true) {
        service.memoryToken = null;
        service.ghTokenCache = null;
        service.ghTokenCheckedAt = 0;
        await service.resolveAuthProfile(true);
        message = '临时令牌已清除，已按默认凭据顺序重新识别';
      }
      await service.persist();
      sendJson(200, { ok: true, message, status: service.getStatus() });
      return true;
    }

    sendJson(404, { ok: false, error: '接口不存在' });
    return true;
  } catch (error) {
    sendJson(500, { ok: false, error: error.message || '服务内部错误' });
    return true;
  }
}
