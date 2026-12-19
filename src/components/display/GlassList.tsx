import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import { GlassSurface } from '../GlassSurface'
import { ChevronIcon } from '../icons'
import { cx } from '../../lib/utils'

export interface GlassListProps {
  /** Small caption above the group, like iOS Settings. */
  header?: ReactNode
  /** Small note below the group. */
  footer?: ReactNode
  children: ReactNode
  className?: string
  style?: CSSProperties
}

/** iOS-style grouped list. Fill it with `GlassListItem`s. */
export function GlassList({ header, footer, children, className, style }: GlassListProps) {
  return (
    <div className={cx('lg-list', className)} style={style}>
      {header && <div className="lg-list__header">{header}</div>}
      <GlassSurface as="ul" radius={22} blur={14} refraction={28} className="lg-list__group">
        {children}
      </GlassSurface>
      {footer && <div className="lg-list__footer">{footer}</div>}
    </div>
  )
}

export interface GlassListItemProps {
  title: ReactNode
  description?: ReactNode
  /** Icon or avatar on the left. */
  leading?: ReactNode
  /** Value, switch or badge on the right. */
  trailing?: ReactNode
  /** Show a › chevron. Defaults to true when `onClick` or `href` is set. */
  chevron?: boolean
  onClick?: (e: MouseEvent) => void
  href?: string
  disabled?: boolean
}

export function GlassListItem({
  title,
  description,
  leading,
  trailing,
  chevron,
  onClick,
  href,
  disabled,
}: GlassListItemProps) {
  const interactive = !!(onClick || href)
  const showChevron = chevron ?? interactive
  const inner = (
    <>
      {leading != null && <span className="lg-list__leading">{leading}</span>}
      <span className="lg-list__text">
        <span className="lg-list__title">{title}</span>
        {description && <span className="lg-list__desc">{description}</span>}
      </span>
      {trailing != null && <span className="lg-list__trailing">{trailing}</span>}
      {showChevron && <ChevronIcon direction="right" className="lg-list__chevron" />}
    </>
  )
  return (
    <li className="lg-list__item">
      {href ? (
        <a
          className="lg-list__row lg-list__row--action"
          href={disabled ? undefined : href}
          onClick={disabled ? undefined : onClick}
          aria-disabled={disabled || undefined}
        >
          {inner}
        </a>
      ) : onClick ? (
        <button type="button" className="lg-list__row lg-list__row--action" onClick={onClick} disabled={disabled}>
          {inner}
        </button>
      ) : (
        <div className="lg-list__row">{inner}</div>
      )}
    </li>
  )
}
