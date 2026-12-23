import type { Lang } from '@/i18n/useI18n'

export const OFFICIAL_REPO = 'the-shop/mitnc'

export function formatNumber(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—'
  return Math.round(value).toLocaleString('en-US')
}

export function formatCompact(value: number | null | undefined): string {
  if (value == null) return '—'
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (Math.abs(value) >= 10_000) return `${(value / 1_000).toFixed(1)}k`
  return value.toLocaleString('en-US')
}

export function formatDateTime(iso: string | null | undefined, withYear = false, lang: Lang = 'zh'): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-GB', {
    ...(withYear ? { year: 'numeric' as const } : {}),
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatClock(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatDuration(ms: number | null | undefined, lang: Lang = 'zh'): string {
  if (ms == null || ms < 0) return '—'
  const seconds = Math.round(ms / 1000)
  if (lang === 'en') {
    if (seconds < 60) return `${seconds}s`
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return s ? `${m}m ${s}s` : `${m}m`
  }
  if (seconds < 60) return `${seconds} 秒`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return s ? `${m} 分 ${s} 秒` : `${m} 分钟`
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':')
}

export function timeAgo(iso: string | null | undefined, lang: Lang = 'zh'): string {
  if (!iso) return '—'
  const diff = Date.now() - Date.parse(iso)
  if (!Number.isFinite(diff)) return '—'
  if (lang === 'en') {
    if (diff < 45_000) return 'just now'
    if (diff < 3_600_000) return `${Math.max(1, Math.floor(diff / 60_000))} min ago`
    if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} hr ago`
    return `${Math.floor(diff / 86_400_000)} days ago`
  }
  if (diff < 45_000) return '刚刚'
  if (diff < 3_600_000) return `${Math.max(1, Math.floor(diff / 60_000))} 分钟前`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`
  return `${Math.floor(diff / 86_400_000)} 天前`
}

export function triggerLabel(trigger: string, lang: Lang = 'zh'): string {
  if (lang === 'en') {
    if (trigger === 'initial') return 'Initial baseline'
    if (trigger === 'scheduled') return 'Scheduled'
    if (trigger === 'aggregate') return 'Aggregate'
    return 'Manual scan'
  }
  if (trigger === 'initial') return '初始基线'
  if (trigger === 'scheduled') return '整点自动'
  if (trigger === 'aggregate') return '区间汇总'
  return '手动扫描'
}
