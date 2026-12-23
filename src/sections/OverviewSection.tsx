import { useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FileCheck2,
  Github,
  Loader2,
  RefreshCw,
  Settings2,
  ShieldCheck,
} from 'lucide-react'
import type { MonitorStatus } from '@/types/monitor'
import { AnimatedNumber } from '@/components/Shared'
import { Switch } from '@/components/ui/switch'
import { IS_STATIC, GITHUB_WORKFLOW_URL } from '@/lib/mode'
import {
  formatCountdown,
  formatDateTime,
  formatDuration,
  formatNumber,
  timeAgo,
} from '@/lib/format'

interface Props {
  status: MonitorStatus
  includeOfficial: boolean
  onIncludeOfficialChange: (value: boolean) => void
  onRefresh: () => void
  onSaveSettings: (payload: Record<string, unknown>) => Promise<boolean>
  onOpenSettings: () => void
  busyAction: string | null
}

export function OverviewSection({
  status,
  includeOfficial,
  onIncludeOfficialChange,
  onRefresh,
  onSaveSettings,
  onOpenSettings,
  busyAction,
}: Props) {
  const { summary, run, schedule, settings, auth, rateLimits } = status
  const [now, setNow] = useState(() => Date.parse(status.serverTime))
  const [showAllWarnings, setShowAllWarnings] = useState(false)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const displayCount = includeOfficial ? summary.verifiedCount : summary.verifiedExcludingOfficial
  const countdown = formatCountdown(Date.parse(schedule.nextRunAt) - now)
  const progressPercent = run.phase === 'discovering'
    ? 8
    : run.toCheck > 0
      ? Math.min(100, Math.round((run.checked / run.toCheck) * 100))
      : run.phase === 'saving' ? 98 : 0
  const searchLimit = rateLimits.search
  const lastCompleted = summary.lastCompletedAt
  const warnings = showAllWarnings ? status.warnings : status.warnings.slice(0, 2)
  const tokenWorking = auth.authenticated || (searchLimit?.limit ?? 10) > 10

  return (
    <section id="overview" className="scroll-mt-24 space-y-5">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Primary verified counter */}
        <div className="hero-grid relative overflow-hidden rounded-[22px] bg-[var(--forest)] p-6 text-[oklch(0.96_0.012_165)] shadow-[0_20px_50px_oklch(0.2_0.04_172_/_0.12)] sm:p-8 lg:col-span-8">
          <svg
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 opacity-35"
            viewBox="0 0 320 320"
            aria-hidden="true"
          >
            <g className="radar-sweep" style={{ transformOrigin: '160px 160px' }}>
              <circle cx="160" cy="160" r="145" fill="none" stroke="#b7d4c9" strokeOpacity="0.28" strokeWidth="1" />
              <circle cx="160" cy="160" r="102" fill="none" stroke="#b7d4c9" strokeOpacity="0.28" strokeWidth="1" />
              <circle cx="160" cy="160" r="58" fill="none" stroke="#b7d4c9" strokeOpacity="0.28" strokeWidth="1" />
              <path d="M160 160L285 55" stroke="#ef6242" strokeWidth="2" />
              <path d="M160 160L285 55A150 150 0 0 0 215 32Z" fill="#ef6242" fillOpacity="0.1" />
            </g>
            <circle cx="224" cy="108" r="4" fill="#ef6242" />
          </svg>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-[oklch(0.87_0.025_165)]">
              {run.running ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ff8b72]" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-[#6fe3bf]" />
              )}
              {run.running ? 'GitHub 实时核验中' : '已读取 LICENSE 原文核验'}
            </div>
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-xs text-[oklch(0.85_0.025_165)]">
              <Switch
                checked={includeOfficial}
                onCheckedChange={onIncludeOfficialChange}
                aria-label="计入发起仓库 the-shop/mitnc"
                className="data-[state=checked]:bg-[#ef6242]"
              />
              计入发起仓库
            </label>
          </div>

          <div className="relative z-10 mt-8 sm:mt-10">
            <div className="text-sm font-medium tracking-wide text-[oklch(0.8_0.03_165)]">
              已采用 MITNC-1.0 的公开仓库
            </div>
            <div className="mt-2 flex flex-wrap items-end gap-x-4 gap-y-2">
              <span className="font-num text-[64px] font-semibold leading-none tracking-[-0.04em] sm:text-[88px]">
                <AnimatedNumber value={displayCount} />
              </span>
              <span className="pb-1 text-lg font-medium text-[oklch(0.78_0.03_165)]">个仓库</span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs">
              {summary.deltaFromPrevious != null ? (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium ${
                    summary.deltaFromPrevious > 0
                      ? 'bg-[#6fe3bf]/15 text-[#8af0cd]'
                      : summary.deltaFromPrevious < 0
                        ? 'bg-[#ff8b72]/15 text-[#ffab98]'
                        : 'bg-white/10 text-[oklch(0.85_0.02_165)]'
                  }`}
                >
                  {summary.deltaFromPrevious > 0 ? `+${summary.deltaFromPrevious}` : summary.deltaFromPrevious}
                  <span className="font-normal">较上次完整扫描</span>
                </span>
              ) : (
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[oklch(0.86_0.02_165)]">
                  {summary.snapshotCount > 0 ? '首个真实基线 · 下一轮起计算增量' : '基线建立中'}
                </span>
              )}
              <span className="text-[oklch(0.74_0.025_165)]">
                {lastCompleted
                  ? `上次完整写入 ${timeAgo(lastCompleted)} · 用时 ${formatDuration(summary.lastDurationMs)}`
                  : '正在建立第一份本地快照'}
              </span>
            </div>
          </div>

          <div className="relative z-10 mt-8 grid gap-4 border-t border-white/12 pt-5 sm:grid-cols-3 sm:gap-6">
            <div>
              <div className="font-mono-code text-xs text-[#a7cfc1]">LicenseRef-MITNC-1.0</div>
              <div className="mt-1 text-xs text-[oklch(0.78_0.025_165)]">有效 SPDX 自定义标识</div>
            </div>
            <div>
              <div className="font-mono-code text-xs text-[#a7cfc1]">Other / NOASSERTION</div>
              <div className="mt-1 text-xs text-[oklch(0.78_0.025_165)]">GitHub 许可证字段返回值</div>
            </div>
            <div>
              <a
                href="https://github.com/the-shop/mitnc"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#ffb09d] transition-colors hover:text-white"
              >
                发起仓库 the-shop/mitnc
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <div className="mt-1 text-xs text-[oklch(0.78_0.025_165)]">
                {includeOfficial ? '已包含在主数字中' : '已从主数字中排除'}
              </div>
            </div>
          </div>
        </div>

        {/* Scheduler control card */}
        <div className="panel flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--mint-soft)] text-[var(--mint)]">
                  <Clock3 className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="text-base font-semibold">每小时自动采集</h2>
                  <p className="text-xs muted-text">{IS_STATIC ? 'GitHub Actions 每小时 :07 自动托管' : '每个整点 :00 自动复扫 GitHub'}</p>
                </div>
              </div>
              <Switch
                checked={settings.scheduleEnabled}
                disabled={IS_STATIC}
                onCheckedChange={(checked) => void onSaveSettings({ scheduleEnabled: checked })}
                aria-label="开启或暂停每小时自动采集"
              />
            </div>

            <div className="mt-6 border-y border-[var(--line)] py-5">
              {settings.scheduleEnabled ? (
                <>
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs muted-text">距下次自动扫描</span>
                    <span className="font-num text-xs font-medium text-[var(--mint)]">{IS_STATIC ? '云端托管' : '运行中'}</span>
                  </div>
                  <div className="font-num mt-1 text-4xl font-semibold tracking-tight text-[var(--ink)]">
                    {countdown}
                  </div>
                  <div className="mt-1 text-xs muted-text">
                    {IS_STATIC ? '云端计划 ' : '预计 '}{formatDateTime(schedule.nextRunAt)} 启动
                  </div>
                </>
              ) : (
                <div className="py-3">
                  <div className="text-lg font-semibold">整点任务已暂停</div>
                  <p className="mt-1 text-xs muted-text">仍可随时手动扫描；重新开启后将在下一个整点运行。</p>
                </div>
              )}
            </div>

            {run.running && (
              <div className="mt-4 rounded-xl bg-[var(--mint-soft)] p-3.5" aria-live="polite">
                <div className="flex items-center justify-between text-xs font-medium text-[var(--forest)]">
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {run.phase === 'discovering' ? '候选搜索阶段' : run.phase === 'saving' ? '保存快照阶段' : 'LICENSE 原文核验'}
                  </span>
                  <span className="font-num">
                    {run.phase === 'verifying' ? `${run.checked}/${run.toCheck}` : `${progressPercent}%`}
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/80">
                  <div
                    className="h-full rounded-full bg-[var(--mint)] transition-all duration-200"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ink)]">{run.message}</p>
              </div>
            )}
          </div>

          <div className="mt-5 space-y-3">
            {IS_STATIC ? (
              <>
                <a
                  href={GITHUB_WORKFLOW_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary flex min-h-11 w-full items-center justify-center gap-2 px-4 text-sm"
                >
                  去 GitHub 立即触发扫描 <ArrowUpRight className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={busyAction === 'refresh'}
                  className="btn-secondary flex min-h-11 w-full items-center justify-center gap-2 px-4 text-xs cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 ${busyAction === 'refresh' ? 'animate-spin' : ''}`} />
                  {busyAction === 'refresh' ? '正在拉取…' : '刷新查看最新云端快照'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onRefresh}
                disabled={run.running || busyAction === 'refresh'}
                className="btn-primary flex min-h-11 w-full items-center justify-center gap-2 px-4 text-sm cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${run.running ? 'animate-spin' : ''}`} />
                {run.running ? '正在扫描 GitHub…' : '立即扫描一次'}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              className="flex min-h-11 w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[var(--surface-soft)] cursor-pointer"
            >
              <span className="flex items-center gap-2 text-xs">
                <Github className="h-4 w-4 text-[var(--muted)]" />
                {IS_STATIC ? (
                  <span className="text-[var(--ink)]">云端定时托管 · <strong>GitHub Actions + Pages</strong></span>
                ) : auth.authenticated ? (
                  <span>
                    已认证 <strong className="font-mono-code font-medium">{auth.login}</strong>
                    <span className="ml-1.5 text-[var(--subtle)]">({auth.source})</span>
                  </span>
                ) : tokenWorking ? (
                  <span>认证令牌已连接 <span className="ml-1 text-[var(--subtle)]">(账号信息重试中)</span></span>
                ) : (
                  <span className="text-[var(--amber)]">匿名访问 · 搜索额度较低</span>
                )}
              </span>
              <Settings2 className="h-4 w-4 text-[var(--muted)]" />
            </button>

            {(searchLimit || IS_STATIC) && (
              <div className="flex items-center justify-between px-2.5 text-[11px] muted-text">
                <span>{IS_STATIC ? '最近数据写入' : 'GitHub 搜索额度'}</span>
                <span className="font-num">{IS_STATIC ? `${timeAgo(summary.lastCompletedAt)} · 候选池 ${formatNumber(summary.candidateCount)}` : `剩余 ${searchLimit?.remaining ?? '—'}/${searchLimit?.limit ?? '—'} · 候选池 ${formatNumber(summary.candidateCount)}`}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reference metrics with distinct units */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="panel p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium muted-text">README 标识提及</span>
            <span className="rounded-md bg-[var(--surface-soft)] px-2 py-0.5 text-[11px] font-medium muted-text">仓库数</span>
          </div>
          <div className="font-num mt-2 text-3xl font-semibold tracking-tight">
            <AnimatedNumber value={summary.readmeRepoCount} />
          </div>
          <div className="font-mono-code mt-2 truncate text-[11px] text-[var(--subtle)]" title={status.queries.readme}>
            {status.queries.readme}
          </div>
          <p className="mt-2 text-xs leading-relaxed muted-text">
            GitHub 官方搜索精确仓库计数；包含 README 讨论/介绍该协议的仓库，故高于已核验数。
          </p>
        </div>

        <div className="panel p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium muted-text">SPDX 头代码命中</span>
            <span className="rounded-md bg-[var(--amber-soft)] px-2 py-0.5 text-[11px] font-medium text-[oklch(0.48_0.11_65)]">文件数</span>
          </div>
          <div className="font-num mt-2 text-3xl font-semibold tracking-tight">
            <AnimatedNumber value={summary.codeSpdxFileCount} />
          </div>
          <div className="font-mono-code mt-2 truncate text-[11px] text-[var(--subtle)]" title={status.queries.codeSpdx}>
            {status.queries.codeSpdx}
          </div>
          <p className="mt-2 text-xs leading-relaxed muted-text">
            {summary.codeSpdxFileCount == null
              ? (status.codeNote || '本轮未获取到代码文件计数（不影响已核验仓库主指标）。')
              : '同一仓库可能在 LICENSE、源码、NOTICE 多处命中，因此统计文件而非仓库。'}
          </p>
        </div>

        <div className="panel p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium muted-text">mitnc 主题标签</span>
            <span className="rounded-md bg-[var(--surface-soft)] px-2 py-0.5 text-[11px] font-medium muted-text">仓库数</span>
          </div>
          <div className="font-num mt-2 text-3xl font-semibold tracking-tight">
            <AnimatedNumber value={summary.topicRepoCount} />
          </div>
          <div className="font-mono-code mt-2 truncate text-[11px] text-[var(--subtle)]" title={status.queries.topic}>
            {status.queries.topic}
          </div>
          <p className="mt-2 text-xs leading-relaxed muted-text">
            标记了 topic:mitnc 的非 fork 公开仓库；全部进入候选池核验，但仍可能包含未采用者。
          </p>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-[oklch(0.84_0.06_80)] bg-[var(--amber-soft)] px-4 py-3 text-xs leading-relaxed text-[oklch(0.35_0.06_65)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0 flex-1">
            {warnings.map((w, i) => (
              <p key={`${i}-${w.slice(0, 20)}`} className={i > 0 ? 'mt-1' : ''}>{w}</p>
            ))}
            {status.warnings.length > 2 && (
              <button
                type="button"
                onClick={() => setShowAllWarnings((v) => !v)}
                className="mt-1 font-medium underline underline-offset-4 cursor-pointer"
              >
                {showAllWarnings ? '收起提示' : `展开全部 ${status.warnings.length} 条提示`}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-1 text-xs muted-text">
        <span className="inline-flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5 text-[var(--mint)]" />
          已核验池累计 {formatNumber(summary.totalStars)} Stars
        </span>
        <span className="inline-flex items-center gap-1.5">
          <FileCheck2 className="h-3.5 w-3.5 text-[var(--mint)]" />
          最近检查 {formatNumber(summary.latestChecked || run.checked)} 个候选
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--mint)]" />
          {IS_STATIC ? '云端持久化：GitHub 仓库快照 + Pages 自动发布' : '本地持久化：data/state.json · 不预填模拟历史'}
        </span>
      </div>
    </section>
  )
}
