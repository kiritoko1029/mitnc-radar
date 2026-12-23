import { useState } from 'react'
import { Check, Copy, Download, Share2, ArrowUpRight } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useI18n } from '@/i18n/useI18n'

const CANONICAL_URL = 'https://mitnc-radar.laveu.de/'

export function ShareDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t, lang } = useI18n()
  const [copied, setCopied] = useState(false)

  const metaTitle =
    typeof document !== 'undefined'
      ? document.querySelector('meta[property="og:title"]')?.getAttribute('content') || 'MITNC Radar'
      : 'MITNC Radar'
  const metaDesc =
    typeof document !== 'undefined'
      ? document.querySelector('meta[property="og:description"]')?.getAttribute('content') || ''
      : ''

  const shareText = lang === 'zh'
    ? `MITNC-1.0 采用监测：${metaDesc || '每小时核验 GitHub 上的采用仓库'}\n${CANONICAL_URL}`
    : `${metaDesc || metaTitle}\n${CANONICAL_URL}`

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(CANONICAL_URL)
      setCopied(true)
    } catch {
      try {
        const el = document.createElement('textarea')
        el.value = CANONICAL_URL
        el.style.position = 'fixed'
        el.style.opacity = '0'
        document.body.appendChild(el)
        el.select()
        document.execCommand('copy')
        document.body.removeChild(el)
        setCopied(true)
      } catch {
        setCopied(false)
        return
      }
    }
    window.setTimeout(() => setCopied(false), 2200)
  }

  const nativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: metaTitle, text: shareText, url: CANONICAL_URL })
      } catch {
        // User cancelled or share sheet dismissed.
      }
    } else {
      await copyLink()
    }
  }

  const xUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(CANONICAL_URL)}&text=${encodeURIComponent(lang === 'zh' ? `MITNC-1.0 实时采用核验：${metaTitle}` : metaTitle)}`
  const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(CANONICAL_URL)}&text=${encodeURIComponent(shareText)}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto border-[var(--line)] bg-[var(--surface)] p-6 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-[var(--ink)]">{t('分享 MITNC Radar')}</DialogTitle>
          <DialogDescription className="text-sm muted-text">{t('把实时核验结果分享给朋友')}</DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--forest)]">
            <img
              src="/og-image.png"
              alt={t('预览卡片')}
              className="block aspect-[1200/630] w-full object-cover"
              width={1200}
              height={630}
            />
          </div>
          <p className="mt-2.5 text-xs leading-relaxed muted-text">
            {t('粘贴链接到 X、Telegram、Slack 等应用时会显示这张实时卡片；图片每小时自动更新。')}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--surface-soft)] px-3.5 py-3">
          <span className="font-mono-code min-w-0 flex-1 truncate text-xs text-[var(--ink)]">{CANONICAL_URL}</span>
          <button
            type="button"
            onClick={copyLink}
            className="btn-primary inline-flex min-h-10 shrink-0 items-center gap-1.5 px-3.5 text-xs cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? t('已复制链接') : t('复制链接')}
          </button>
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <a href="/og-image.png" download="mitnc-radar-share-card.png" className="btn-secondary flex min-h-11 items-center justify-center gap-2 px-4 text-xs">
            <Download className="h-4 w-4" /> {t('下载分享卡片')}
          </a>
          <button type="button" onClick={() => void nativeShare()} className="btn-secondary flex min-h-11 items-center justify-center gap-2 px-4 text-xs cursor-pointer">
            <Share2 className="h-4 w-4" /> {t('系统分享')}
          </button>
          <a href={xUrl} target="_blank" rel="noreferrer" className="btn-secondary flex min-h-11 items-center justify-center gap-2 px-4 text-xs">
            {t('分享到 X')} <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a href={tgUrl} target="_blank" rel="noreferrer" className="btn-secondary flex min-h-11 items-center justify-center gap-2 px-4 text-xs">
            Telegram <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </DialogContent>
    </Dialog>
  )
}
