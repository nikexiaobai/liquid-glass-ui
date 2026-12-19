import { useMemo, type Ref, type RefCallback } from 'react'

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export function mergeRefs<T>(...refs: Array<Ref<T> | undefined>): RefCallback<T> {
  return (value) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(value)
      else if (ref) (ref as { current: T | null }).current = value
    }
  }
}

// Stable refs avoid detaching and reattaching the glass surface on every render.
export function useMergedRefs<T>(first: Ref<T>, second: Ref<T>) {
  return useMemo(() => mergeRefs(first, second), [first, second])
}
