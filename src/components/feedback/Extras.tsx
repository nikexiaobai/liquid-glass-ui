import { useBrowserLayoutEffect, usePortalReady } from '../../hooks/environment'
import {
  cloneElement,
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react'
import {
  GlassConfigProvider,
  GlassPortal,
  useDisabled,
  useGlassConfig,
  type GlassConfigProviderProps,
} from '../../config/GlassConfigProvider'
import { useControllableState } from '../../hooks/useControllableState'
import { useDialog } from '../../hooks/useDialog'
import { useDismiss } from '../../hooks/useDismiss'
import { useFloating, type Placement, type Side } from '../../hooks/useFloating'
import { cx } from '../../lib/utils'
import { useGlassMessages } from '../../locale/LocaleProvider'
import { GlassButton } from '../GlassButton'
import { GlassModal } from '../GlassModal'
import { GlassSurface } from '../GlassSurface'
import { CloseIcon, StatusIcon, type StatusType } from '../icons'
import type { ToastOptions } from './GlassToast'
import { useAutoDismiss } from './useAutoDismiss'
import { useTourLayout } from './useTourLayout'

export type GlassNotificationPlacement = 'topRight' | 'topLeft' | 'bottomRight' | 'bottomLeft'

export interface GlassNotificationOptions {
  title: ReactNode
  description?: ReactNode
  type?: StatusType
  /** 操作区 / Actions below the description. */
  action?: ReactNode
  icon?: ReactNode | false
  /** 自动关闭时间（毫秒），0 表示不自动关闭 / Milliseconds before dismissal, 0 to persist. */
  duration?: number
  placement?: GlassNotificationPlacement
  /** 显示关闭按钮 / Show a close button. */
  closable?: boolean
  onClose?: () => void
  className?: string
  style?: CSSProperties
}

export interface GlassNotificationProps extends GlassNotificationOptions {
  open?: boolean
  /** 初始显示状态 / Initial visibility. */
  defaultOpen?: boolean
  /** 显示状态改变时触发 / Called when visibility changes. */
  onOpenChange?: (open: boolean) => void
}

type NoticeProps = Omit<GlassNotificationOptions, 'type' | 'placement' | 'onClose'> & {
  type?: StatusType | 'plain'
  close: () => void
  compact?: boolean
}

// A change to the callback identity must not restart the countdown.
function Notice({
  title,
  description,
  action,
  icon,
  type = 'info',
  duration = 4500,
  closable = true,
  close,
  compact,
  className,
  style,
}: NoticeProps) {
  const m = useGlassMessages()
  const timers = useAutoDismiss(duration, close)

  return (
    <GlassSurface
      radius={compact ? 22 : 20}
      blur={16}
      refraction={28}
      role={type === 'warning' || type === 'error' ? 'alert' : 'status'}
      aria-atomic="true"
      className={cx(compact ? 'lg-toast' : 'lg-notification', type !== 'plain' && 'lg-tone--' + type, className)}
      style={style}
      {...timers}
    >
      {icon !== false && type !== 'plain' && (
        <span className="lg-alert__icon">{icon ?? <StatusIcon type={type} size={compact ? 18 : 22} />}</span>
      )}
      <div className="lg-alert__content">
        <div className={compact ? 'lg-toast__message' : 'lg-notification__title'}>{title}</div>
        {description != null && <div className="lg-alert__desc">{description}</div>}
        {action != null && <div className="lg-notification__action">{action}</div>}
      </div>
      {closable && (
        <button type="button" className="lg-icon-btn" aria-label={m.close} onClick={close}>
          <CloseIcon />
        </button>
      )}
    </GlassSurface>
  )
}

function NoticeRegion({
  placement,
  children,
}: {
  placement: GlassNotificationPlacement | 'top' | 'bottom'
  children: ReactNode
}) {
  const m = useGlassMessages()
  const compact = placement === 'top' || placement === 'bottom'
  return (
    <GlassPortal>
      <section
        aria-label={m.notifications}
        className={
          compact ? 'lg-toaster lg-toaster--' + placement : 'lg-notifications lg-notifications--' + placement
        }
      >
        {children}
      </section>
    </GlassPortal>
  )
}

export function GlassNotification({
  open,
  defaultOpen = true,
  onOpenChange,
  onClose,
  placement = 'topRight',
  duration = 4500,
  closable = true,
  type = 'info',
  ...options
}: GlassNotificationProps) {
  const [visible, setVisible] = useControllableState(open, defaultOpen, onOpenChange)
  const ready = usePortalReady()
  if (!visible || !ready) return null
  return (
    <NoticeRegion placement={placement}>
      <Notice
        {...options}
        duration={duration}
        closable={closable}
        type={type}
        close={() => {
          setVisible(false)
          onClose?.()
        }}
      />
    </NoticeRegion>
  )
}

interface ConfirmActions {
  /** 确认按钮文字 / Confirm button text. */
  okText?: ReactNode
  /** 取消按钮文字 / Cancel button text. */
  cancelText?: ReactNode
  danger?: boolean
  /** 返回 false 或拒绝 Promise 保持打开 / Return false or reject to keep the dialog open. */
  onConfirm?: () => void | boolean | Promise<void | boolean>
  /** 用户取消时触发 / Called on cancellation. */
  onCancel?: () => void
  /** 异步操作失败时触发 / Called when confirmation fails. */
  onError?: (reason: unknown) => void
}

// The attempt token also invalidates a promise if its dialog closes and reopens.
function useConfirmation(visible: boolean, actions: ConfirmActions, finish: (ok: boolean) => void) {
  const m = useGlassMessages()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const attempt = useRef<symbol | null>(null)
  useEffect(() => {
    setPending(false)
    setError(false)
    return () => {
      attempt.current = null
    }
  }, [visible])
  const cancel = () => {
    if (attempt.current) return
    finish(false)
    actions.onCancel?.()
  }
  const confirm = async () => {
    if (attempt.current) return
    const id = Symbol()
    attempt.current = id
    setPending(true)
    setError(false)
    try {
      const result = await actions.onConfirm?.()
      if (attempt.current === id && result !== false) finish(true)
    } catch (reason) {
      if (attempt.current === id) {
        setError(true)
        actions.onError?.(reason)
      }
      return
    } finally {
      if (attempt.current === id) {
        setPending(false)
        attempt.current = null
      }
    }
  }
  const buttons = (
    <>
      <GlassButton size="sm" disabled={pending} onClick={cancel}>
        {actions.cancelText ?? m.cancel}
      </GlassButton>
      <GlassButton
        size="sm"
        variant="tinted"
        danger={actions.danger}
        loading={pending}
        disabled={pending}
        onClick={confirm}
      >
        {actions.okText ?? m.confirm}
      </GlassButton>
    </>
  )
  return {
    pending,
    cancel,
    buttons,
    error: error && (
      <div role="alert" className="lg-error">
        {m.failed}
      </div>
    ),
  }
}

export interface GlassPopconfirmProps extends ConfirmActions {
  title: ReactNode
  description?: ReactNode
  icon?: ReactNode | false
  children: ReactElement
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
  placement?: Placement
  className?: string
}

export function GlassPopconfirm({
  title,
  description,
  children,
  icon,
  open,
  defaultOpen = false,
  onOpenChange,
  disabled,
  placement = 'top',
  className,
  ...actions
}: GlassPopconfirmProps) {
  const [shown, setShown] = useControllableState(open, defaultOpen, onOpenChange)
  const inactive = useDisabled(disabled) || !!(children.props as { disabled?: boolean }).disabled
  const ready = usePortalReady()
  const visible = ready && shown && !inactive
  const id = useId()
  const anchor = useRef<HTMLSpanElement>(null)
  const panel = useRef<HTMLElement>(null)
  const popup = useFloating(anchor, panel, { open: visible, placement, offset: 10 })
  const { cancel, pending, error, buttons } = useConfirmation(visible, actions, () => setShown(false))
  useDismiss([anchor, panel], visible, cancel)
  useEffect(() => {
    if (!visible || !popup.ready) return
    const trigger = anchor.current?.firstElementChild as HTMLElement | null
    const dialog = panel.current
    dialog?.querySelector<HTMLElement>('.lg-popconfirm__actions button')?.focus({ preventScroll: true })
    return () => {
      if (document.activeElement === document.body || dialog?.contains(document.activeElement)) {
        trigger?.focus({ preventScroll: true })
      }
    }
  }, [visible, popup.ready])
  useEffect(() => {
    if (visible && pending) panel.current?.focus({ preventScroll: true })
  }, [visible, pending])

  return (
    <>
      <span
        className="lg-tooltip-anchor"
        ref={anchor}
        onClick={(e) => {
          if (!inactive && !e.defaultPrevented) visible ? cancel() : setShown(true)
        }}
      >
        {cloneElement(children as ReactElement<Record<string, unknown>>, {
          'aria-haspopup': 'dialog',
          'aria-expanded': visible,
          'aria-controls': visible ? id : undefined,
          ...(inactive ? { disabled: true } : {}),
        })}
      </span>
      {visible && (
        <GlassPortal>
          <GlassSurface
            ref={panel}
            id={id}
            className={cx('lg-popup lg-popconfirm', className)}
            role="dialog"
            tabIndex={-1}
            aria-labelledby={id + '-title'}
            aria-describedby={description == null ? undefined : id + '-desc'}
            radius={20}
            blur={16}
            refraction={28}
            style={popup.style}
            data-side={popup.side}
            aria-busy={pending}
            onKeyDown={(e) => {
              if (e.key !== 'Tab') return
              const controls = e.currentTarget.querySelectorAll<HTMLElement>(
                'button:enabled, a[href], input:enabled, [tabindex="0"]',
              )
              const first = controls[0],
                last = controls[controls.length - 1]
              if (
                !first ||
                e.target === (e.shiftKey ? first : last) ||
                (e.shiftKey && e.target === panel.current)
              ) {
                e.preventDefault()
                ;(e.shiftKey ? last : first)?.focus()
              }
            }}
          >
            <div className="lg-flexrow">
              {icon !== false && (
                <span className="lg-popconfirm__icon">{icon ?? <StatusIcon type="warning" />}</span>
              )}
              <strong id={id + '-title'}>{title}</strong>
            </div>
            {description != null && (
              <div className="lg-muted" id={id + '-desc'}>
                {description}
              </div>
            )}
            {error}
            <div className="lg-popconfirm__actions">{buttons}</div>
          </GlassSurface>
        </GlassPortal>
      )}
    </>
  )
}

export interface GlassResultProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  status?: StatusType | '403' | '404' | '500'
  title: ReactNode
  /** 副标题 / Supporting text. */
  subTitle?: ReactNode
  icon?: ReactNode | false
  /** 后续操作 / Follow-up actions. */
  extra?: ReactNode
}

