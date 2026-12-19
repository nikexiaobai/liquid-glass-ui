// All active glass surfaces share a resize observer and a preference listener.
type OnSize = (width: number, height: number) => void
const listeners = new Map<HTMLElement, OnSize>()
let observer: ResizeObserver | undefined
let transparency: MediaQueryList | undefined

function updatePreference() {
  if (transparency?.matches) {
    observer?.disconnect()
    listeners.forEach((onSize) => onSize(0, 0))
  } else {
    listeners.forEach((_, element) => observer?.observe(element, { box: 'border-box' }))
  }
}

export function observeSize(element: HTMLElement, onSize: OnSize) {
  observer ??= new ResizeObserver((entries) => {
    if (transparency?.matches) return
    for (const entry of entries) {
      const target = entry.target as HTMLElement
      const box = entry.borderBoxSize?.[0]
      listeners.get(target)?.(
        Math.round(box?.inlineSize ?? target.offsetWidth),
        Math.round(box?.blockSize ?? target.offsetHeight),
      )
    }
  })
  if (listeners.size === 0) {
    transparency = window.matchMedia?.('(prefers-reduced-transparency: reduce)')
    transparency?.addEventListener('change', updatePreference)
  }
  listeners.set(element, onSize)
  if (transparency?.matches) onSize(0, 0)
  else observer.observe(element, { box: 'border-box' })
  return () => {
    observer?.unobserve(element)
    listeners.delete(element)
    if (listeners.size === 0) transparency?.removeEventListener('change', updatePreference)
  }
}
