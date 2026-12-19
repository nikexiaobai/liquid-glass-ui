import { usePortalReady } from '../../hooks/environment'
import { useMemo, useSyncExternalStore, type ReactNode } from 'react'
import { GlassPortal } from '../../config/GlassConfigProvider'
import { GlassSurface } from '../GlassSurface'
import { CloseIcon, StatusIcon, type StatusType } from '../icons'
import { cx } from '../../lib/utils'
import { useGlassLocale } from '../../locale/LocaleProvider'
import { useAutoDismiss } from './useAutoDismiss'

export interface ToastOptions {
  type?: StatusType | 'plain'
  /** Milliseconds before it hides. `0` keeps it until closed. Default 3000. */
  duration?: number
  description?: ReactNode
}

interface ToastItem extends ToastOptions {
  id: number
  message: ReactNode
  leaving?: boolean
}

const initial: ToastItem[] = []
let items = initial
let nextId = 1
const hosts = new Map<symbol, () => void>()
const exits = new Set<ReturnType<typeof setTimeout>>()
const emit = () => hosts.values().next().value?.()

function remove(id?: number) {
  const matches = (t: ToastItem) => !t.leaving && (id === undefined || t.id === id)
  if (!items.some(matches)) return
  const removed = new Set(items.filter(matches).map((t) => t.id))
  items = items.map((t) => (removed.has(t.id) ? { ...t, leaving: true } : t))
  const timer = setTimeout(() => {
    exits.delete(timer)
    items = items.filter((t) => !removed.has(t.id))
    emit()
  }, 220)
  exits.add(timer)
  emit()
}

function show(message: ReactNode, options: ToastOptions = {}): number {
  if (typeof document === 'undefined') return -1
  const id = nextId++
  items = [...items, { id, message, type: 'plain', duration: 3000, ...options }]
  emit()
  return id
}

/**
 * Show a toast from anywhere. Needs one `<GlassToaster />` mounted in the app.
 *
 * ```ts
 * toast('Saved')
 * toast.success('Uploaded', { description: '3 files' })
 * ```
 */
export const toast = Object.assign(show, {
  info: (m: ReactNode, o?: Omit<ToastOptions, 'type'>) => show(m, { ...o, type: 'info' }),
  success: (m: ReactNode, o?: Omit<ToastOptions, 'type'>) => show(m, { ...o, type: 'success' }),
  warning: (m: ReactNode, o?: Omit<ToastOptions, 'type'>) => show(m, { ...o, type: 'warning' }),
  error: (m: ReactNode, o?: Omit<ToastOptions, 'type'>) => show(m, { ...o, type: 'error' }),
  dismiss: remove,
})

// The global API owns one queue. If two roots mount hosts, only the first
// renders it. Scoped useGlassApp() queues are independent of this store.
function createHost() {
  const id = Symbol()
  const active = () => hosts.keys().next().value === id
  return {
    subscribe(notify: () => void) {
      hosts.set(id, notify)
      return () => {
        const primary = active()
        hosts.delete(id)
        if (!primary) return
        if (hosts.size) emit()
        else
          queueMicrotask(() => {
            // Strict Mode can unsubscribe and reconnect in the same commit.
            if (hosts.size) return
            exits.forEach((timer) => clearTimeout(timer))
            exits.clear()
            items = initial
          })
      }
    },
    snapshot: () => (active() ? items : null),
  }
}
const serverSnapshot = () => null

export interface GlassToasterProps {
  placement?: 'top' | 'bottom'
}

/** Renders the toasts. Mount once, near the root. */
export function GlassToaster({ placement = 'top' }: GlassToasterProps) {
  const host = useMemo(createHost, [])
  const list = useSyncExternalStore(host.subscribe, host.snapshot, serverSnapshot)
  const locale = useGlassLocale()
  if (!usePortalReady() || !list) return null

  return (
    <GlassPortal>
      <section className={cx('lg-toaster', `lg-toaster--${placement}`)} aria-label={locale.toast.region}>
        {list.map((t) => (
          <Toast key={t.id} item={t} closeLabel={locale.common.close} />
        ))}
      </section>
    </GlassPortal>
  )
}

function Toast({ item, closeLabel }: { item: ToastItem; closeLabel: string }) {
  const timers = useAutoDismiss(item.leaving ? 0 : (item.duration ?? 3000), () => remove(item.id))
  const urgent = item.type === 'error' || item.type === 'warning'
  return (
    <GlassSurface
      role={urgent ? 'alert' : 'status'}
      radius={22}
      blur={16}
      refraction={28}
      className={cx(
        'lg-toast',
        item.leaving && 'lg-toast--leaving',
        item.type !== 'plain' && `lg-tone--${item.type}`,
      )}
      {...timers}
    >
      {item.type && item.type !== 'plain' && (
        <span className="lg-alert__icon">
          <StatusIcon type={item.type} />
        </span>
      )}
      <div className="lg-alert__content">
        <div className="lg-toast__message">{item.message}</div>
        {item.description && <div className="lg-alert__desc">{item.description}</div>}
      </div>
      <button type="button" className="lg-icon-btn" aria-label={closeLabel} onClick={() => remove(item.id)}>
        <CloseIcon />
      </button>
    </GlassSurface>
  )
}
