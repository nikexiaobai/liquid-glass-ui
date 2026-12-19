import { useBrowserLayoutEffect, usePortalReady } from '../../hooks/environment'
import { useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { GlassSurface } from '../GlassSurface'
import { GlassPortal, useDisabled } from '../../config/GlassConfigProvider'
import { useDismiss } from '../../hooks/useDismiss'
import { useFloating } from '../../hooks/useFloating'
import { useGlassMessages } from '../../locale/LocaleProvider'
import { cx } from '../../lib/utils'

export interface PickerProps {
  id?: string
  placeholder?: string
  disabled?: boolean
  clearable?: boolean
  className?: string
  style?: CSSProperties
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  onBlur?: () => void
}

interface ShellProps extends PickerProps {
  open: boolean
  setOpen: (open: boolean) => void
  display?: ReactNode
  onClear?: () => void
  icon?: ReactNode
  children: ReactNode
  panelClass?: string
  matchWidth?: boolean
}
export function PickerShell({
  display,
  icon,
  placeholder,
  open,
  setOpen,
  onClear,
  clearable = true,
  children,
  panelClass,
  disabled: localDisabled,
  matchWidth = false,
  className,
  style,
  onBlur,
  ...aria
}: ShellProps) {
  const trigger = useRef<HTMLButtonElement>(null)
  const anchor = useRef<HTMLDivElement>(null)
  const popup = useRef<HTMLElement>(null)
  const id = useId()
  const m = useGlassMessages()
  const disabled = useDisabled(localDisabled)
  const shown = usePortalReady() && open && !disabled
  const position = useFloating(anchor, popup, { open: shown, placement: 'bottom-start', matchWidth })
  useDismiss([anchor, popup], shown, () => {
    setOpen(false)
    onBlur?.()
  })
  useBrowserLayoutEffect(() => {
    if (shown && position.ready)
      popup.current
        ?.querySelector<HTMLElement>('[data-lg-autofocus]:not(:disabled)')
        ?.focus({ preventScroll: true })
  }, [shown, position.ready])
  const label = aria['aria-label'] ?? placeholder ?? m.select
  return (
    <GlassSurface ref={anchor} className={cx('lg-picker lg-base', className)} style={style} radius={16}>
      <button
        {...aria}
        ref={trigger}
        type="button"
        className="lg-picker__trigger lg-bare"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-label={label}
        aria-controls={shown ? id : undefined}
        aria-expanded={shown}
        onClick={() => setOpen(!shown)}
        onBlur={() => {
          if (!shown) onBlur?.()
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || (e.key === 'Tab' && shown && !e.shiftKey)) {
            e.preventDefault()
            if (!shown) setOpen(true)
            requestAnimationFrame(() => {
              const panel = popup.current
              if (panel && !panel.contains(document.activeElement))
                panel
                  .querySelector<HTMLElement>(
                    '[data-lg-autofocus]:not(:disabled),input:enabled:not([tabindex="-1"]),[tabindex="0"],button:enabled:not([tabindex="-1"])',
                  )
                  ?.focus({ preventScroll: true })
            })
          }
        }}
      >
        {icon}
        <span className={cx('lg-grow', display == null && 'lg-muted')}>{display ?? placeholder ?? m.select}</span>
        <ChevronDown size={16} />
      </button>
      {!disabled && clearable && display != null && onClear && (
        <button
          type="button"
          aria-label={m.clear}
          className="lg-icon-btn"
          onClick={() => {
            onClear()
            trigger.current?.focus()
          }}
        >
          <X size={15} />
        </button>
      )}
      {shown && (
        <GlassPortal>
          <GlassSurface
            id={id}
            ref={popup}
            role="dialog"
            aria-label={label}
            radius={19}
            style={position.style}
            data-side={position.side}
            className={cx('lg-base lg-popup lg-float-panel', panelClass)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault()
                setOpen(false)
                trigger.current?.focus()
              }
              if (e.key === 'Tab') {
                const nodes = Array.from(
                  popup.current?.querySelectorAll<HTMLElement>(
                    'button:enabled,input:enabled,select:enabled,textarea:enabled,a[href],[tabindex]',
                  ) ?? [],
                ).filter((el) => el.tabIndex >= 0 && el.getClientRects().length > 0)
                if (e.target === (e.shiftKey ? nodes[0] : nodes[nodes.length - 1])) {
                  setOpen(false)
                  trigger.current?.focus()
                }
              }
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </GlassSurface>
        </GlassPortal>
      )}
    </GlassSurface>
  )
}
