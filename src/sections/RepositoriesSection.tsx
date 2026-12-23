import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSearch,
  Github,
  Loader2,
  Search,
  Trash2,
} from 'lucide-react'
import type { MonitorStatus, RepoQueryResponse, VerifiedRepo } from '@/types/monitor'
import { LanguageDot } from '@/components/Shared'
import { RepoDetailSheet } from '@/components/RepoDetailSheet'
import { ChangesPanel } from '@/sections/ChangesPanel'
import { formatDateTime, formatNumber, timeAgo } from '@/lib/format'
import { Switch } from '@/components/ui/switch'
import { useI18n } from '@/i18n/useI18n'
import { IS_STATIC, STATIC_DATA_BASE } from '@/lib/mode'

interface Props {
  status: MonitorStatus
  includeOfficial: boolean
  onIncludeOfficialChange: (value: boolean) => void
}

export function RepositoriesSection({ status, includeOfficial, onIncludeOfficialChange }: Props) {
  const { t, lang } = useI18n()
  const [tab, setTab] = useState<'current' | 'changes' | 'removed'>('current')
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [language, setLanguage] = useState('')
  const [sort, setSort] = useState('stars')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<RepoQueryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [selectedRepo, setSelectedRepo] = useState<VerifiedRepo | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const staticAllReposRef = useRef<VerifiedRepo[] | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query)
      setPage(1)
    }, 280)
    return () => window.clearTimeout(timer)
  }, [query])

  const loadRepos = useCallback(
    async (silent = false) => {
      if (IS_STATIC) {
        if (!silent) setLoading(true)
        try {
          if (!staticAllReposRef.current) {
            const res = await fetch(`${STATIC_DATA_BASE}/repos.json`, { cache: 'no-store' })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const payload = (await res.json()) as { items: VerifiedRepo[] }
            staticAllReposRef.current = payload.items || []
          }
          const all = staticAllReposRef.current || []
          const languages = Array.from(new Set(all.map((c) => c.language).filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b))
          const q = debouncedQuery.trim().toLowerCase()
          let filtered = all.filter((c) => {
            if (!includeOfficial && c.isOfficial) return false
            if (language && (c.language || '其他') !== language) return false
            if (q) {
              return c.fullName.toLowerCase().includes(q) ||
                (c.description || '').toLowerCase().includes(q) ||
                (c.language || '').toLowerCase().includes(q) ||
                (c.topics || []).some((t) => t.toLowerCase().includes(q))
            }
            return true
          })
          filtered = [...filtered].sort((a, b) => {
            if (sort === 'recent') return (b.pushedAt ? Date.parse(b.pushedAt) : 0) - (a.pushedAt ? Date.parse(a.pushedAt) : 0)
            if (sort === 'verified') {
              const av = a.firstVerifiedAt || a.lastVerifiedAt
              const bv = b.firstVerifiedAt || b.lastVerifiedAt
              return (bv ? Date.parse(bv) : 0) - (av ? Date.parse(av) : 0)
            }
            return (b.stars ?? -1) - (a.stars ?? -1)
          })
          const total = filtered.length
          const totalPages = Math.max(1, Math.ceil(total / 12))
          const start = (page - 1) * 12
          setData({ items: filtered.slice(start, start + 12), total, page, pageSize: 12, totalPages, languages })
          setFetchError(null)
        } catch {
          setFetchError('云端仓库名录加载失败，请稍后重试')
        } finally {
          if (!silent) setLoading(false)
        }
        return
      }
      abortRef.current?.abort()
      const ctrl = new AbortController()
      abortRef.current = ctrl
      if (!silent) setLoading(true)
      try {
        const params = new URLSearchParams({
          q: debouncedQuery,
          language,
          sort,
          page: String(page),
          pageSize: '12',
          includeOfficial: String(includeOfficial),
        })
        const res = await fetch(`/api/repos?${params}`, { signal: ctrl.signal, cache: 'no-store' })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const result = (await res.json()) as RepoQueryResponse
        setData(result)
        setFetchError(null)
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
        setFetchError('仓库名录加载失败，请稍后重试')
      } finally {
        if (!ctrl.signal.aborted && !silent) setLoading(false)
      }
    },
    [debouncedQuery, language, sort, page, includeOfficial],
  )

  useEffect(() => {
    void loadRepos(false)
  }, [loadRepos])

  // Refresh visible rows during background scans without flickering skeletons.
  const liveTick = IS_STATIC ? status.summary.lastCompletedAt : status.run.running ? Math.floor(status.run.checked / 20) : status.run.completedAt
  useEffect(() => {
    if (IS_STATIC) staticAllReposRef.current = null
    const timer = window.setTimeout(() => void loadRepos(true), 1200)
    return () => window.clearTimeout(timer)
  }, [liveTick, loadRepos])

  const filteredRemovals = status.removals.filter((r) =>
    r.fullName.toLowerCase().includes(debouncedQuery.toLowerCase()),
  )
  const totalPages = data?.totalPages || 1

  return (
    <section id="repositories" className="scroll-mt-24">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <FileSearch className="h-5 w-5 text-[var(--mint)]" />
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{t('已核验仓库名录')}</h2>
          </div>
          <p className="mt-1 text-sm muted-text">{t('每一行都对应一个已成功读取并匹配 MITNC 特征的仓库根许可证文件。')}</p>
        </div>
        <a href={IS_STATIC ? `${STATIC_DATA_BASE}/export.csv` : '/api/export.csv'} download className="btn-secondary inline-flex min-h-11 items-center gap-2 px-4 text-xs">
          <Download className="h-4 w-4" />
          {t('导出当前核验名录 CSV')}
        </a>
      </div>

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('current')}
              aria-pressed={tab === 'current'}
              className={`min-h-10 rounded-lg px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'current' ? 'bg-[var(--forest)] text-white' : 'bg-[var(--surface-soft)] muted-text hover:text-[var(--ink)]'
              }`}
            >
              {t('当前采用')} {data ? `(${formatNumber(includeOfficial ? status.summary.verifiedCount : status.summary.verifiedExcludingOfficial)})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setTab('changes')}
              aria-pressed={tab === 'changes'}
              className={`min-h-10 rounded-lg px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'changes' ? 'bg-[var(--forest)] text-white' : 'bg-[var(--surface-soft)] muted-text hover:text-[var(--ink)]'
              }`}
            >
              {t('每小时变更')}
            </button>
            <button
              type="button"
              onClick={() => setTab('removed')}
              aria-pressed={tab === 'removed'}
              className={`min-h-10 rounded-lg px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'removed' ? 'bg-[var(--forest)] text-white' : 'bg-[var(--surface-soft)] muted-text hover:text-[var(--ink)]'
              }`}
            >
              {t('历史撤换')} ({status.removals.length})
            </button>
          </div>

          {tab === 'current' ? (
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-xs muted-text">
              <Switch checked={includeOfficial} onCheckedChange={onIncludeOfficialChange} aria-label={t('在名录中包含发起仓库')} />
              {t('显示发起仓库')}
            </label>
          ) : tab === 'changes' ? (
            <span className="text-xs muted-text">{t('按真实扫描区间对比新增与撤换')}</span>
          ) : null}
        </div>

        {tab === 'changes' ? (
          <ChangesPanel changes={status.changes || []} />
        ) : tab === 'current' ? (
          <>
            <div className="grid gap-3 border-b border-[var(--line)] p-4 sm:grid-cols-12 sm:px-6">
              <div className="relative sm:col-span-6">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--subtle)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('搜索仓库名、简介或 topic…')}
                  aria-label={t('搜索已核验仓库')}
                  className="input-shell min-h-11 w-full pl-10 pr-3 text-sm"
                />
              </div>
              <div className="sm:col-span-3">
                <select
                  value={language}
                  onChange={(e) => { setLanguage(e.target.value); setPage(1) }}
                  aria-label={t('按语言筛选')}
                  className="input-shell min-h-11 w-full px-3 text-sm cursor-pointer"
                >
                  <option value="">{t('全部语言')}</option>
                  {(data?.languages || []).map((lang) => (
                    <option key={lang} value={lang}>{lang}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <select
                  value={sort}
                  onChange={(e) => { setSort(e.target.value); setPage(1) }}
                  aria-label={t('排序方式')}
                  className="input-shell min-h-11 w-full px-3 text-sm cursor-pointer"
                >
                  <option value="stars">{t('按 Stars 从高到低')}</option>
                  <option value="recent">{t('按最近推送时间')}</option>
                  <option value="verified">{t('按首次确认时间')}</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="flex h-64 items-center justify-center gap-2 text-sm muted-text" role="status">
                <Loader2 className="h-4 w-4 animate-spin" /> {t('正在读取本地核验名录…')}
              </div>
            ) : fetchError ? (
              <div className="flex h-64 flex-col items-center justify-center gap-3 text-sm">
                <p className="text-[var(--signal)]">{t(fetchError)}</p>
                <button type="button" onClick={() => void loadRepos(false)} className="btn-secondary min-h-11 px-4 text-xs cursor-pointer">{t('重试')}</button>
              </div>
            ) : !data?.items.length ? (
              <div className="flex h-64 flex-col items-center justify-center px-6 text-center">
                <Github className="h-8 w-8 text-[var(--subtle)]" />
                <p className="mt-3 text-sm font-medium">
                  {status.run.running && !IS_STATIC ? t('正在核验候选仓库，匹配结果会陆续出现在这里') : t('没有匹配的已核验仓库')}
                </p>
                <p className="mt-1 text-xs muted-text">{t('尝试清空搜索词，或等待本轮扫描推进。')}</p>
                {(query || language) && (
                  <button
                    type="button"
                    onClick={() => { setQuery(''); setLanguage(''); }}
                    className="btn-secondary mt-4 min-h-10 px-4 text-xs cursor-pointer"
                  >
                    {t('清空筛选')}
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--line)] bg-[var(--surface-soft)]/60 text-[var(--subtle)]">
                        <th className="py-3 pl-6 pr-3 font-medium">{lang === 'zh' ? '仓库' : 'Repository'}</th>
                        <th className="px-3 py-3 font-medium">{t('语言')}</th>
                        <th className="px-3 py-3 text-right font-medium">Stars</th>
                        <th className="px-3 py-3 font-medium">{t('许可文件')}</th>
                        <th className="px-3 py-3 font-medium">{t('最近推送')}</th>
                        <th className="py-3 pl-3 pr-6 text-right font-medium">{t('详情')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((repo) => (
                        <tr key={repo.fullName} className="border-b border-[var(--line)] transition-colors last:border-0 hover:bg-[var(--surface-soft)]/55">
                          <td className="max-w-[360px] py-3.5 pl-6 pr-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedRepo(repo)}
                                className="font-mono-code text-left text-sm font-medium text-[var(--ink)] underline-offset-4 hover:text-[var(--signal)] hover:underline cursor-pointer"
                              >
                                {repo.fullName}
                              </button>
                              {repo.isOfficial && (
                                <span className="rounded bg-[var(--signal-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--signal)]">{t('发起')}</span>
                              )}
                            </div>
                            {repo.description && (
                              <p className="mt-1 truncate text-xs muted-text" title={repo.description}>{repo.description}</p>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5"><LanguageDot language={repo.language} /></td>
                          <td className="whitespace-nowrap px-3 py-3.5 text-right font-num text-sm font-medium">{formatNumber(repo.stars)}</td>
                          <td className="whitespace-nowrap px-3 py-3.5">
                            {repo.blobUrl ? (
                              <a
                                href={repo.blobUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="font-mono-code inline-flex items-center gap-1 text-[var(--mint)] hover:underline"
                                title={`查看 ${repo.licensePath}`}
                              >
                                {repo.licensePath}
                                <ArrowUpRight className="h-3 w-3" />
                              </a>
                            ) : '—'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5 muted-text" title={formatDateTime(repo.pushedAt, true)}>
                            {timeAgo(repo.pushedAt, lang)}
                          </td>
                          <td className="whitespace-nowrap py-3.5 pl-3 pr-6 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedRepo(repo)}
                              className="btn-secondary inline-flex min-h-9 items-center gap-1 px-2.5 text-xs cursor-pointer"
                              aria-label={t('查看 {name} 核验详情', { name: repo.fullName })}
                            >
                              <Eye className="h-3.5 w-3.5" /> {t('详情')}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile cards */}
                <div className="divide-y divide-[var(--line)] md:hidden">
                  {data.items.map((repo) => (
                    <article key={repo.fullName} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedRepo(repo)}
                          className="font-mono-code break-all text-left text-sm font-semibold text-[var(--ink)] cursor-pointer"
                        >
                          {repo.fullName}
                        </button>
                        <span className="shrink-0 font-num text-xs muted-text">★ {formatNumber(repo.stars)}</span>
                      </div>
                      {repo.description && <p className="mt-1.5 line-clamp-2 text-xs muted-text">{repo.description}</p>}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <LanguageDot language={repo.language} />
                        <div className="flex items-center gap-2">
                          <a href={repo.htmlUrl} target="_blank" rel="noreferrer" className="btn-secondary inline-flex min-h-10 items-center gap-1 px-2.5 text-xs">
                            GitHub <ArrowUpRight className="h-3 w-3" />
                          </a>
                          <button type="button" onClick={() => setSelectedRepo(repo)} className="btn-secondary min-h-10 px-3 text-xs cursor-pointer">
                            {t('详情')}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}

            {data && data.total > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] px-4 py-3.5 text-xs muted-text sm:px-6">
                <span className="font-num">
                  {t('共')} {formatNumber(data.total)} {t('个匹配仓库')} · {t('第')} {data.page}/{totalPages} {t('页')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="btn-secondary inline-flex min-h-10 items-center gap-1 px-3 text-xs cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> {t('上一页')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="btn-secondary inline-flex min-h-10 items-center gap-1 px-3 text-xs cursor-pointer"
                  >
                    {t('下一页')} <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div>
            <div className="border-b border-[var(--line)] p-4 sm:px-6">
              <div className="relative max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--subtle)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('搜索撤换记录中的仓库名…')}
                  aria-label={t('搜索撤换记录')}
                  className="input-shell min-h-11 w-full pl-10 pr-3 text-sm"
                />
              </div>
            </div>
            {filteredRemovals.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center px-6 text-center text-sm muted-text">
                <Trash2 className="mb-2 h-6 w-6 text-[var(--subtle)]" />
                {status.removals.length ? t('没有符合搜索条件的撤换记录') : t('暂未观察到已核验仓库移除 MITNC 许可证')}
              </div>
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {filteredRemovals.map((r, i) => (
                  <li key={`${r.fullName}-${r.checkedAt}-${i}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                      <a href={r.htmlUrl} target="_blank" rel="noreferrer" className="font-mono-code inline-flex items-center gap-1 text-sm font-medium hover:underline">
                        {r.fullName} <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                      <p className="mt-1 text-xs muted-text">{t(r.reason)}{t('（原文件：{path}）', { path: r.previousPath || '—' })}</p>
                    </div>
                    <span className="font-num text-xs muted-text">{formatDateTime(r.checkedAt, true, lang)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <RepoDetailSheet repo={selectedRepo} onClose={() => setSelectedRepo(null)} />
    </section>
  )
}
