import { useBrowserLayoutEffect } from './environment'
import { useCallback, useRef, useState, type UIEvent } from 'react'
import { flushSync } from 'react-dom'

export function useVirtualWindow(count: number, height: number, itemHeight: number, overscan = 8, enabled = true) {
  const viewport = useRef<HTMLDivElement>(null)
  const [offset, setOffset] = useState(0)
  const row = Math.max(1, itemHeight)
  const size = Math.max(1, height)
  const buffer = Math.max(0, Math.floor(overscan))
  const limit = Math.max(0, count * row - size)
  const top = Math.min(offset, limit)
  const start = enabled ? Math.max(0, Math.floor(top / row) - buffer) : 0
  const end = enabled ? Math.min(count, Math.ceil((top + size) / row) + buffer) : count
  // Let the compositor scroll within the current row. Keep the overscan
  // symmetric as soon as a visible row changes, including direction changes.
  const onScroll = useCallback(
    (e: UIEvent<HTMLElement>) => {
      if (!enabled) return
      const next = Math.min(limit, Math.max(0, e.currentTarget.scrollTop))
      // A fast fling, scrollbar drag or coalesced event after a long task
      // can jump beyond the mounted rows. Commit that new window before
      // paint, without forcing every normal scroll event to flush React.
      if (next < start * row || next + size > end * row + 0.5) {
        flushSync(() => setOffset(next))
        return
      }
      setOffset((previous) => {
        if (
          Math.floor(previous / row) === Math.floor(next / row) &&
          Math.ceil((previous + size) / row) === Math.ceil((next + size) / row)
        )
          return previous
        return next
      })
    },
    [enabled, limit, row, size, start, end],
  )
  useBrowserLayoutEffect(() => {
    const el = viewport.current
    if (enabled && el) setOffset(Math.min(limit, Math.max(0, el.scrollTop)))
  }, [enabled, limit, row])
  const scrollTo = useCallback(
    (index: number, align: 'start' | 'center' | 'end' | 'auto' = 'auto') => {
      const el = viewport.current
      if (!el) return
      const pos = Math.min(Math.max(index, 0), Math.max(0, count - 1)) * row
      const h = el.clientHeight || size
      let next = pos
      if (align === 'center') next -= (h - row) / 2
      else if (align === 'end') next -= h - row
      else if (align === 'auto') {
        if (pos >= el.scrollTop && pos + row <= el.scrollTop + h) {
          if (enabled) setOffset(el.scrollTop)
          return
        }
        if (pos > el.scrollTop) next -= h - row
      }
      el.scrollTop = Math.max(0, next)
      if (enabled) setOffset(el.scrollTop)
    },
    [count, row, size, enabled],
  )
  return { viewport, start, end, before: start * row, after: (count - end) * row, row, onScroll, scrollTo }
}