export function GlassResult({
  status = 'info',
  title,
  subTitle,
  icon,
  extra,
  children,
  className,
  ...rest
}: GlassResultProps) {
  const code = status === '403' || status === '404' || status === '500'
  const tone = code ? 'error' : status
  return (
    <GlassSurface {...rest} className={cx('lg-result', 'lg-tone--' + tone, className)}>
      <div role={tone === 'error' ? 'alert' : 'status'}>
        {icon !== false && (
          <div className="lg-result__icon">{icon ?? (code ? status : <StatusIcon type={tone} size={52} />)}</div>
        )}
        <h2 className="lg-result__title">{title}</h2>
        {subTitle != null && <div className="lg-muted">{subTitle}</div>}
      </div>
      {children != null && <div className="lg-result__details">{children}</div>}
      {extra != null && <div className="lg-result__extra">{extra}</div>}
    </GlassSurface>
  )
}

export interface GlassWatermarkProps extends Omit<HTMLAttributes<HTMLDivElement>, 'content'> {
  /** 水印文字，可分多行 / One or more lines of text. */
  content: string | string[]
  /** 旋转角度 / Rotation in degrees. */
  rotate?: number
  gap?: [number, number]
  /** 图案起点（像素） / Pattern origin in px. */
  offset?: [number, number]
  width?: number
  height?: number
  /** 文字大小（像素） / Text size in px. */
  fontSize?: number
  color?: string
  /** 水印不透明度 / Watermark opacity. */
  opacity?: number
  /** 水印层级 / Stacking order of the overlay. */
  zIndex?: number
}

