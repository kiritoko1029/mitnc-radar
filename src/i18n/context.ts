import { createContext } from 'react'

export type Lang = 'zh' | 'en'
export type Vars = Record<string, string | number>
export interface I18nValue {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (template: string, vars?: Vars) => string
}
export const I18nContext = createContext<I18nValue>({
  lang: 'zh',
  setLang: () => {},
  t: (s) => s,
})
