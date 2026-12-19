import { messages, type GlassMessages } from './messages'
import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { enUS } from './en-US'
import type { GlassLocale } from './types'

const LocaleContext = createContext<GlassLocale>(enUS)

export interface GlassLocaleProviderProps {
  /** A locale object such as `zhCN` or `enUS`. Defaults to `enUS`. */
  locale: GlassLocale
  children?: ReactNode
}

/** Sets the language for the built-in text of every glass component below it. */
export function GlassLocaleProvider({ locale, children }: GlassLocaleProviderProps) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

/** The active locale. Falls back to English outside a provider. */
export function useGlassLocale(): GlassLocale {
  return useContext(LocaleContext)
}

export function useGlassMessages(): GlassMessages {
  const locale = useGlassLocale()
  const base = locale.code.startsWith('zh') ? messages.zh : messages.en
  return useMemo(
    () => (locale.messages && locale.messages !== base ? { ...base, ...locale.messages } : base),
    [base, locale.messages],
  )
}
