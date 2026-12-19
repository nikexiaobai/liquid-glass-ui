import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import { GlassPortal } from '../../config/GlassConfigProvider'
import { GlassSurface } from '../GlassSurface'
import { useDismiss } from '../../hooks/useDismiss'
import { useFloating, type Placement } from '../../hooks/useFloating'
import { cx } from '../../lib/utils'

export interface GlassTooltipProps {
  content: ReactNode
  placement?: Placement
  /** Delay before showing, ms. */
  delay?: number
  /** The element that triggers the tooltip. */
  children: ReactElement
  className?: string
}

/** Small glass label shown on hover and keyboard focus. */
export function GlassTooltip({ content, placement = 'top', delay = 300, children, className }: GlassTooltipProps) {
  const id = useId()
  const anchorRef = useRef<HTMLSpanElement>(null)
  const tipRef = useRef<HTMLElement>(null)
  const [open, setOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const floating = useFloating(anchorRef, tipRef, { open, placement, offset: 8 })

  const show = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(true), delay)
  }
  const hide = () => {
    clearTimeout(timer.current)
    setOpen(false)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  useDismiss([anchorRef, tipRef], open, hide)

  const description = (children?.props as { 'aria-describedby'?: string } | undefined)?.['aria-describedby']
  const child = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        'aria-describedby': open ? [description, id].filter(Boolean).join(' ') : description,
      })
    : children

  return (
    <>
      <span
        ref={anchorRef}
        className="lg-tooltip-anchor"
        onPointerEnter={show}
        onPointerLeave={hide}
        onFocus={show}
        onBlur={hide}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && open && !e.nativeEvent.isComposing) {
            e.preventDefault()
            hide()
          }
        }}
      >
        {child}
      </span>
      {open && (
        <GlassPortal>
          <GlassSurface
            ref={tipRef}
            id={id}
            role="tooltip"
            radius={12}
            blur={14}
            refraction={0}
            className={cx('lg-popup lg-tooltip', className)}
            style={floating.style}
            data-side={floating.side}
          >
            {content}
          </GlassSurface>
        </GlassPortal>
      )}
    </>
  )
}
