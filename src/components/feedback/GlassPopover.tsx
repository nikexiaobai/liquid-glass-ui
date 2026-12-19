import { usePortalReady } from '../../hooks/environment'
import { cloneElement, isValidElement, useEffect, useId, useRef, type ReactElement, type ReactNode } from 'react'
import { GlassPortal } from '../../config/GlassConfigProvider'
import { GlassSurface } from '../GlassSurface'
import { useControllableState } from '../../hooks/useControllableState'
import { useDismiss } from '../../hooks/useDismiss'
import { useFloating, type Placement } from '../../hooks/useFloating'
import { cx } from '../../lib/utils'

export interface GlassPopoverProps {
  content: ReactNode
  title?: ReactNode
  placement?: Placement
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** The element that toggles the popover on click. */
  children: ReactElement
  className?: string
}

/** Click-triggered glass card anchored to an element. */
export function GlassPopover({
  content,
  title,
  placement = 'bottom',
  open,
  defaultOpen = false,
  onOpenChange,
  children,
  className,
}: GlassPopoverProps) {
  const id = useId()
  const anchorRef = useRef<HTMLSpanElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const [requested, setOpen] = useControllableState(open, defaultOpen, onOpenChange)
  const isOpen = usePortalReady() && requested
  const floating = useFloating(anchorRef, panelRef, { open: isOpen, placement, offset: 10 })
  useDismiss([anchorRef, panelRef], isOpen, () => setOpen(false))
  useEffect(() => {
    if (!isOpen || !floating.ready) return
    const dialog = panelRef.current
    const trigger = anchorRef.current?.firstElementChild as HTMLElement | null
    dialog?.focus({ preventScroll: true })
    return () => {
      if (document.activeElement === document.body || dialog?.contains(document.activeElement)) {
        trigger?.focus({ preventScroll: true })
      }
    }
  }, [isOpen, floating.ready])

  const child = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        'aria-expanded': isOpen,
        'aria-controls': isOpen ? id : undefined,
        'aria-haspopup': 'dialog',
      })
    : children

  return (
    <>
      <span
        ref={anchorRef}
        className="lg-tooltip-anchor"
        onClick={(e) => {
          if (!e.defaultPrevented && !anchorRef.current?.firstElementChild?.matches(':disabled')) setOpen(!isOpen)
        }}
      >
        {child}
      </span>
      {isOpen && (
        <GlassPortal>
          <GlassSurface
            ref={panelRef}
            id={id}
            role="dialog"
            tabIndex={-1}
            aria-labelledby={title ? id + '-title' : undefined}
            aria-label={
              title
                ? undefined
                : (anchorRef.current?.firstElementChild?.getAttribute('aria-label') ??
                  anchorRef.current?.textContent ??
                  undefined)
            }
            radius={20}
            blur={16}
            refraction={28}
            className={cx('lg-popup lg-popover', className)}
            style={floating.style}
            data-side={floating.side}
            onKeyDown={(e) => {
              if (e.key !== 'Tab' || e.defaultPrevented) return
              const nodes = Array.from(
                e.currentTarget.querySelectorAll<HTMLElement>(
                  'button:enabled,a[href],input:enabled,select:enabled,textarea:enabled,[tabindex]',
                ),
              ).filter((el) => el.tabIndex >= 0 && el.getClientRects().length && !el.closest('[inert]'))
              if (
                nodes.length &&
                e.target !== (e.shiftKey ? nodes[0] : nodes[nodes.length - 1]) &&
                !(e.shiftKey && e.target === panelRef.current)
              )
                return
              if (e.shiftKey) e.preventDefault()
              setOpen(false)
              ;(anchorRef.current?.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true })
            }}
          >
            {title && (
              <div id={id + '-title'} className="lg-popover__title">
                {title}
              </div>
            )}
            <div className="lg-popover__body">{content}</div>
          </GlassSurface>
        </GlassPortal>
      )}
    </>
  )
}
