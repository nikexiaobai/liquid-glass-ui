import { enterLayer } from './layers'
import { useEffect, useRef, type RefObject } from 'react'

/**
 * Calls `onDismiss` on a pointer press outside [anchor, popup], or on Escape.
 * Used by popovers, menus and selects.
 */
export function useDismiss(refs: Array<RefObject<HTMLElement | null>>, enabled: boolean, onDismiss: () => void) {
  const cb = useRef(onDismiss)
  cb.current = onDismiss
  const refsRef = useRef(refs)
  refsRef.current = refs

  useEffect(() => {
    if (!enabled) return
    const [anchor, panel] = refsRef.current
    const layer = enterLayer(panel?.current, anchor?.current)
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node
      if (refsRef.current.some((r) => r.current?.contains(target))) return
      if (layer.claimPointer(e)) cb.current()
    }
    const onKey = (e: KeyboardEvent) => {
      if (layer.top() && e.key === 'Escape' && !e.defaultPrevented && !e.isComposing) {
        e.preventDefault()
        cb.current()
      }
    }
    document.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('keydown', onKey)
    return () => {
      layer.leave()
      document.removeEventListener('pointerdown', onPointer, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [enabled])
}
