import { useSyncExternalStore } from 'react'
import type { GlassBreakpoint } from '../components/layout/Layout'

export type GlassScreens = Readonly<Record<GlassBreakpoint, boolean>>
const queries = {
  xs: '(max-width: 575.98px)',
  sm: '(min-width: 576px)',
  md: '(min-width: 768px)',
  lg: '(min-width: 992px)',
  xl: '(min-width: 1200px)',
  xxl: '(min-width: 1600px)',
}
const initial: GlassScreens = { xs: true, sm: false, md: false, lg: false, xl: false, xxl: false }
const listeners = new Set<() => void>()
let snapshot = initial
let media: [string, MediaQueryList][] = []

function update() {
  const next = Object.fromEntries(media.map(([name, query]) => [name, query.matches])) as GlassScreens
  if ((Object.keys(queries) as GlassBreakpoint[]).every((key) => next[key] === snapshot[key])) return
  snapshot = next
  listeners.forEach((notify) => notify())
}

function subscribe(listener: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  if (!listeners.size) {
    media = Object.entries(queries).map(([key, query]) => [key, window.matchMedia(query)])
    for (const [, query] of media) query.addEventListener('change', update)
    update()
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (!listeners.size) {
      for (const [, query] of media) query.removeEventListener('change', update)
      media = []
    }
  }
}

/** Shares one set of media-query subscriptions, with a deterministic initial SSR snapshot. */
export function useGlassBreakpoint(): GlassScreens {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => initial,
  )
}