export function GlassWatermark({
  content,
  rotate = -22,
  gap = [48, 36],
  offset = [0, 0],
  width = 140,
  height,
  fontSize = 14,
  color = 'var(--lg-fg)',
  opacity = 0.14,
  zIndex = 2,
  children,
  className,
  ...rest
}: GlassWatermarkProps) {
  const id = 'lg-mark-' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const lines = Array.isArray(content) ? content : [content]
  const lineHeight = fontSize * 1.4
  const w = Math.max(1, width + gap[0])
  const h = Math.max(1, (height ?? lines.length * lineHeight) + gap[1])
  return (
    <div {...rest} className={cx('lg-watermark', className)}>
      {children}
      <svg className="lg-watermark__overlay" aria-hidden="true" focusable="false" style={{ zIndex, opacity }}>
        <defs>
          <pattern
            id={id}
            patternUnits="userSpaceOnUse"
            x={offset[0]}
            y={offset[1]}
            width={w}
            height={h}
            patternTransform={`rotate(${rotate})`}
          >
            {lines.map((line, i) => (
              <text
                key={i}
                x={w / 2}
                y={h / 2 + (i - (lines.length - 1) / 2) * lineHeight}
                dominantBaseline="middle"
                textAnchor="middle"
                fill={color}
                fontSize={fontSize}
              >
                {line}
              </text>
            ))}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </div>
  )
}

