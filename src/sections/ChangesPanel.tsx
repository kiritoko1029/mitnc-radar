import { useMemo, useState } from 'react'
import { ArrowUpRight, FileDiff, MinusCircle, PlusCircle, Search } from 'lucide-react'
import type { ChangeRepoItem, ScanChange } from '@/types/monitor'
import { LanguageDot } from '@/components/Shared'
import { useI18n } from '@/i18n/useI18n'
import { formatDateTime, formatNumber, triggerLabel } from '@/lib/format'

export function ChangesPanel({ changes }: { changes: ScanChange[] }) {
  const { t, lang } = useI18n()
  const [rangeKey, setRangeKey] = useState('latest')
  const [query, setQuery] = useState('')
  const [showAllAdded, setShowAllAdded] = useState(false)
  const [showAllRemoved, setShowAllRemoved] = useState(false)

  const latest = changes[0]

  const active = useMemo<ScanChange | null>(() => {
    if (!latest) return null
    if (rangeKey === '24h') {
      const cutoff = Date.parse(latest.toAt) - 86_400_000
      const inWindow = changes.filter((c) => Date.parse(c.toAt) > cutoff)
      const addedMap = new Map<string, ChangeRepoItem>()
      const removedMap = new Map<string, ChangeRepoItem>()
      for (const item of [...inWindow].reverse()) {
        for (const r of item.addedRepos) addedMap.set(r.fullName.toLowerCase(), r)
        for (const r of item.removedRepos) removedMap.set(r.fullName.toLowerCase(), r)
      }
      const added = Array.from(addedMap.values()).sort((a, b) => (b.stars || 0) - (a.stars || 0))
      const removed = Array.from(removedMap.values())
      return {
        snapshotId: '24h',
        fromAt: inWindow[inWindow.length - 1]?.fromAt || latest.fromAt,
        toAt: latest.toAt,
        trigger: 'aggregate',
        addedCount: added.length,
        removedCount: removed.length,
        netChange: added.length - removed.length,
        verifiedCount: latest.verifiedCount,
        addedRepos: added,
        removedRepos: removed,
      }
    }
    if (rangeKey === 'latest') return latest
    return changes.find((c) => c.snapshotId === rangeKey) || latest
  }, [changes, rangeKey, latest])

  if (!active) {
    return (
      <div className="flex h-56 flex-col items-center justify-center px-6 text-center">
        <FileDiff className="h-7 w-7 text-[var(--subtle)]" />
        <p className="mt-3 text-sm font-medium">{t('已建立首个基线，下一轮每小时扫描后开始记录变更名单')}</p>
      </div>
    )
  }

  const q = query.trim().toLowerCase()
  const match = (r: ChangeRepoItem) =>
    !q ||
    r.fullName.toLowerCase().includes(q) ||
    (r.language || '').toLowerCase().includes(q) ||
    (r.reason || '').toLowerCase().includes(q)

  const filteredAdded = active.addedRepos.filter(match)
  const filteredRemoved = active.removedRepos.filter(match)
  const addedShown = showAllAdded ? filteredAdded : filteredAdded.slice(0, 30)
  const removedShown = showAllRemoved ? filteredRemoved : filteredRemoved.slice(0, 30)

  return (
    <div>
      <div className="grid gap-3 border-b border-[var(--line)] p-4 sm:grid-cols-12 sm:px-6">
        <div className="sm:col-span-6">
          <label htmlFor="change-range" className="sr-only">{t('选择变更统计区间')}</label>
          <select
            id="change-range"
            value={rangeKey}
            onChange={(e) => { setRangeKey(e.target.value); setShowAllAdded(false); setShowAllRemoved(false) }}
            className="input-shell min-h-11 w-full px-3 text-sm font-medium cursor-pointer"
          >
            <option value="latest">{t('最近一轮变更（{time} 完成）', { time: formatDateTime(latest.toAt, false, lang) })}</option>
            <option value="24h">{t('最近 24 小时累计变更')}</option>
            {changes.map((c) => (
              <option key={c.snapshotId} value={c.snapshotId}>
                {t('{time} 完成 · 新增 {a} / 撤换 {r}', { time: formatDateTime(c.toAt, false, lang), a: c.addedCount, r: c.removedCount })}
              </option>
            ))}
          </select>
        </div>
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--subtle)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('在变更名单中搜索仓库名或语言…')}
            aria-label={t('搜索变更仓库')}
            className="input-shell min-h-11 w-full pl-10 pr-3 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--surface-soft)]/60 px-4 py-4 sm:px-6">
        <div className="text-xs muted-text">
          <span className="font-medium text-[var(--ink)]">{rangeKey === '24h' ? t('最近 24 小时（按仓库去重）') : triggerLabel(active.trigger, lang)}</span>
          <span className="mx-2">·</span>
          {t('区间')} {formatDateTime(active.fromAt, false, lang)} → {formatDateTime(active.toAt, false, lang)}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-[var(--mint-soft)] px-2.5 py-1 font-medium text-[var(--mint)]">{t('新增')} +{active.addedCount}</span>
          <span className="rounded-full bg-[var(--signal-soft)] px-2.5 py-1 font-medium text-[var(--signal)]">{t('撤换/移除')} {active.removedCount ? `-${active.removedCount}` : '0'}</span>
          <span className="font-num rounded-full bg-[var(--surface)] px-2.5 py-1 font-semibold text-[var(--ink)]">{t('净变化')} {active.netChange > 0 ? `+${active.netChange}` : active.netChange}</span>
        </div>
      </div>

      <div className="grid lg:grid-cols-2">
        <div className="border-b border-[var(--line)] lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between px-4 py-4 sm:px-6">
            <div className="flex items-center gap-2 text-sm font-semibold"><PlusCircle className="h-4 w-4 text-[var(--mint)]" />{t('新增采用仓库')}</div>
            <span className="font-num text-xs muted-text">{active.addedCount} {t('个')}</span>
          </div>
          {addedShown.length === 0 ? (
            <p className="px-4 pb-8 pt-4 text-center text-xs muted-text sm:px-6">{query ? t('没有符合搜索条件的新增仓库') : t('该区间内没有新确认的采用仓库')}</p>
          ) : (
            <ul className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
              {addedShown.map((r) => (
                <li key={r.fullName} className="px-4 py-3 sm:px-6">
                  <div className="flex items-start justify-between gap-3">
                    <a href={r.htmlUrl} target="_blank" rel="noreferrer" className="font-mono-code inline-flex min-w-0 items-center gap-1 break-all text-xs font-medium text-[var(--ink)] hover:text-[var(--signal)] hover:underline">
                      {r.fullName} <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </a>
                    <span className="font-num shrink-0 text-xs muted-text">★ {formatNumber(r.stars)}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-[11px] muted-text"><LanguageDot language={r.language} />{r.licensePath && <span className="font-mono-code">{r.licensePath}</span>}</div>
                </li>
              ))}
            </ul>
          )}
          {filteredAdded.length > 30 && (
            <div className="border-t border-[var(--line)] p-3 text-center">
              <button type="button" onClick={() => setShowAllAdded((v) => !v)} className="min-h-10 px-3 text-xs font-medium text-[var(--signal)] hover:underline cursor-pointer">
                {showAllAdded ? t('收起列表') : t('展开全部 {n} 个新增仓库', { n: filteredAdded.length })}
              </button>
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between px-4 py-4 sm:px-6">
            <div className="flex items-center gap-2 text-sm font-semibold"><MinusCircle className="h-4 w-4 text-[var(--signal)]" />{t('撤换或移除仓库')}</div>
            <span className="font-num text-xs muted-text">{active.removedCount} {t('个')}</span>
          </div>
          {removedShown.length === 0 ? (
            <p className="px-4 pb-8 pt-4 text-center text-xs muted-text sm:px-6">{query ? t('没有符合搜索条件的撤换仓库') : t('该区间内没有观察到已核验仓库撤换许可证')}</p>
          ) : (
            <ul className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
              {removedShown.map((r) => (
                <li key={`${r.fullName}-${r.licensePath || ''}`} className="px-4 py-3 sm:px-6">
                  <div className="flex items-start justify-between gap-3">
                    <a href={r.htmlUrl} target="_blank" rel="noreferrer" className="font-mono-code inline-flex min-w-0 items-center gap-1 break-all text-xs font-medium text-[var(--ink)] hover:text-[var(--signal)] hover:underline">
                      {r.fullName} <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </a>
                    {r.stars != null && <span className="font-num shrink-0 text-xs muted-text">★ {formatNumber(r.stars)}</span>}
                  </div>
                  <p className="mt-1 text-[11px] muted-text">
                    {r.reason ? t(r.reason) : t('根许可证已变更或移除')}
                    {r.licensePath ? t('（原文件：{path}）', { path: r.licensePath }) : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {filteredRemoved.length > 30 && (
            <div className="border-t border-[var(--line)] p-3 text-center">
              <button type="button" onClick={() => setShowAllRemoved((v) => !v)} className="min-h-10 px-3 text-xs font-medium text-[var(--signal)] hover:underline cursor-pointer">
                {showAllRemoved ? t('收起列表') : t('展开全部 {n} 个撤换仓库', { n: filteredRemoved.length })}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
