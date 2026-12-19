import { useBrowserLayoutEffect } from './environment'
import { useState, type CSSProperties, type RefObject } from 'react'

export type Side = 'top' | 'bottom' | 'left' | 'right'
export type Placement = Side | `${Side}-start` | `${Side}-end`

interface FloatingOptions {
  open: boolean
  placement?: Placement
  /** Gap between anchor and floating element, px. */
  offset?: number
  /** Make the floating element at least as wide as the anchor. */
  matchWidth?: boolean
}

const PADDING = 8
const opposite: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }

/**
 * Positions a `position: fixed` element next to an anchor, flipping to the
 * other side when there is no room and clamping inside the viewport.
 */
export function useFloating(
  anchorRef: RefObject<HTMLElement | null>,
  floatingRef: RefObject<HTMLElement | null>,
  { open, placement = 'bottom', offset = 8, matchWidth = false }: FloatingOptions,
): { style: CSSProperties; side: Side; ready: boolean } {
  const [state, setState] = useState<{ x: number; y: number; side: Side; minWidth?: number } | null>(null)

  useBrowserLayoutEffect(() => {
    if (!open) {
      setState(null)
      return
    }

    const update = () => {
      const anchor = anchorRef.current
      const floating = floatingRef.current
      if (!anchor || !floating) return

      const a = anchor.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const minWidth = matchWidth ? Math.min(a.width, Math.max(0, vw - PADDING * 2)) : undefined
      const fw = Math.max(floating.offsetWidth, minWidth ?? 0)
      const fh = floating.offsetHeight

      const [sideRaw, align = 'center'] = placement.split('-') as [Side, 'start' | 'end' | undefined]
      let side = sideRaw

      const room: Record<Side, number> = {
        top: a.top,
        bottom: vh - a.bottom,
        left: a.left,
        right: vw - a.right,
      }
      const need = side === 'top' || side === 'bottom' ? fh + offset + PADDING : fw + offset + PADDING
      if (room[side] < need && room[opposite[side]] > room[side]) side = opposite[side]

      let x: number
      let y: number
      if (side === 'top' || side === 'bottom') {
        y = side === 'bottom' ? a.bottom + offset : a.top - offset - fh
        x = align === 'start' ? a.left : align === 'end' ? a.right - fw : a.left + a.width / 2 - fw / 2
      } else {
        x = side === 'right' ? a.right + offset : a.left - offset - fw
        y = align === 'start' ? a.top : align === 'end' ? a.bottom - fh : a.top + a.height / 2 - fh / 2
      }

      // Large pickers may not fit on either side of a visible trigger.
      // Let the popup leave the viewport together with an offscreen anchor.
      const visible = a.bottom > 0 && a.top < vh && a.left < vw && a.right > 0
      if (visible || side === 'top' || side === 'bottom') x = Math.max(PADDING, Math.min(x, vw - fw - PADDING))
      if (visible || side === 'left' || side === 'right') y = Math.max(PADDING, Math.min(y, vh - fh - PADDING))

      setState((prev) =>
        prev && prev.x === x && prev.y === y && prev.side === side && prev.minWidth === minWidth
          ? prev
          : { x, y, side, minWidth },
      )
    }

    update()
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    const ro = new ResizeObserver(update)
    if (anchorRef.current) ro.observe(anchorRef.current)
    if (floatingRef.current) ro.observe(floatingRef.current)
    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      ro.disconnect()
    }
  }, [open, placement, offset, matchWidth, anchorRef, floatingRef])

  const style: CSSProperties = state
    ? { position: 'fixed', left: state.x, top: state.y, minWidth: state.minWidth }
    : { position: 'fixed', left: 0, top: 0, visibility: 'hidden' }

  return { style, side: state?.side ?? (placement.split('-')[0] as Side), ready: state !== null }
}
