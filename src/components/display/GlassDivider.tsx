import type { CSSProperties, ReactNode } from 'react'
import { cx } from '../../lib/utils'

export interface GlassDividerProps {
  /** Text in the middle of the line. */
  children?: ReactNode
  vertical?: boolean
  className?: string
  style?: CSSProperties
}

/** Hairline with a light glint, like an etched line in glass. */
export function GlassDivider({ children, vertical, className, style }: GlassDividerProps) {
  if (vertical) {
    return (
      <span
        role="separator"
        aria-orientation="vertical"
        className={cx('lg-divider lg-divider--vertical', className)}
        style={style}
      />
    )
  }
  return (
    <div
      role="separator"
      className={cx('lg-divider', children != null && 'lg-divider--text', className)}
      style={style}
    >
      {children != null && <span className="lg-divider__text">{children}</span>}
    </div>
  )
}
