import { ArrowUpRight, Check, Copy, ExternalLink, FileCheck2, GitFork, Star } from 'lucide-react'
import { useState } from 'react'
import type { VerifiedRepo } from '@/types/monitor'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { LanguageDot } from '@/components/Shared'
import { formatDateTime, formatNumber } from '@/lib/format'
import { useI18n } from '@/i18n/useI18n'

const SOURCE_LABELS: Record<string, string> = {
  'readme-spdx': 'README SPDX 检索',
  'readme-stars': '高星 README 检索',
  topic: 'topic:mitnc',
  'repo-meta': '名称/简介检索',
  code: '代码检索',
}

export function RepoDetailSheet({ repo, onClose }: { repo: VerifiedRepo | null; onClose: () => void }) {
  const { t, lang } = useI18n()
  const [copied, setCopied] = useState(false)

  const copyRaw = async () => {
    if (!repo?.licenseUrl) return
    try {
      await navigator.clipboard.writeText(repo.licenseUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Sheet open={Boolean(repo)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto border-l border-[var(--line)] bg-[var(--surface)] p-6 sm:max-w-lg">
        {repo && (
          <>
            <SheetHeader className="space-y-3 text-left">
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mint-soft)] px-2.5 py-1 text-xs font-medium text-[var(--mint)]">
                  <FileCheck2 className="h-3.5 w-3.5" />
                  {t('原文核验通过')}
                </span>
                {repo.isOfficial && (
                  <span className="rounded-full bg-[var(--signal-soft)] px-2.5 py-1 text-xs font-medium text-[var(--signal)]">
                    {t('MITNC 发起仓库')}
                  </span>
                )}
                {repo.stale && (
                  <span className="rounded-full bg-[var(--amber-soft)] px-2.5 py-1 text-xs font-medium text-[oklch(0.48_0.11_65)]">
                    {t('本轮超时 · 保留上次状态')}
                  </span>
                )}
              </div>
              <SheetTitle className="font-mono-code break-all text-xl font-semibold leading-snug text-[var(--ink)]">
                {repo.fullName}
              </SheetTitle>
              <SheetDescription className="text-sm leading-relaxed text-[var(--muted)]">
                {repo.description || t('该仓库未填写公开简介。')}
              </SheetDescription>
            </SheetHeader>

            <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-[var(--surface-soft)] p-3.5">
                <div className="flex items-center gap-1.5 text-xs muted-text"><Star className="h-3.5 w-3.5" /> Stars</div>
                <div className="font-num mt-1 text-lg font-semibold">{formatNumber(repo.stars)}</div>
              </div>
              <div className="rounded-xl bg-[var(--surface-soft)] p-3.5">
                <div className="text-xs muted-text">{t('主要语言')}</div>
                <div className="mt-1.5"><LanguageDot language={repo.language} /></div>
              </div>
              <div className="rounded-xl bg-[var(--surface-soft)] p-3.5">
                <div className="text-xs muted-text">{t('GitHub 许可证字段')}</div>
                <div className="font-mono-code mt-1 text-sm font-medium">{repo.githubLicense || t('未检测')}</div>
              </div>
              <div className="rounded-xl bg-[var(--surface-soft)] p-3.5">
                <div className="text-xs muted-text">{t('根目录许可文件')}</div>
                <div className="font-mono-code mt-1 text-sm font-medium">{repo.licensePath || '—'}</div>
              </div>
            </div>

            {repo.copyright && (
              <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-3.5">
                <div className="text-xs muted-text">{t('LICENSE 中的版权行')}</div>
                <div className="font-mono-code mt-1.5 break-words text-xs leading-relaxed text-[var(--ink)]">{repo.copyright}</div>
              </div>
            )}

            <div className="mt-6 space-y-3 text-sm">
              <h4 className="text-xs font-semibold uppercase tracking-wider muted-text">{t('核验时间线')}</h4>
              <div className="space-y-2 border-l-2 border-[var(--line-strong)] pl-4 text-xs">
                <div>
                  <span className="muted-text">{t('首次确认采用：')}</span>
                  <span className="font-num ml-1">{formatDateTime(repo.firstVerifiedAt, true, lang)}</span>
                </div>
                <div>
                  <span className="muted-text">{t('最近原文确认：')}</span>
                  <span className="font-num ml-1">{formatDateTime(repo.lastVerifiedAt, true, lang)}</span>
                </div>
                <div>
                  <span className="muted-text">{t('最近推送：')}</span>
                  <span className="font-num ml-1">{formatDateTime(repo.pushedAt, true, lang)}</span>
                </div>
                <div>
                  <span className="muted-text">{t('默认分支：')}</span>
                  <span className="font-mono-code ml-1">{repo.defaultBranch}</span>
                </div>
              </div>
            </div>

            {repo.topics.length > 0 && (
              <div className="mt-6">
                <h4 className="text-xs font-semibold uppercase tracking-wider muted-text">Topics</h4>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {repo.topics.map((topic) => (
                    <span key={topic} className="rounded-full bg-[var(--surface-soft)] px-2.5 py-1 text-xs muted-text">{topic}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6">
              <h4 className="text-xs font-semibold uppercase tracking-wider muted-text">{t('收录来源')}</h4>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {repo.sources.map((s) => (
                  <span key={s} className="rounded-md border border-[var(--line)] px-2 py-0.5 text-[11px] muted-text">
                    {t(SOURCE_LABELS[s]) || s}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-7 space-y-2.5">
              <a
                href={repo.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-primary flex min-h-11 w-full items-center justify-center gap-2 px-4 text-sm"
              >
                {t('在 GitHub 打开仓库')} <ExternalLink className="h-4 w-4" />
              </a>
              {repo.blobUrl && (
                <a
                  href={repo.blobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary flex min-h-11 w-full items-center justify-center gap-2 px-4 text-sm"
                >
                  {t('查看 LICENSE 页面')} <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
              {repo.licenseUrl && (
                <button
                  type="button"
                  onClick={copyRaw}
                  className="btn-secondary flex min-h-11 w-full items-center justify-center gap-2 px-4 text-xs cursor-pointer"
                >
                  {copied ? <Check className="h-4 w-4 text-[var(--mint)]" /> : <Copy className="h-4 w-4" />}
                  {copied ? t('原文 URL 已复制') : t('复制 LICENSE 原文 URL')}
                </button>
              )}
            </div>

            <p className="mt-6 flex items-start gap-2 text-[11px] leading-relaxed muted-text">
              <GitFork className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t('本站通过直接比对仓库根目录 LICENSE 文本确认采用状态；GitHub 自带许可证识别仍可能显示 NOASSERTION。')}
            </p>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
