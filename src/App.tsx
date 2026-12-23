import { useState } from 'react'
import { ArrowUpRight, Globe, Loader2, Menu, Settings2, Share2, X } from 'lucide-react'
import { ShareDialog } from '@/components/ShareDialog'
import { useI18n } from '@/i18n/useI18n'
import { useMonitor } from '@/hooks/useMonitor'
import { IS_STATIC } from '@/lib/mode'
import { RadarMark } from '@/components/Shared'
import { OverviewSection } from '@/sections/OverviewSection'
import { TrendSection } from '@/sections/TrendSection'
import { RepositoriesSection } from '@/sections/RepositoriesSection'
import { MethodologySection } from '@/sections/MethodologySection'
import { SettingsDialog } from '@/components/SettingsDialog'

const NAV_ITEMS = [
  { href: '#overview', label: '实时总量' },
  { href: '#trend', label: '历史趋势' },
  { href: '#repositories', label: '仓库名录' },
  { href: '#methodology', label: '统计口径' },
]

export default function App() {
  const { t, lang, setLang } = useI18n()
  const {
    status,
    loading,
    connectionError,
    busyAction,
    notice,
    fetchStatus,
    refreshNow,
    saveSettings,
    notify,
  } = useMonitor()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [includeOfficial, setIncludeOfficial] = useState(true)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <a href="#overview" className="flex min-h-11 items-center gap-3">
            <RadarMark size={38} />
            <div>
              <div className="text-base font-bold leading-tight tracking-tight">MITNC Radar</div>
              <div className="text-[11px] leading-tight muted-text">{t('许可证采用观测站')}</div>
            </div>
          </a>

          <nav className="hidden items-center gap-1 md:flex" aria-label={lang === 'zh' ? '主导航' : 'Primary navigation'}>
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg px-3.5 py-2 text-xs font-medium muted-text transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]"
              >
                {t(item.label)}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-xs sm:flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  status?.run.running ? 'animate-pulse bg-[var(--signal)]' : status ? 'bg-[var(--mint)]' : 'bg-[var(--amber)]'
                }`}
                aria-hidden="true"
              />
              <span className="muted-text">
                {IS_STATIC ? t('每小时自动更新') : status?.run.running ? t('正在采集 GitHub') : status ? t('监测服务在线') : t('正在连接')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="btn-secondary inline-flex min-h-11 items-center gap-1.5 px-3 text-xs cursor-pointer"
              aria-label={t('分享本站')}
            >
              <Share2 className="h-4 w-4" />
              <span className="hidden sm:inline">{t('分享本站')}</span>
            </button>
            <button
              type="button"
              onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
              className="btn-secondary inline-flex min-h-11 items-center gap-1.5 px-3 text-xs cursor-pointer"
              aria-label={t('切换语言')}
              title={lang === 'zh' ? 'Switch to English' : '切换到中文'}
            >
              <Globe className="h-4 w-4" />
              <span>{lang === 'zh' ? 'EN' : '中文'}</span>
            </button>
            {!IS_STATIC && (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="btn-secondary inline-flex min-h-11 items-center gap-2 px-3.5 text-xs cursor-pointer"
                aria-label={t('打开监测设置')}
              >
                <Settings2 className="h-4 w-4" />
                <span className="hidden sm:inline">{t('设置')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="btn-secondary flex h-11 w-11 items-center justify-center md:hidden cursor-pointer"
              aria-expanded={mobileNavOpen}
              aria-label={t('打开导航菜单')}
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <nav className="border-t border-[var(--line)] bg-[var(--surface)] px-4 py-2 md:hidden" aria-label={lang === 'zh' ? '移动端导航' : 'Mobile navigation'}>
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className="block min-h-11 rounded-lg px-3 py-2.5 text-sm font-medium"
              >
                {t(item.label)}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-[1320px] px-4 pb-16 pt-8 sm:px-6 sm:pt-10 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-mono-code text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--signal)] sm:text-xs sm:tracking-[0.16em]">
              GitHub License Observatory · <span className="whitespace-nowrap">MITNC-1.0</span>
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[34px] sm:leading-tight">
              {t('每小时追踪，有多少仓库换上了 MIT + NO CLAUDE')}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed muted-text sm:text-base">
              {t('不以 GitHub 许可证标签为准（它识别为 Other），而是找到候选仓库后逐个读取根目录 LICENSE 原文核验。')}
            </p>
          </div>
          <a
            href="https://github.com/the-shop/mitnc"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary inline-flex min-h-11 items-center gap-1.5 px-3.5 text-xs"
          >
            {t('查看官方仓库')} <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        {connectionError && status && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[oklch(0.84_0.06_80)] bg-[var(--amber-soft)] px-4 py-3 text-xs">
            <span>{lang === 'zh' ? `与本地采集服务的连接暂时中断（${connectionError}），页面保留最后一次数据并持续重连。` : `Connection to local service interrupted (${connectionError}). Retrying automatically.`}</span>
            <button type="button" onClick={() => void fetchStatus()} className="font-medium underline underline-offset-4 cursor-pointer">{t('立即重连')}</button>
          </div>
        )}

        {loading && !status ? (
          <div className="panel flex h-80 flex-col items-center justify-center gap-3 text-sm muted-text" role="status">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--signal)]" />
            {t('正在读取本地监测状态…')}
          </div>
        ) : !status ? (
          <div className="panel flex h-80 flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="text-base font-semibold">{t('无法连接本地采集接口')}</p>
            <p className="max-w-md text-sm muted-text">{connectionError || '请确认使用 npm run dev 或 npm start 启动服务。'}</p>
            <button type="button" onClick={() => void fetchStatus()} className="btn-primary min-h-11 px-5 text-sm cursor-pointer">
              重新连接
            </button>
          </div>
        ) : (
          <div className="space-y-14">
            <OverviewSection
              status={status}
              includeOfficial={includeOfficial}
              onIncludeOfficialChange={setIncludeOfficial}
              onRefresh={refreshNow}
              onSaveSettings={saveSettings}
              onOpenSettings={() => setSettingsOpen(true)}
              busyAction={busyAction}
            />
            <TrendSection snapshots={status.snapshots} />
            <RepositoriesSection
              status={status}
              includeOfficial={includeOfficial}
              onIncludeOfficialChange={setIncludeOfficial}
            />
            <MethodologySection status={status} />
          </div>
        )}
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--surface)] py-8">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 text-xs muted-text sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <RadarMark size={26} />
            <span>MITNC Radar · {t('本地运行、真实快照、原文核验')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a href="https://github.com/the-shop/mitnc" target="_blank" rel="noreferrer" className="hover:text-[var(--ink)] hover:underline">{t('MITNC 官方仓库')}</a>
            <a href="https://github.com/kiritoko1029/mitnc-radar" target="_blank" rel="noreferrer" className="hover:text-[var(--ink)] hover:underline">{t('项目源码')}</a>
          </div>
        </div>
      </footer>

      {status && !IS_STATIC && (
        <SettingsDialog
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          status={status}
          busy={busyAction === 'settings'}
          onSave={saveSettings}
          onNotify={notify}
        />
      )}

      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-4 z-50 max-w-sm rounded-xl border px-4 py-3 text-xs font-medium shadow-xl sm:right-5 ${
            notice.tone === 'warn'
              ? 'border-[oklch(0.78_0.08_50)] bg-[var(--amber-soft)] text-[oklch(0.34_0.06_55)]'
              : 'border-[var(--line-strong)] bg-[var(--forest)] text-[oklch(0.96_0.01_165)]'
          }`}
        >
          {notice.text}
        </div>
      )}
    </div>
  )
}