export interface GlassTourStep {
  title: ReactNode
  description?: ReactNode
  /** 聚焦元素，省略时居中 / Highlighted element, omit for a centered dialog. */
  target?: HTMLElement | RefObject<HTMLElement | null> | (() => HTMLElement | null)
  placement?: Side
}

export interface GlassTourProps {
  /** 引导步骤 / Ordered stops in the tour. */
  steps: GlassTourStep[]
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  current?: number
  /** 初始步骤，从 0 开始 / Initial zero-based step. */
  defaultCurrent?: number
  onChange?: (current: number) => void
  onClose?: () => void
  /** 点击完成时触发 / Called on completion. */
  onFinish?: () => void
  gap?: number
  placement?: Side
  className?: string
}

export function GlassTour({
  steps,
  open,
  defaultOpen = false,
  onOpenChange,
  current,
  defaultCurrent = 0,
  onChange,
  onClose,
  onFinish,
  gap = 6,
  placement = 'bottom',
  className,
}: GlassTourProps) {
  const [shown, setShown] = useControllableState(open, defaultOpen, onOpenChange)
  const [inner, setInner] = useState(defaultCurrent)
  const index = Math.max(0, Math.min(steps.length - 1, current ?? inner))
  const step = steps[index]
  const ready = usePortalReady()
  const visible = ready && shown && !!step
  const id = useId()
  const panel = useRef<HTMLElement>(null)
  const spot = useRef<HTMLDivElement>(null)
  const m = useGlassMessages()
  const { direction } = useGlassConfig()
  const close = () => {
    setShown(false)
    onClose?.()
  }
  const next = (value: number) => {
    if (value < 0 || value >= steps.length) return
    if (current === undefined) setInner(value)
    onChange?.(value)
  }
  useEffect(() => {
    if (!shown) setInner(defaultCurrent)
  }, [shown, defaultCurrent])
  useTourLayout(panel, spot, visible, step?.target, index, step?.placement ?? placement, gap)
  useDialog(panel, visible, close)
  useEffect(() => {
    // The previous button disappears when the user returns to the first step.
    if (visible && document.activeElement === document.body) panel.current?.focus({ preventScroll: true })
  }, [index, visible])

  if (!visible) return null
  const last = index === steps.length - 1
  return (
    <GlassPortal>
      <div className="lg-tour">
        <div className="lg-tour__spot" aria-hidden="true" ref={spot} />
        <GlassSurface
          className={cx('lg-tour__panel', className)}
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-labelledby={id}
          tabIndex={-1}
          radius={22}
          aria-describedby={step.description == null ? undefined : id + '-desc'}
          blur={18}
          onKeyDown={(e) => {
            if (
              e.defaultPrevented ||
              e.nativeEvent.isComposing ||
              e.altKey ||
              e.metaKey ||
              e.ctrlKey ||
              (e.target as HTMLElement).closest('input,textarea,select,[contenteditable]')
            )
              return
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault()
              const delta = e.key === 'ArrowRight' ? 1 : -1
              next(index + (direction === 'rtl' ? -delta : delta))
            }
          }}
        >
          <div aria-live="polite" aria-atomic="true">
            <div className="lg-tour__count">
              {index + 1} / {steps.length}
            </div>
            <h2 id={id}>{step.title}</h2>
            {step.description != null && (
              <div id={id + '-desc'} className="lg-muted">
                {step.description}
              </div>
            )}
          </div>
          <div className="lg-tour__actions">
            <GlassButton variant="text" size="sm" disabled={false} onClick={close}>
              {m.skip}
            </GlassButton>
            {index > 0 && (
              <GlassButton size="sm" disabled={false} onClick={() => next(index - 1)}>
                {m.previous}
              </GlassButton>
            )}
            <GlassButton
              variant="tinted"
              size="sm"
              disabled={false}
              onClick={() => {
                if (!last) next(index + 1)
                else {
                  setShown(false)
                  onFinish?.()
                }
              }}
            >
              {last ? m.done : m.next}
            </GlassButton>
          </div>
        </GlassSurface>
      </div>
    </GlassPortal>
  )
}

