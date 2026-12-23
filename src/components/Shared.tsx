import { useEffect, useRef, useState } from 'react'
import { useI18n } from '@/i18n/useI18n'

export function RadarMark({ size = 36, dark = false }: { size?: number; dark?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill={dark ? 'oklch(0.29 0.04 172)' : '#142521'} />
      <circle cx="20" cy="20" r="13" stroke="#d5e5de" strokeOpacity="0.5" strokeWidth="1.3" />
      <circle cx="20" cy="20" r="7.5" stroke="#d5e5de" strokeOpacity="0.34" strokeWidth="1.2" />
      <path d="M20 20L31 9.5" stroke="#ef6242" strokeWidth="2" strokeLinecap="round" />
      <circle cx="27" cy="14.5" r="2.6" fill="#ef6242" />
    </svg>
  )
}

export function AnimatedNumber({ value }: { value: number | null | undefined }) {
  const target = value ?? 0
  const [shown, setShown] = useState(target)
  const prevRef = useRef(target)

  useEffect(() => {
    const from = prevRef.current
    prevRef.current = target
    if (from === target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const timer = window.setTimeout(() => setShown(target), 0)
      return () => window.clearTimeout(timer)
    }
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 240)
      const eased = 1 - Math.pow(1 - t, 3)
      setShown(Math.round(from + (target - from) * eased))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target])

  if (value == null) return <>—</>
  return <>{Math.round(shown).toLocaleString('zh-CN')}</>
}

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#c7a800',
  Python: '#3572A5',
  Rust: '#b86b3d',
  Go: '#00ADD8',
  Java: '#b07219',
  C: '#555555',
  'C++': '#f34b7d',
  'C#': '#178600',
  Shell: '#89e051',
  Ruby: '#701516',
  PHP: '#4F5D95',
  HTML: '#e34c26',
  CSS: '#663399',
  Vue: '#41b883',
  Dart: '#00B4AB',
  Kotlin: '#A97BFF',
  Swift: '#F05138',
}

export function LanguageDot({ language }: { language: string | null }) {
  const { t } = useI18n()
  const color = (language && LANGUAGE_COLORS[language]) || '#7d8d86'
  return (
    <span className="inline-flex items-center gap-2 text-sm text-[var(--ink)]">
      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
      {language || t('未标注')}
    </span>
  )
}
