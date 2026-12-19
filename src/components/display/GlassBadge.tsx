import type { CSSProperties, ReactNode } from 'react'
import { cx } from '../../lib/utils'

export interface GlassBadgeProps {
  /** Number to show. Hidden at 0 unless `showZero`. */
  count?: number
  /** Show a small dot instead of a number. */
  dot?: boolean
  /** Numbers above this show as `max+`. */
  max?: number
  showZero?: boolean
  color?: string
  /** Element the badge sits on. Without it, the badge renders inline. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
  /** Accessible text, e.g. "3 unread messages". */
  'aria-label'?: string
}

export function GlassBadge({
  count,
  dot,
  max = 99,
  showZero,
  color,
  children,
  className,
  style,
  ...aria
}: GlassBadgeProps) {
  const visible = dot || (count !== undefined && (count > 0 || showZero))
  const text = dot ? null : count !== undefined && count > max ? `${max}+` : count
  const badge = visible ? (
    <sup
      className={cx('lg-badge', dot && 'lg-badge--dot', !children && 'lg-badge--inline')}
      style={color ? ({ '--lg-badge': color } as CSSProperties) : undefined}
      aria-label={aria['aria-label']}
      aria-hidden={aria['aria-label'] ? undefined : true}
    >
      {text}
    </sup>
  ) : null

  if (!children) return badge
  return (
    <span className={cx('lg-badge-wrap', className)} style={style}>
      {children}
      {badge}
    </span>
  )
}