export interface GlassAffixProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** 距最近滚动容器顶部的距离 / Distance from the nearest scrollport's top. */
  offsetTop?: number
  /** 改为固定在底部 / Pin to the bottom when offsetTop is omitted. */
  offsetBottom?: number
  onChange?: (affixed: boolean) => void
}

export function GlassAffix({ offsetTop, offsetBottom, onChange, className, style, ...rest }: GlassAffixProps) {
  const ref = useRef<HTMLDivElement>(null)
  const bottom = offsetTop == null && offsetBottom != null
  const offset = (bottom ? offsetBottom : offsetTop) ?? 0
  const change = useRef(onChange)
  change.current = onChange
  const notify = !!onChange
  useEffect(() => {
    const element = ref.current
    if (!notify || !element) return
    let container = element.parentElement
    while (
      container &&
      container !== document.body &&
      !/auto|scroll|hidden|overlay/.test(getComputedStyle(container).overflowY)
    ) {
      container = container.parentElement
    }
    if (container === document.body) container = null
    const scrollport = container ?? window
    let fixed = false
    const measure = () => {
      const top = container ? container.getBoundingClientRect().top + container.clientTop : 0
      const edge = bottom ? top + (container?.clientHeight ?? window.innerHeight) - offset : top + offset
      const rect = element.getBoundingClientRect()
      const pinned = Math.abs((bottom ? rect.bottom : rect.top) - edge) < 1
      if (pinned === fixed) return
      fixed = pinned
      change.current?.(fixed)
    }
    measure()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    ro?.observe(element)
    if (container) ro?.observe(container)
    scrollport.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      ro?.disconnect()
      scrollport.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [bottom, offset, notify])

  return (
    <div
      {...rest}
      ref={ref}
      className={cx('lg-affix', className)}
      style={{ [bottom ? 'bottom' : 'top']: offset, ...style }}
    />
  )
}

export interface GlassBorderBeamProps {
  /** 光带起始颜色 / Color at the tail. */
  colorFrom?: string
  /** 光带结束颜色 / Color at the tip. */
  colorTo?: string
  /** 边框宽度（像素） / Border width in px. */
  borderWidth?: number
  /** 光带长度（角度） / Angular span in degrees. */
  length?: number
  /** 单圈时间（秒） / Seconds per revolution. */
  duration?: number
  /** 动画延时（秒） / Animation delay in seconds. */
  delay?: number
  /** 反向移动 / Run in reverse. */
  reverse?: boolean
  /** 暂停动画 / Pause the animation. */
  paused?: boolean
  className?: string
  style?: CSSProperties
}

/** Add as a child of a positioned container. Its radius is inherited automatically. */
export function GlassBorderBeam({
  colorFrom = '#74f9ff',
  colorTo = '#9465ff',
  borderWidth = 2,
  length = 95,
  duration = 5,
  delay = 0,
  reverse = false,
  paused = false,
  className,
  style,
}: GlassBorderBeamProps) {
  return (
    <span
      aria-hidden="true"
      className={cx('lg-border-beam', className)}
      style={
        {
          '--lg-beam-from': colorFrom,
          '--lg-beam-to': colorTo,
          '--lg-beam-span': Math.min(360, Math.max(1, length)) + 'deg',
          padding: Math.max(0, borderWidth),
          animationDuration: Math.max(0, duration) + 's',
          animationDelay: delay + 's',
          animationDirection: reverse ? 'reverse' : 'normal',
          animationPlayState: paused ? 'paused' : 'running',
          ...style,
        } as CSSProperties
      }
    />
  )
}

export interface GlassConfirmOptions extends ConfirmActions {
  title: ReactNode
  /** 确认内容 / Body of the confirmation dialog. */
  content?: ReactNode
  /** 点击遮罩取消 / Allow cancellation via the backdrop. */
  closeOnBackdrop?: boolean
}

type MessageOptions = Omit<ToastOptions, 'type'>
type TypedNotice = Omit<GlassNotificationOptions, 'type'>
type MessageMethod = (message: ReactNode, options?: MessageOptions) => number
type NoticeMethod = (options: TypedNotice) => number

export interface GlassAppInstance {
  /** Show a scoped toast. The returned id can be passed to message.dismiss(). */
  message: ((message: ReactNode, options?: ToastOptions) => number) &
    Record<StatusType, MessageMethod> & { dismiss: (id?: number) => void }
  /** Show a scoped notification. Omit the id from dismiss() to close all. */
  notification: ((options: GlassNotificationOptions) => number) &
    Record<StatusType, NoticeMethod> & {
      open: (options: GlassNotificationOptions) => number
      dismiss: (id?: number) => void
    }
  /** Await a decision. Concurrent calls are shown in order, one dialog at a time. */
  modal: { confirm: (options: GlassConfirmOptions) => Promise<boolean> }
}

export interface GlassAppProps extends GlassConfigProviderProps {
  /** 消息出现位置 / Edge of the screen for short messages. */
  messagePlacement?: 'top' | 'bottom'
  /** 通知的默认位置 / Default notification corner. */
  notificationPlacement?: GlassNotificationPlacement
  /** 消息与通知各自的数量上限 / Maximum number of messages and of notifications. */
  maxCount?: number
}

const AppContext = createContext<GlassAppInstance | null>(null)

/** Access the nearest GlassApp. Each app owns its own queues and portal configuration. */
export function useGlassApp(): GlassAppInstance {
  const app = useContext(AppContext)
  if (!app) throw new Error('useGlassApp must be used inside <GlassApp>.')
  return app
}

interface PendingDecision {
  id: number
  options: GlassConfirmOptions
  resolve: (ok: boolean) => void
}

function AppConfirm({ options, finish }: { options: GlassConfirmOptions; finish: (ok: boolean) => void }) {
  const { buttons, pending, cancel, error } = useConfirmation(true, options, finish)
  return (
    <GlassModal
      open
      title={options.title}
      onClose={cancel}
      footer={buttons}
      closeOnBackdrop={!pending && options.closeOnBackdrop}
      className="lg-app-confirm"
    >
      {options.content}
      {error}
    </GlassModal>
  )
}

type AppNotice = Pick<GlassNotificationOptions, 'placement' | 'onClose'> &
  Omit<NoticeProps, 'close'> & { id: number }

function useAppQueue(maxCount: number) {
  const [notices, setNotices] = useState<AppNotice[]>([])
  const [current, setCurrent] = useState<PendingDecision>()
  const limit = useRef(maxCount)
  limit.current = Math.max(1, Math.floor(maxCount))

  // Keep the public API stable. Invocations in the same tick must see each other's
  // changes, and callbacks must never run inside replayable React state updaters.
  const queue = useMemo(() => {
    let list: AppNotice[] = []
    const decisions: PendingDecision[] = []
    let nextId = 0
    let disposed = false
    function dismiss(compact: boolean, id?: number) {
      const removed = list.filter((n) => n.compact === compact && (id === undefined || id === n.id))
      if (removed.length === 0) return
      list = list.filter((n) => !removed.includes(n))
      setNotices(list)
      removed.forEach((n) => n.onClose?.())
    }
    function add(notice: Omit<AppNotice, 'id'>) {
      if (disposed) return -1
      const id = ++nextId
      const sameKind = list.filter((n) => n.compact === notice.compact)
      const removed = sameKind.slice(0, Math.max(0, sameKind.length + 1 - limit.current))
      list = [...list.filter((n) => !removed.includes(n)), { ...notice, id }]
      setNotices(list)
      removed.forEach((n) => n.onClose?.())
      return id
    }
    const show = (title: ReactNode, { type = 'plain', duration = 3000, description }: ToastOptions = {}) =>
      add({ title, type, description, duration, compact: true })
    const notify = (options: GlassNotificationOptions) => add({ ...options, compact: false })
    const messageType =
      (type: StatusType): MessageMethod =>
      (title, options) =>
        show(title, { ...options, type })
    const noticeType =
      (type: StatusType): NoticeMethod =>
      (options) =>
        notify({ ...options, type })
    const instance: GlassAppInstance = {
      message: Object.assign(show, {
        info: messageType('info'),
        success: messageType('success'),
        warning: messageType('warning'),
        error: messageType('error'),
        dismiss: (id?: number) => dismiss(true, id),
      }),
      notification: Object.assign(notify, {
        open: notify,
        info: noticeType('info'),
        success: noticeType('success'),
        warning: noticeType('warning'),
        error: noticeType('error'),
        dismiss: (id?: number) => dismiss(false, id),
      }),
      modal: {
        confirm: (options) =>
          new Promise<boolean>((resolve) => {
            if (disposed) {
              resolve(false)
              return
            }
            decisions.push({ id: ++nextId, options, resolve })
            if (decisions.length === 1) setCurrent(decisions[0])
          }),
      },
    }
    return {
      instance,
      finish(id: number, ok: boolean) {
        if (decisions[0]?.id !== id) return
        decisions.shift()!.resolve(ok)
        setCurrent(decisions[0])
      },
      mount() {
        if (disposed) {
          // Strict Mode replays effects but preserves the old React state.
          disposed = false
          setNotices(list)
          setCurrent(decisions[0])
        }
        return () => {
          disposed = true
          list = []
          decisions.splice(0).forEach((item) => item.resolve(false))
        }
      },
    }
  }, [])
  return { ...queue, notices, current }
}

// A child's layout effect can call useGlassApp immediately. React runs a
// parent's effects after those of its children, so mount the queue first.
function QueueLifetime({ mount }: { mount: () => () => void }) {
  useBrowserLayoutEffect(mount, [mount])
  return null
}

export function GlassApp({
  messagePlacement = 'top',
  notificationPlacement = 'topRight',
  maxCount = 5,
  children,
  ...config
}: GlassAppProps) {
  const { instance, notices, current, finish, mount } = useAppQueue(maxCount)
  const groups = new Map<GlassNotificationPlacement | 'top' | 'bottom', AppNotice[]>()
  for (const item of notices) {
    const placement = item.compact ? messagePlacement : (item.placement ?? notificationPlacement)
    if (!groups.has(placement)) groups.set(placement, [])
    groups.get(placement)!.push(item)
  }
  return (
    <GlassConfigProvider {...config}>
      <AppContext.Provider value={instance}>
        <QueueLifetime mount={mount} />
        {children}
        {Array.from(groups, ([placement, group]) => (
          <NoticeRegion key={placement} placement={placement}>
            {group.map(({ id, ...options }) => (
              <Notice
                key={id}
                {...options}
                close={() => (options.compact ? instance.message : instance.notification).dismiss(id)}
              />
            ))}
          </NoticeRegion>
        ))}
        {current && (
          <AppConfirm key={current.id} options={current.options} finish={(ok) => finish(current.id, ok)} />
        )}
      </AppContext.Provider>
    </GlassConfigProvider>
  )
}
