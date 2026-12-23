import { useContext } from 'react'
import { I18nContext } from './context'
import type { Lang } from './context'

export type { Lang }

export function useI18n() {
  return useContext(I18nContext)
}
