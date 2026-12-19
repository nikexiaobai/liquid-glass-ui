import { useBrowserLayoutEffect } from '../../hooks/environment'
import { type RefObject } from 'react'
import type { Side } from '../../hooks/useFloating'
import type { GlassTourStep } from './Extras'

const sides: Side[] = ['bottom', 'top', 'right', 'left']
const opposite: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }
const inset = 10
const distance = 14
const clamp = (value: number, max: number) => Math.max(inset, Math.min(value, max - inset))

/** Keep the spotlight and panel in one coordinate system on scroll, resize and step changes. */
export function useTourLayout(
  panel: RefObject<HTMLElement | null>,
  spot: RefObject<HTMLDivElement | null>,
  visible: boolean,
  target: GlassTourStep['target'],
  index: number,
  placement: Side,
  gap: number,
) {
  useBrowserLayoutEffect(() => {
    const dialog = panel.current
    const ring = spot.current
    if (!visible || !dialog || !ring) return
    const resolve = () =>
      typeof target === 'function' ? target() : target && 'current' in target ? target.current : target
    const element = resolve()
    const rect = element?.getBoundingClientRect()
    if (
      rect &&
      (rect.top < gap || rect.bottom > innerHeight - gap || rect.left < gap || rect.right > innerWidth - gap)
    ) {
      element?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
    }

    const update = () => {
      const root = ring.parentElement!.getBoundingClientRect()
      const w = root.width
      const h = root.height
      const pw = dialog.offsetWidth
      const ph = dialog.offsetHeight
      const box = resolve()?.getBoundingClientRect()
      let x = (w - pw) / 2
      let y = (h - ph) / 2
      const left = Math.max(0, (box?.left ?? 0) - root.left - gap)
      const right = Math.min(w, (box?.right ?? 0) - root.left + gap)
      const top = Math.max(0, (box?.top ?? 0) - root.top - gap)
      const bottom = Math.min(h, (box?.bottom ?? 0) - root.top + gap)
      if (box?.width && box.height && right > left && bottom > top) {
        Object.assign(ring.style, {
          left: left + 'px',
          top: top + 'px',
          width: right - left + 'px',
          height: bottom - top + 'px',
        })
        const space = { top: top - ph, bottom: h - bottom - ph, left: left - pw, right: w - right - pw }
        const order = [placement, opposite[placement], ...sides]
        const side =
          order.find((s) => space[s] >= distance + inset) ??
          sides.reduce((best, s) => (space[s] > space[best] ? s : best), placement)
        x = side === 'left' ? left - pw - distance : side === 'right' ? right + distance : (left + right - pw) / 2
        y = side === 'top' ? top - ph - distance : side === 'bottom' ? bottom + distance : (top + bottom - ph) / 2
        ring.dataset.active = 'true'
      } else {
        // A missing or unmounted target is a normal, centered step.
        delete ring.dataset.active
        Object.assign(ring.style, { left: w / 2 + 'px', top: h / 2 + 'px', width: '0', height: '0' })
      }
      dialog.style.left = clamp(x, w - pw) + 'px'
      dialog.style.top = clamp(y, h - ph) + 'px'
    }

    update()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
    observer?.observe(dialog)
    if (element) observer?.observe(element)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [visible, panel, spot, target, index, placement, gap])
}
