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
import { useBrowserLayoutEffect } from '../../hooks/environment'
import { useDismiss } from '../../hooks/useDismiss'
import { useFloating, type Placement } from '../../hooks/useFloating'
import { cx } from '../../lib/utils'

export type GlassMenuItem =
  | {
      key: string
      label: ReactNode
      icon?: ReactNode
      /** Keyboard hint shown on the right, e.g. "⌘C". */
      shortcut?: ReactNode
      danger?: boolean
      disabled?: boolean
    }
  | { type: 'divider'; key?: string }

export interface GlassDropdownMenuProps {
  items: GlassMenuItem[]
  onSelect?: (key: string) => void
  placement?: Placement
  /** The element that opens the menu. */
  children: ReactElement
  className?: string
}

const isAction = (i: GlassMenuItem): i is Exclude<GlassMenuItem, { type: 'divider' }> => !('type' in i)

/** Context-style menu of actions. Arrow keys, Enter, Escape and type-ahead work. */
export function GlassDropdownMenu({
  items,
  onSelect,
  placement = 'bottom-start',
  children,
  className,
}: GlassDropdownMenuProps) {
  const id = useId()
  const anchorRef = useRef<HTMLSpanElement>(null)
  const menuRef = useRef<HTMLElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const pointerHighlight = useRef(false)
  const floating = useFloating(anchorRef, menuRef, { open, placement, offset: 8 })

  const close = (refocus = true) => {
    setOpen(false)
    if (refocus) (anchorRef.current?.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true })
  }
  useDismiss([anchorRef, menuRef], open, () => close(false))

  const enabled = items.flatMap((it, i) => (isAction(it) && !it.disabled ? [i] : []))

  // Focus once positioned: the menu is `visibility: hidden` until measured.
  useEffect(() => {
    if (open && floating.ready) menuRef.current?.focus({ preventScroll: true })
  }, [open, floating.ready])

  // aria-activedescendant leaves DOM focus on the menu. Reveal a keyboard
  // selection by scrolling only that menu, without moving the page beneath it.
  useBrowserLayoutEffect(() => {
    const menu = menuRef.current
    if (!open || !floating.ready || !menu || active < 0) return
    if (pointerHighlight.current) {
      pointerHighlight.current = false
      return
    }
    const item = document.getElementById(`${id}-${active}`)
    if (!item) return
    const bottom = item.offsetTop + item.offsetHeight
    if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop
    else if (bottom > menu.scrollTop + menu.clientHeight) menu.scrollTop = bottom - menu.clientHeight
  }, [id, active, open, floating.ready])

  const openMenu = (first: 'first' | 'last' = 'first') => {
    pointerHighlight.current = false
    setActive(first === 'first' ? (enabled[0] ?? -1) : (enabled[enabled.length - 1] ?? -1))
    setOpen(true)
  }

  const select = (i: number) => {
    const it = items[i]
    if (!it || !isAction(it) || it.disabled) return
    close()
    onSelect?.(it.key)
  }

  const child = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'aria-controls': open ? id : undefined,
      })
    : children

  return (
    <>
      <span
        ref={anchorRef}
        className="lg-tooltip-anchor"
        onClick={(e) => {
          if (e.defaultPrevented || anchorRef.current?.firstElementChild?.matches(':disabled')) return
          if (open) close(false)
          else openMenu()
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            openMenu(e.key === 'ArrowDown' ? 'first' : 'last')
          }
        }}
      >
        {child}
      </span>
      {open && (
        <GlassPortal>
          <GlassSurface
            ref={menuRef}
            id={id}
            role="menu"
            tabIndex={-1}
            aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
            radius={18}
            blur={16}
            refraction={24}
            className={cx('lg-popup lg-menu', className)}
            style={floating.style}
            data-side={floating.side}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.defaultPrevented) return
              const pos = enabled.indexOf(active)
              if (e.key === 'ArrowDown') setActive(enabled[(pos + 1) % enabled.length])
              else if (e.key === 'ArrowUp') setActive(enabled[(pos - 1 + enabled.length) % enabled.length])
              else if (e.key === 'Home') setActive(enabled[0])
              else if (e.key === 'End') setActive(enabled[enabled.length - 1])
              else if (e.key === 'Enter' || e.key === ' ') select(active)
              else if (e.key === 'Escape' || e.key === 'Tab') close()
              else if (e.key.length === 1 && !e.altKey && !e.metaKey && !e.ctrlKey) {
                const ch = e.key.toLowerCase()
                const hit = enabled.find((i) => {
                  const it = items[i]
                  return isAction(it) && typeof it.label === 'string' && it.label.toLowerCase().startsWith(ch)
                })
                if (hit !== undefined) setActive(hit)
                return
              } else return
              if (e.key !== 'Tab') e.preventDefault()
            }}
          >
            {items.map((it, i) =>
              isAction(it) ? (
                <div
                  key={it.key}
                  id={`${id}-${i}`}
                  role="menuitem"
                  aria-disabled={it.disabled || undefined}
                  className={cx(
                    'lg-option lg-menu__item',
                    i === active && 'lg-option--active',
                    it.danger && 'lg-menu__item--danger',
                    it.disabled && 'lg-option--disabled',
                  )}
                  onMouseMove={(e) => {
                    if (!it.disabled && active !== i && (e.movementX || e.movementY)) {
                      pointerHighlight.current = true
                      setActive(i)
                    }
                  }}
                  onClick={() => select(i)}
                >
                  {it.icon != null && <span className="lg-menu__icon">{it.icon}</span>}
                  <span className="lg-menu__label">{it.label}</span>
                  {it.shortcut != null && <span className="lg-menu__shortcut">{it.shortcut}</span>}
                </div>
              ) : (
                <div key={it.key ?? `d${i}`} role="separator" className="lg-menu__divider" />
              ),
            )}
          </GlassSurface>
        </GlassPortal>
      )}
    </>
  )
}
