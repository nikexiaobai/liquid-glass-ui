import { useEffect, useState, type ReactNode, type CSSProperties } from 'react'
import { cx } from '../../lib/utils'
import { useGlassMessages } from '../../locale/LocaleProvider'

export interface GlassAnchorItem {
  id: string
  title: ReactNode
}
export interface GlassAnchorProps {
  items: GlassAnchorItem[]
  offset?: number
  getContainer?: () => HTMLElement | null
  onChange?: (id: string) => void
  direction?: 'horizontal' | 'vertical'
  className?: string
  style?: CSSProperties
}

export function GlassAnchor({
  items,
  offset = 0,
  getContainer,
  onChange,
  direction = 'vertical',
  className,
  style,
}: GlassAnchorProps) {
  const [active, setActive] = useState(items[0]?.id)
  const m = useGlassMessages()
  useEffect(() => {
    const container = getContainer?.()
    const target = container ?? window
    let frame = 0
    const measure = () => {
      frame = 0
      const top = (container?.getBoundingClientRect().top ?? 0) + offset + 2
      let id = items[0]?.id
      for (const item of items) {
        const el = document.getElementById(item.id)
        if (el && el.getBoundingClientRect().top <= top) id = item.id
      }
      if (
        container &&
        container.scrollHeight > container.clientHeight &&
        container.scrollTop + container.clientHeight >= container.scrollHeight - 2
      )
        id = items[items.length - 1]?.id
      setActive(id)
    }
    const update = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    target.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      target.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      cancelAnimationFrame(frame)
    }
  }, [items, offset, getContainer])
  useEffect(() => {
    if (active) onChange?.(active)
  }, [active, onChange])
  return (
    <nav
      className={cx('lg-anchor lg-base', direction === 'horizontal' && 'lg-anchor--row', className)}
      style={style}
      aria-label={m.navigation}
    >
      {items.map(({ id, title }) => (
        <a
          key={id}
          href={'#' + id}
          aria-current={active === id ? 'location' : undefined}
          onClick={(e) => {
            const el = document.getElementById(id)
            if (!el) return
            e.preventDefault()
            const parent = getContainer?.()
            const top =
              el.getBoundingClientRect().top -
              (parent?.getBoundingClientRect().top ?? 0) +
              (parent?.scrollTop ?? window.scrollY) -
              offset
            ;(parent ?? window).scrollTo({
              top,
              behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            })
          }}
        >
          {title}
        </a>
      ))}
    </nav>
  )
}
