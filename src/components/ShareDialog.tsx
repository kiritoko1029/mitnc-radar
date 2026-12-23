import { useState } from 'react'
import { Check, Copy, Download, Share2, ArrowUpRight, Image as ImageIcon, Loader2, AlertCircle } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useI18n } from '@/i18n/useI18n'
import type { Lang } from '@/i18n/context'

const SITE_ORIGIN = 'https://mitnc-radar.laveu.de'

type ImageStatus = 'idle' | 'copying' | 'ok' | 'fallback' | 'error'

async function writeTextFallback(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const el = document.createElement('textarea')
      el.value = text
      el.style.position = 'fixed'
      el.style.opacity = '0'
      document.body.appendChild(el)
      el.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(el)
      return ok
    } catch {
      return false
    }
  }
}

function ShareDialogBody() {
  const { t, lang } = useI18n()
  const [cardLang, setCardLang] = useState<Lang>(lang)
  const [copied, setCopied] = useState(false)
  const [imgStatus, setImgStatus] = useState<ImageStatus>('idle')

  const cardUrl = cardLang === 'zh' ? `${SITE_ORIGIN}/zh` : `${SITE_ORIGIN}/`
  const imgSrc = cardLang === 'zh' ? '/og-image-zh.png' : '/og-image.png'

  const shareTitle =
    cardLang === 'zh'
      ? 'MITNC Radar — MITNC-1.0 实时采用核验'
      : 'MITNC Radar — Live MITNC-1.0 adoption tracker'
  const shareText =
    cardLang === 'zh'
      ? `每小时核验 GitHub 上的 MITNC-1.0 采用仓库，追踪新增与撤换：\n${cardUrl}`
      : `Hourly LICENSE-text verification of MITNC-1.0 adoption on GitHub:\n${cardUrl}`

  const copyLink = async () => {
    if (await writeTextFallback(cardUrl)) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    }
  }

  const copyImage = async () => {
    if (imgStatus === 'copying') return
    setImgStatus('copying')

    const canWriteImage =
      window.isSecureContext &&
      typeof navigator.clipboard?.write === 'function' &&
      typeof ClipboardItem !== 'undefined'

    if (canWriteImage) {
      const fetchPng = () =>
        fetch(`${imgSrc}?t=${Date.now()}`, { cache: 'no-store' }).then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`)
          return r.blob()
        }).then((b) => (b.type === 'image/png' ? b : new Blob([b], { type: 'image/png' })))

      try {
        // Pass the Promise synchronously inside the click gesture (required by Safari).
        const blobPromise = fetchPng()
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })])
        setImgStatus('ok')
        window.setTimeout(() => setImgStatus((s) => (s === 'ok' ? 'idle' : s)), 3200)
        return
      } catch {
        try {
          // Retry once with an already-resolved Blob for browsers rejecting Promise values.
          const resolved = await fetchPng()
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': resolved })])
          setImgStatus('ok')
          window.setTimeout(() => setImgStatus((s) => (s === 'ok' ? 'idle' : s)), 3200)
          return
        } catch {
          // Fall through to honest URL fallback.
        }
      }
    }

    const imageUrl = `${window.location.origin}${imgSrc}`
    const ok = await writeTextFallback(imageUrl)
    setImgStatus(ok ? 'fallback' : 'error')
    window.setTimeout(() => setImgStatus((s) => (s === 'fallback' || s === 'error' ? 'idle' : s)), 6000)
  }

  const nativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: cardUrl })
      } catch {
        // User cancelled or share sheet dismissed.
      }
    } else {
      await copyLink()
    }
  }

  const xUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(cardUrl)}&text=${encodeURIComponent(shareTitle)}`
  const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(cardUrl)}&text=${encodeURIComponent(shareText)}`

  return (
    <>
      <div className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--surface-soft)] p-1.5">
        {(['zh', 'en'] as const).map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => {
              setCardLang(code)
              setImgStatus('idle')
            }}
            aria-pressed={cardLang === code}
            className={`min-h-9 flex-1 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
              cardLang === code
                ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm border border-[var(--line)]'
                : 'text-[var(--subtle)] hover:text-[var(--ink)] border border-transparent'
            }`}
          >
            {code === 'zh' ? t('中文卡片') : t('英文卡片')}
          </button>
        ))}
      </div>

      <div className="mt-4">
        <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--forest)]">
          <img
            src={imgSrc}
            alt={t('预览卡片')}
            className="block aspect-[1200/630] w-full object-cover"
            width={1200}
            height={630}
          />
        </div>
        <p className="mt-2.5 text-xs leading-relaxed muted-text">
          {t('粘贴链接可显示每小时自动更新的卡片；直接粘贴图片则为当前静态快照。')}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--surface-soft)] px-3.5 py-3">
        <span className="font-mono-code min-w-0 flex-1 truncate text-xs text-[var(--ink)]">{cardUrl}</span>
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
        <button
          type="button"
          onClick={() => void copyImage()}
          disabled={imgStatus === 'copying'}
          className="btn-primary flex min-h-11 items-center justify-center gap-2 px-4 text-xs cursor-pointer"
        >
          {imgStatus === 'copying' ? <Loader2 className="h-4 w-4 animate-spin" /> : imgStatus === 'ok' ? <Check className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
          {imgStatus === 'copying' ? t('复制中…') : imgStatus === 'ok' ? t('已复制图片') : t('复制图片到剪贴板')}
        </button>
        <a href={imgSrc} download={cardLang === 'zh' ? 'mitnc-radar-card-zh.png' : 'mitnc-radar-card-en.png'} className="btn-secondary flex min-h-11 items-center justify-center gap-2 px-4 text-xs">
          <Download className="h-4 w-4" /> {t('下载分享卡片')}
        </a>
      </div>

      <div aria-live="polite" className="min-h-0">
        {imgStatus === 'ok' && (
          <p role="status" className="mt-2.5 flex items-start gap-2 rounded-lg bg-[var(--mint-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--ink)]">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--mint)]" />
            {t('图片已复制，可直接粘贴到聊天或社交平台')}
          </p>
        )}
        {imgStatus === 'fallback' && (
          <p role="status" className="mt-2.5 flex items-start gap-2 rounded-lg bg-[var(--amber-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--ink)]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--amber)]" />
            {t('当前浏览器未允许直接复制图片，已改为复制图片链接（也可点下载后粘贴）')}
          </p>
        )}
        {imgStatus === 'error' && (
          <p role="alert" className="mt-2.5 flex items-start gap-2 rounded-lg bg-[var(--amber-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--ink)]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--amber)]" />
            {t('复制失败，请下载图片或复制链接分享')}
          </p>
        )}
      </div>

      <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
        <button type="button" onClick={() => void nativeShare()} className="btn-secondary flex min-h-11 items-center justify-center gap-2 px-3 text-xs cursor-pointer">
          <Share2 className="h-4 w-4" /> {t('系统分享')}
        </button>
        <a href={xUrl} target="_blank" rel="noreferrer" className="btn-secondary flex min-h-11 items-center justify-center gap-2 px-3 text-xs">
          {t('分享到 X')} <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
        <a href={tgUrl} target="_blank" rel="noreferrer" className="btn-secondary flex min-h-11 items-center justify-center gap-2 px-3 text-xs">
          Telegram <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </>
  )
}

export function ShareDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useI18n()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto border-[var(--line)] bg-[var(--surface)] p-6 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-[var(--ink)]">{t('分享 MITNC Radar')}</DialogTitle>
          <DialogDescription className="text-sm muted-text">{t('把实时核验结果分享给朋友')}</DialogDescription>
        </DialogHeader>
        {open && <ShareDialogBody />}
      </DialogContent>
    </Dialog>
  )
}
