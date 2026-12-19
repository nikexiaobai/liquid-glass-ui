import type { CSSProperties, ReactNode } from 'react'
import { GlassSurface } from './GlassSurface'
import { useSlidingIndicator } from '../hooks/useSlidingIndicator'
import { cx } from '../lib/utils'
import { useGlassLocale } from '../locale/LocaleProvider'

export interface GlassNavItem {
  key: string
  label: ReactNode
  icon?: ReactNode
}

export interface GlassNavbarProps {
  items: GlassNavItem[]
  active: string
  onChange: (key: string) => void
  className?: string
  style?: CSSProperties
  'aria-label'?: string
}

/** Floating pill tab bar. The highlight slides between items like a drop of glass. */
export function GlassNavbar({ items, active, onChange, className, style, ...aria }: GlassNavbarProps) {
  const locale = useGlassLocale()
  const indicator = useSlidingIndicator(
    active,
    items.map((item) => item.key),
  )

  return (
    <GlassSurface
      as="nav"
      radius={999}
      blur={12}
      refraction={30}
      className={cx('lg-navbar', className)}
      style={style}
      aria-label={aria['aria-label'] ?? locale.navbar.label}
    >
      {indicator.style && <span className="lg-indicator" aria-hidden="true" style={indicator.style} />}
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          ref={indicator.itemRef(item.key)}
          className={cx('lg-navbar__item', item.key === active && 'lg-navbar__item--active')}
          aria-current={item.key === active ? 'page' : undefined}
          onClick={() => onChange(item.key)}
        >
          {item.icon != null && <span className="lg-navbar__icon">{item.icon}</span>}
          <span>{item.label}</span>
        </button>
      ))}
    </GlassSurface>
  )
}
