import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react'

export const useBrowserLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect

const subscribe = () => () => {}
const client = () => true
const server = () => false

/** Match server markup during hydration. Client-only renders need no extra frame. */
export function usePortalReady() {
  return useSyncExternalStore(subscribe, client, server)
}
