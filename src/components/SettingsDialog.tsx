import { useState } from 'react'
import { Check, Copy, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react'
import type { MonitorStatus } from '@/types/monitor'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { formatDateTime, formatNumber } from '@/lib/format'
import { GITHUB_WORKFLOW_URL } from '@/lib/mode'
import { useI18n } from '@/i18n/useI18n'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  status: MonitorStatus
  busy: boolean
  onSave: (payload: Record<string, unknown>) => Promise<boolean>
  onNotify: (text: string, tone?: 'ok' | 'warn') => void
  staticMode?: boolean
}

export function SettingsDialog({ open, onOpenChange, status, busy, onSave, onNotify, staticMode = false }: Props) {
  if (staticMode) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="border-[var(--line)] bg-[var(--surface)] p-6 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-[var(--ink)]">公网版运行说明</DialogTitle>
            <DialogDescription className="text-sm muted-text">
              本站托管在 Cloudflare Pages，由 GitHub Actions 定时扫描并自动发布。
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 space-y-3 text-xs leading-relaxed muted-text">
            <div className="rounded-xl bg-[var(--surface-soft)] p-4 text-[var(--ink)]">
              <div className="text-sm font-semibold">每小时自动运行（云端）</div>
              <p className="mt-1 muted-text">GitHub Actions 定时表达式 <code className="font-mono-code">7 * * * *</code>，每小时第 7 分钟执行；与访问者电脑是否开机无关。</p>
            </div>
            <div className="space-y-1.5">
              <p>最近完成的数据快照：{formatDateTime(status.summary.lastCompletedAt, true)}</p>
              <p>当前已核验仓库：{formatNumber(status.summary.verifiedCount)} 个（含 {formatNumber(status.summary.snapshotCount)} 份真实历史快照）</p>
              <p>下次预计云端运行：{formatDateTime(status.schedule.nextRunAt, true)}（GitHub 公共任务可能有数分钟排队延迟）</p>
            </div>
            <p>云端扫描使用 GitHub Actions 内置令牌与 GitHub Secrets 中的 Cloudflare Pages 部署凭据，网页本身不保存任何密钥。</p>
            <a href={GITHUB_WORKFLOW_URL} target="_blank" rel="noreferrer" className="btn-primary mt-2 flex min-h-11 items-center justify-center gap-2 px-4 text-xs">
              前往 GitHub 工作流页（登录后可手动 Run workflow） ↗
            </a>
          </div>
        </DialogContent>
      </Dialog>
    )
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto border-[var(--line)] bg-[var(--surface)] p-6 sm:max-w-xl">
        <SettingsForm status={status} busy={busy} onSave={onSave} onNotify={onNotify} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function SettingsForm({
  status,
  busy,
  onSave,
  onNotify,
  onDone,
}: Omit<Props, 'open' | 'onOpenChange'> & { onDone: () => void }) {
  const { t, lang } = useI18n()
  const [scheduleEnabled, setScheduleEnabled] = useState(() => status.settings.scheduleEnabled)
  const [authPreference, setAuthPreference] = useState(() => status.settings.authPreference)
  const [verifyLimit, setVerifyLimit] = useState(() => String(status.settings.verifyLimit))
  const [token, setToken] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleSave = async () => {
    const ok = await onSave({
      scheduleEnabled,
      authPreference,
      verifyLimit: Number(verifyLimit),
    })
    if (ok) onDone()
  }

  const handleApplyToken = async () => {
    if (!token.trim()) {
      onNotify('请先粘贴 GitHub Token', 'warn')
      return
    }
    const ok = await onSave({ token: token.trim() })
    if (ok) setToken('')
  }

  const copyEnvSnippet = async () => {
    try {
      await navigator.clipboard.writeText('# 在 app/.env.local 中写入，重启 npm run dev 后生效\nGITHUB_TOKEN=你的GitHubToken\n')
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      onNotify('浏览器限制了剪贴板访问，请手动创建 app/.env.local', 'warn')
    }
  }

  const rateEntries = [
    ['search', t('仓库搜索')],
    ['code_search', t('代码搜索')],
    ['core', t('核心读取')],
  ] as const

  return (
        <>
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-[var(--ink)]">{t('监测与 GitHub 连接设置')}</DialogTitle>
          <DialogDescription className="text-sm muted-text">
            {t('调整整点自动任务、候选核验预算和 GitHub 认证方式。所有设置保存在本机。')}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-xl bg-[var(--surface-soft)] p-4">
              <div>
                <div className="text-sm font-medium">{t('每小时整点自动采集')}</div>
                <p className="mt-0.5 text-xs muted-text">{t('服务运行时，每个小时 :00 自动查询 GitHub 并写入快照')}</p>
              </div>
              <Switch
                checked={scheduleEnabled}
                onCheckedChange={setScheduleEnabled}
                aria-label="{t('每小时整点自动采集')}"
              />
            </div>

            <div>
              <label htmlFor="verify-limit" className="block text-sm font-medium">{t('单轮新候选核验上限')}</label>
              <select
                id="verify-limit"
                value={verifyLimit}
                onChange={(e) => setVerifyLimit(e.target.value)}
                className="input-shell mt-2 min-h-11 w-full px-3 text-sm cursor-pointer"
              >
                <option value="800">{t('800 个（较快，约 1–2 分钟）')}</option>
                <option value="1200">{t('1200 个（均衡）')}</option>
                <option value="1600">{t('1600 个（推荐，覆盖更全）')}</option>
                <option value="2200">{t('2200 个（更深，耗时更长）')}</option>
              </select>
              <p className="mt-1.5 text-xs muted-text">{t('已核验过的仓库会优先复检，不计入此上限，确保撤换许可及时反映。')}</p>
            </div>

            <fieldset>
              <legend className="text-sm font-medium">{t('GitHub 认证策略')}</legend>
              <div className="mt-2 space-y-2">
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--line)] p-3">
                  <input
                    type="radio"
                    name="auth-pref"
                    checked={authPreference === 'auto'}
                    onChange={() => setAuthPreference('auto')}
                    className="mt-1 accent-[var(--signal)]"
                  />
                  <span className="text-xs leading-relaxed">
                    <strong className="block text-sm font-medium">{t('自动使用凭据（推荐）')}</strong>
                    {t('依次尝试：临时令牌 → GITHUB_TOKEN 环境变量 → 本机 gh 登录。可启用全站代码检索和更高额度。')}
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--line)] p-3">
                  <input
                    type="radio"
                    name="auth-pref"
                    checked={authPreference === 'anonymous'}
                    onChange={() => setAuthPreference('anonymous')}
                    className="mt-1 accent-[var(--signal)]"
                  />
                  <span className="text-xs leading-relaxed">
                    <strong className="block text-sm font-medium">{t('仅匿名请求')}</strong>
                    {t('不携带任何令牌；GitHub 匿名搜索每分钟限 10 次（共享 IP 常已耗尽），覆盖与速度受限。')}
                  </span>
                </label>
              </div>
            </fieldset>

            <div className="flex justify-end gap-2 border-t border-[var(--line)] pt-4">
              <button
                type="button"
                onClick={onDone}
                className="btn-secondary min-h-11 px-4 text-xs cursor-pointer"
              >{t('取消')}</button>
              <button
                type="button"
                disabled={busy}
                onClick={handleSave}
                className="btn-primary min-h-11 px-5 text-xs cursor-pointer"
              >
                {busy ? t('保存中…') : t('保存设置')}
              </button>
            </div>
          </div>

          <div className="border-t border-[var(--line)] pt-5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <KeyRound className="h-4 w-4 text-[var(--signal)]" />
              {t('GitHub 临时令牌（仅驻留内存）')}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed muted-text">
              {lang === 'zh' ? '当前状态：' : 'Current status: '}
              {status.auth.authenticated
                ? (lang === 'zh' ? `已认证为 ${status.auth.login}（来源：${status.auth.source}）` : `${status.auth.login} via ${status.auth.source}`)
                : (lang === 'zh' ? '匿名访问' : 'anonymous')}
              。{t('临时令牌只在当前 Node 服务进程中有效，重启后失效，不写入 state.json。')}
            </p>
            <div className="relative mt-3">
              <input
                type={showToken ? 'text' : 'password'}
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder={lang === 'zh' ? '粘贴 GitHub Personal Access Token（公开仓库只读即可）' : 'Paste a GitHub Personal Access Token (public read is enough)'}
                autoComplete="off"
                aria-label={lang === 'zh' ? 'GitHub 临时令牌' : 'Temporary GitHub token'}
                className="input-shell min-h-11 w-full py-2 pl-3 pr-24 font-mono-code text-xs"
              />
              <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center">
                <button
                  type="button"
                  onClick={() => setShowToken((v) => !v)}
                  aria-label={showToken ? '隐藏令牌' : '显示令牌'}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
                >
                  {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || !token.trim()}
                onClick={handleApplyToken}
                className="btn-primary min-h-10 px-3.5 text-xs cursor-pointer"
              >
                <ShieldCheck className="mr-1.5 inline h-3.5 w-3.5" />
                {t('验证并启用')}
              </button>
              <button
                type="button"
                disabled={busy || status.auth.source !== 'session'}
                onClick={() => void onSave({ clearToken: true })}
                className="btn-secondary min-h-10 px-3.5 text-xs cursor-pointer"
              >
                {t('清除临时令牌')}
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-[var(--surface-soft)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium">{t('持久化配置（写入 app/.env.local 后重启服务）')}</span>
                <button
                  type="button"
                  onClick={copyEnvSnippet}
                  className="inline-flex min-h-8 items-center gap-1 text-xs text-[var(--signal)] hover:underline cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? t('已复制') : t('复制模板')}
                </button>
              </div>
              <code className="font-mono-code mt-2 block text-[11px] text-[var(--muted)]">{lang === 'zh' ? 'GITHUB_TOKEN=…（仅保留在服务端本地文件）' : 'GITHUB_TOKEN=… (local server file only)'}</code>
            </div>
          </div>

          <div className="border-t border-[var(--line)] pt-4">
            <div className="text-xs font-semibold muted-text">{t('GitHub API 实时配额（最近观测）')}</div>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {rateEntries.map(([key, label]) => {
                const r = status.rateLimits[key]
                return (
                  <div key={key} className="rounded-lg border border-[var(--line)] p-2.5 text-xs">
                    <div className="muted-text">{label}</div>
                    <div className="font-num mt-1 font-semibold">
                      {r ? `${r.remaining} / ${r.limit}` : t('尚未请求')}
                    </div>
                    {r && <div className="mt-0.5 text-[10px] muted-text">{t('重置')} {formatDateTime(new Date(r.reset * 1000).toISOString(), false, lang)}</div>}
                  </div>
                )
              })}
            </div>
            <p className="mt-3 text-[11px] muted-text">
              {lang === 'zh' ? `累计候选池：${formatNumber(status.summary.candidateCount)} · 请求仅发往 GitHub 官方域名` : `Candidate pool: ${formatNumber(status.summary.candidateCount)} · requests only go to official GitHub domains`}
            </p>
          </div>
        </div>
        </>
  )
}
