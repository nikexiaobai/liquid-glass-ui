import { createContext, useContext, useMemo, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { GlassLocaleProvider, useGlassLocale } from '../locale/LocaleProvider'
import type { GlassLocale } from '../locale/types'

export interface GlassTokens {
  accent?: string
  foreground?: string
  muted?: string
  tint?: string
  rim?: string
  shadow?: string
  fontFamily?: string
  /** Corner radius of panels in CSS pixels. Pills retain their shape. */
  radius?: number
  /** Multiplier for the local blur radius. */
  blur?: number
  /** Multiplier for refraction. Zero skips displacement maps. */
  refraction?: number
  saturation?: number
}

export interface GlassConfig {
  theme?: 'light' | 'dark' | 'system'
  tokens?: GlassTokens
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  motion?: boolean
  direction?: 'ltr' | 'rtl'
  getPopupContainer?: () => HTMLElement
}

export interface GlassConfigProviderProps extends GlassConfig {
  locale?: GlassLocale
  children?: ReactNode
}

const Context = createContext<GlassConfig>({})
export function useGlassConfig() {
  return useContext(Context)
}

export function useDisabled(own?: boolean) {
  const config = useGlassConfig()
  return own ?? config.disabled ?? false
}

const variables = {
  accent: '--lg-accent',
  foreground: '--lg-fg',
  muted: '--lg-fg-muted',
  tint: '--lg-tint',
  rim: '--lg-rim',
  shadow: '--lg-shadow',
  fontFamily: '--lg-font',
}

function Scope({ config, children }: { config: GlassConfig; children: ReactNode }) {
  const vars: Record<string, string> = { display: 'contents' }
  const tokens = config.tokens
  if (tokens) {
    for (const [key, variable] of Object.entries(variables)) {
      const value = tokens[key as keyof typeof variables]
      if (value !== undefined) vars[variable] = value
    }
  }
  return (
    <div
      className="lg-scope"
      dir={config.direction}
      style={vars as CSSProperties}
      data-lg-theme={config.theme}
      data-lg-size={config.size}
      data-lg-motion={config.motion === false ? 'off' : undefined}
    >
      {children}
    </div>
  )
}

export function GlassConfigProvider({
  locale,
  children,
  tokens,
  theme,
  size,
  disabled,
  motion,
  direction,
  getPopupContainer,
}: GlassConfigProviderProps) {
  const current = useGlassLocale()
  const parent = useGlassConfig()
  const value = useMemo<GlassConfig>(
    () => ({
      tokens: { ...parent.tokens, ...tokens },
      theme: theme ?? parent.theme,
      size: size ?? parent.size,
      disabled: disabled ?? parent.disabled,
      motion: motion ?? parent.motion,
      direction: direction ?? parent.direction,
      getPopupContainer: getPopupContainer ?? parent.getPopupContainer,
    }),
    [parent, tokens, theme, size, disabled, motion, direction, getPopupContainer],
  )
  return (
    <Context.Provider value={value}>
      <GlassLocaleProvider locale={locale ?? current}>
        <Scope config={value}>{children}</Scope>
      </GlassLocaleProvider>
    </Context.Provider>
  )
}

/** Keep scoped tokens and direction when React portals leave the DOM subtree. */
export function GlassPortal({ children }: { children: ReactNode }) {
  const config = useGlassConfig()
  if (typeof document === 'undefined') return null
  return createPortal(<Scope config={config}>{children}</Scope>, config.getPopupContainer?.() ?? document.body)
}
