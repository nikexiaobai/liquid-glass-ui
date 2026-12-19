import { useBrowserLayoutEffect } from './environment'
import { useCallback, useRef, useState, type CSSProperties } from 'react'

/**
 * Tracks the position of the active item so a highlight can slide under it.
 * Used by the navbar, tabs and segmented control.
 */
export function useSlidingIndicator(activeKey: string | undefined, keys: string[]) {
  const items = useRef(new Map<string, HTMLElement>())
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  // Compare ordered keys even when a parent recreates its arrays.
  // ResizeObserver handles changes to labels and font sizes.
  const order = JSON.stringify(keys)

  const itemRef = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) items.current.set(key, el)
      else items.current.delete(key)
    },
    [],
  )

  const active = useRef<HTMLElement | undefined>(undefined)
  const measure = useCallback(() => {
    const el = active.current
    if (!el) {
      setBox(null)
      return
    }
    const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = el
    setBox((prev) =>
      prev && prev.x === x && prev.y === y && prev.w === w && prev.h === h ? prev : { x, y, w, h },
    )
  }, [])

  useBrowserLayoutEffect(() => {
    active.current = activeKey != null ? items.current.get(activeKey) : undefined
    measure()
  }, [activeKey, order, measure])

  // Selecting another item doesn't change the set of observed elements.
  useBrowserLayoutEffect(() => {
    const ro = new ResizeObserver(measure)
    items.current.forEach((el) => ro.observe(el, { box: 'border-box' }))
    return () => ro.disconnect()
  }, [order, measure])

  const style: CSSProperties | undefined = box
    ? { transform: `translate(${box.x}px, ${box.y}px)`, width: box.w, height: box.h }
    : undefined

  return { itemRef, style }
}
