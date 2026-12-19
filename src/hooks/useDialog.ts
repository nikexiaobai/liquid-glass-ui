import { enterLayer } from './layers'
import { useEffect, useRef, type PointerEvent, type RefObject } from 'react'

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

let lockCount = 0
let savedOverflow = ''

/**
 * Shared behaviour for modal surfaces (modal, drawer): focuses the panel,
 * traps Tab inside it, closes on Escape, locks page scroll, and gives focus
 * back to whatever had it before.
 */
export function useDialog(
  panelRef: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void,
  closeOnBackdrop = true,
) {
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const activeLayer = useRef<ReturnType<typeof enterLayer> | null>(null)

  useEffect(() => {
    if (!open) return
    const layer = enterLayer(panelRef.current, null, document.activeElement as HTMLElement | null)
    activeLayer.current = layer
    if (layer.top()) panelRef.current?.focus()

    if (lockCount++ === 0) {
      savedOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return
      if (e.key === 'Escape' && layer.top()) {
        e.preventDefault()
        e.stopPropagation()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      // A menu handling Tab can return focus to its trigger before React
      // removes its portal. Still wrap focus at the edges of this dialog.
      const inside = panelRef.current.contains(document.activeElement)
      if (!inside && !layer.top()) return
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.tabIndex >= 0 && el.getClientRects().length > 0 && !el.closest('[inert]'),
      )
      if (items.length === 0) {
        e.preventDefault()
        if (!inside) panelRef.current.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      if (
        e.shiftKey &&
        (!inside || document.activeElement === first || document.activeElement === panelRef.current)
      ) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('keydown', onKey)
      if (--lockCount === 0) document.body.style.overflow = savedOverflow
      activeLayer.current = null
      layer.leave()
    }
  }, [open, panelRef])

  return (event: PointerEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.button !== 0 || event.defaultPrevented) return
    // Prevent the subsequent mousedown from moving focus back to the body.
    event.preventDefault()
    if (closeOnBackdrop && activeLayer.current?.claimPointer(event.nativeEvent)) onCloseRef.current()
  }
}
