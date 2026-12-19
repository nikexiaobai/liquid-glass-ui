// Only the frontmost overlay handles Escape and outside clicks.
interface Layer {
  anchor?: HTMLElement | null
  targets: HTMLElement[]
}
const stack: Layer[] = []
const dismissed = new WeakSet<PointerEvent>()
export function enterLayer(
  panel?: HTMLElement | null,
  anchor?: HTMLElement | null,
  returnTo?: HTMLElement | null,
) {
  const entry: Layer = { anchor, targets: returnTo ? [returnTo] : [] }
  // React runs child effects first. A popup that starts open already sits
  // above its containing dialog by the time the dialog registers itself.
  const child = panel ? stack.findIndex((item) => item.anchor && panel.contains(item.anchor)) : -1
  if (child >= 0) stack.splice(child, 0, entry)
  else stack.push(entry)
  const top = () => stack[stack.length - 1] === entry
  return {
    top,
    // A capture listener can synchronously unmount the popup before the
    // backdrop sees the same pointerdown. Only one layer may consume it.
    claimPointer(event: PointerEvent) {
      if (!top() || dismissed.has(event)) return false
      dismissed.add(event)
      return true
    },
    leave() {
      const index = stack.indexOf(entry)
      if (index < 0) return
      stack.splice(index, 1)
      // A conditional parent can be removed before its child portal. Pass the
      // outer trigger forward in case the child's own trigger was also removed.
      const above = stack[index]
      if (above) {
        above.targets.push(...entry.targets)
        return
      }
      for (const target of entry.targets) {
        if (!target.isConnected || target === document.body) continue
        target.focus({ preventScroll: true })
        if (document.activeElement === target) break
      }
    },
  }
}
