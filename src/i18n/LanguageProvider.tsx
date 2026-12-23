import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { EN } from './dict'
import { I18nContext, type Lang } from './context'

function initialLang(): Lang {
  try {
    const saved = window.localStorage.getItem('mitnc-radar-lang')
    if (saved === 'zh' || saved === 'en') return saved
  } catch {
    // Ignore storage errors.
  }
  if (typeof window !== 'undefined' && (window.location.pathname === '/zh' || window.location.pathname === '/zh/' || window.location.pathname.endsWith('/zh.html'))) return 'zh'
  return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      window.localStorage.setItem('mitnc-radar-lang', next)
    } catch {
      // Ignore storage errors.
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
  }, [lang])

  const t = useCallback(
    (template: string, vars?: Record<string, string | number>) => {
      let out = template
      if (lang === 'en') {
        const hit = EN[template]
        if (hit !== undefined) {
          out = hit
        } else if (/[\u4e00-\u9fff]/.test(template)) {
          console.warn(`MISSING_I18N ${template}`)
        }
      }
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          out = out.split(`{${k}}`).join(String(v))
        }
      }
      return out
    },
    [lang],
  )

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>
}
