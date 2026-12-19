import { useEffect, useRef, useState, type FocusEvent } from 'react'

/** Pause while either the pointer or keyboard focus is inside the notice. */
export function useAutoDismiss(duration: number, close: () => void) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const remaining = useRef<number | null>(duration)
  const dismiss = useRef(close)
  dismiss.current = close
  useEffect(() => {
    remaining.current = duration
  }, [duration])
  const paused = hovered || focused
  useEffect(() => {
    if (duration <= 0 || paused || remaining.current === null) return
    const start = performance.now()
    const timer = window.setTimeout(() => {
      remaining.current = null
      dismiss.current()
    }, remaining.current)
    return () => {
      window.clearTimeout(timer)
      if (remaining.current !== null)
        remaining.current = Math.max(0, remaining.current - (performance.now() - start))
    }
  }, [duration, paused])

  return {
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    onFocus: () => setFocused(true),
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
    },
  }
}
