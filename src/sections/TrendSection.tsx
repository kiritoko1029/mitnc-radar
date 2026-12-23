import { useMemo, useState } from 'react'
import { Info, TrendingUp } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Snapshot } from '@/types/monitor'
import { formatDateTime, formatDuration, formatNumber, triggerLabel } from '@/lib/format'

type RangeKey = '24h' | '7d' | 'all'
type MetricKey = 'verifiedCount' | 'readmeRepoCount'

interface TrendPoint {
  time: number
  value: number
  snapshot: Snapshot
}

export function TrendSection({ snapshots }: { snapshots: Snapshot[] }) {
  const [range, setRange] = useState<RangeKey>('all')
  const [metric, setMetric] = useState<MetricKey>('verifiedCount')

  const points = useMemo<TrendPoint[]>(() => {
    const referenceTime = snapshots.at(-1) ? Date.parse(snapshots.at(-1)!.completedAt) : 0
    const cutoff = range === '24h' ? referenceTime - 86_400_000 : range === '7d' ? referenceTime - 7 * 86_400_000 : 0
    return snapshots
      .filter((s) => {
        const value = metric === 'verifiedCount' ? s.verifiedCount : s.readmeRepoCount
        return value != null && Date.parse(s.completedAt) >= cutoff
      })
      .map((s) => ({
        time: Date.parse(s.completedAt),
        value: metric === 'verifiedCount' ? s.verifiedCount : (s.readmeRepoCount ?? 0),
        snapshot: s,
      }))
  }, [snapshots, range, metric])

  const fallbackSingle = points.length === 1 ? [points[0].time - 1_800_000, points[0].time + 1_800_000] : undefined
  const values = points.map((p) => p.value)
  const minValue = values.length ? Math.min(...values) : 0
  const maxValue = values.length ? Math.max(...values) : 10
  const pad = Math.max(5, Math.ceil((maxValue - minValue) * 0.6), Math.ceil(maxValue * 0.02))
  const domainMin = Math.max(0, Math.floor(minValue - pad))
  const domainMax = Math.ceil(maxValue + pad)

  const recent = [...snapshots].reverse().slice(0, 6)
  const deltaMap = new Map<string, number | null>()
  snapshots.forEach((s, i) => {
    deltaMap.set(s.id, i > 0 ? s.verifiedCount - snapshots[i - 1].verifiedCount : null)
  })

  return (
    <section id="trend" className="scroll-mt-24">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[var(--mint)]" />
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">采用量与采集历史</h2>
          </div>
          <p className="mt-1 text-sm muted-text">每个点都是一次真实完成的扫描快照，仅追加、不回填模拟数据。</p>
        </div>
        <div className="text-xs muted-text font-num">累计 {snapshots.length} 个真实快照</div>
      </div>

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4 sm:px-6">
          <div className="inline-flex rounded-xl bg-[var(--surface-soft)] p-1" role="group" aria-label="趋势指标">
            {([
              ['verifiedCount', '已核验仓库'],
              ['readmeRepoCount', 'README 标识提及'],
            ] as Array<[MetricKey, string]>).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMetric(key)}
                aria-pressed={metric === key}
                className={`min-h-9 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
                  metric === key ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm' : 'muted-text hover:text-[var(--ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="inline-flex rounded-xl bg-[var(--surface-soft)] p-1" role="group" aria-label="时间范围">
            {([
              ['24h', '24 小时'],
              ['7d', '7 天'],
              ['all', '全部'],
            ] as Array<[RangeKey, string]>).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                aria-pressed={range === key}
                className={`min-h-9 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
                  range === key ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm' : 'muted-text hover:text-[var(--ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="px-2 pb-3 pt-5 sm:px-6">
          {points.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center px-6 text-center">
              <p className="text-sm font-medium">所选范围内暂无完整快照</p>
              <p className="mt-1 text-xs muted-text">整点扫描完成后会自动出现在这里。</p>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={points} margin={{ top: 10, right: 24, bottom: 10, left: 4 }}>
                  <defs>
                    <linearGradient id="mitncAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d84e33" stopOpacity={0.24} />
                      <stop offset="100%" stopColor="#d84e33" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--line)" strokeDasharray="3 5" vertical={false} />
                  <XAxis
                    type="number"
                    dataKey="time"
                    scale="time"
                    domain={fallbackSingle || ['dataMin', 'dataMax']}
                    padding={{ left: 16, right: 28 }}
                    tickMargin={12}
                    tickFormatter={(t) => {
                      const span = points.length > 1 ? points[points.length - 1].time - points[0].time : 0
                      const d = new Date(t)
                      if (span > 0 && span < 86_400_000) {
                        return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
                      }
                      return formatDateTime(d.toISOString())
                    }}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--line)' }}
                    minTickGap={56}
                  />
                  <YAxis
                    domain={[domainMin, domainMax]}
                    tickFormatter={(v) => formatNumber(v)}
                    tickLine={false}
                    axisLine={false}
                    width={58}
                    allowDecimals={false}
                  />
                  {points.length === 1 && <ReferenceLine y={points[0].value} stroke="#d84e33" strokeOpacity={0.35} />}
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null
                      const p = payload[0].payload as TrendPoint
                      return (
                        <div className="rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 shadow-lg">
                          <div className="text-xs muted-text">{formatDateTime(p.snapshot.completedAt, true)}</div>
                          <div className="mt-1 text-sm font-semibold">
                            {metric === 'verifiedCount' ? '已核验仓库' : 'README 提及'}：
                            <span className="font-num ml-1">{formatNumber(p.value)}</span>
                          </div>
                          <div className="mt-1 text-[11px] muted-text">
                            {triggerLabel(p.snapshot.trigger)} · 用时 {formatDuration(p.snapshot.durationMs)}
                          </div>
                        </div>
                      )
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#d84e33"
                    strokeWidth={2.4}
                    fill="url(#mitncAreaFill)"
                    dot={{ r: 4, fill: '#d84e33', stroke: '#f9fbfa', strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                    isAnimationActive={false}
                    connectNulls
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
          {points.length === 1 && (
            <div className="mx-4 mb-4 flex items-start gap-2.5 rounded-xl bg-[var(--mint-soft)] px-4 py-3 text-xs leading-relaxed text-[var(--ink)] sm:mx-0">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mint)]" />
              <span>
                首个真实基线已锁定为 <strong className="font-num">{formatNumber(points[0].value)}</strong>。
                下一次整点（或手动扫描完成）后，这里会绘制出真实增量曲线。
              </span>
            </div>
          )}
        </div>

        {recent.length > 0 && (
          <div className="border-t border-[var(--line)]">
            <div className="px-5 pb-2 pt-4 text-xs font-medium muted-text sm:px-6">最近完成的扫描</div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[var(--subtle)]">
                    <th className="whitespace-nowrap px-6 py-2.5 font-medium">完成时间</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-medium">触发方式</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">已核验仓库</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">较上次</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">README 提及</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">本轮检查</th>
                    <th className="whitespace-nowrap px-6 py-2.5 text-right font-medium">耗时</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((s) => {
                    const delta = deltaMap.get(s.id)
                    return (
                      <tr key={s.id} className="border-b border-[var(--line)] last:border-0 hover:bg-[var(--surface-soft)]/60">
                        <td className="whitespace-nowrap px-6 py-3 font-num">{formatDateTime(s.completedAt, true)}</td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <span className={`rounded-full px-2 py-0.5 font-medium ${
                            s.trigger === 'scheduled'
                              ? 'bg-[var(--mint-soft)] text-[var(--mint)]'
                              : 'bg-[var(--surface-soft)] text-[var(--ink)]'
                          }`}>
                            {triggerLabel(s.trigger)}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-num text-sm font-semibold">{formatNumber(s.verifiedCount)}</td>
                        <td className="px-3 py-3 text-right font-num">
                          {delta == null ? '—' : delta === 0 ? '0' : delta > 0 ? `+${delta}` : delta}
                        </td>
                        <td className="px-3 py-3 text-right font-num muted-text">{formatNumber(s.readmeRepoCount)}</td>
                        <td className="px-3 py-3 text-right font-num muted-text">{formatNumber(s.checkedCount)}</td>
                        <td className="whitespace-nowrap px-6 py-3 text-right muted-text">{formatDuration(s.durationMs)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-[var(--line)] md:hidden">
              {recent.map((s) => {
                const delta = deltaMap.get(s.id)
                return (
                  <li key={s.id} className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-num muted-text">{formatDateTime(s.completedAt, true)}</span>
                      <span className="shrink-0 rounded-full bg-[var(--surface-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)]">
                        {triggerLabel(s.trigger)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="font-num text-lg font-semibold">{formatNumber(s.verifiedCount)} 个已核验</span>
                      <span className="font-num text-xs muted-text">
                        {delta == null ? '基线' : delta === 0 ? '较上次 +0' : `较上次 ${delta > 0 ? '+' : ''}${delta}`}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] muted-text">
                      README 提及 {formatNumber(s.readmeRepoCount)} · 本轮检查 {formatNumber(s.checkedCount)} · 用时 {formatDuration(s.durationMs)}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
