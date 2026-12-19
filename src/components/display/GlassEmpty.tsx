import type { CSSProperties, ReactNode } from 'react'
import { cx } from '../../lib/utils'
import { useGlassLocale } from '../../locale/LocaleProvider'

export interface GlassEmptyProps {
  description?: ReactNode
  /** Replace the default illustration. */
  image?: ReactNode
  /** Buttons under the text. */
  children?: ReactNode
  /** Smaller version for tables and selects. */
  compact?: boolean
  className?: string
  style?: CSSProperties
}

const Illustration = () => (
  <svg width="64" height="52" viewBox="0 0 64 52" fill="none" aria-hidden="true">
    <path d="M8 20 L32 8 L56 20 L32 32 Z" fill="currentColor" opacity="0.12" />
    <path d="M8 20 V38 L32 50 V32 Z" fill="currentColor" opacity="0.22" />
    <path d="M56 20 V38 L32 50 V32 Z" fill="currentColor" opacity="0.16" />
    <path
      d="M8 20 L32 32 L56 20"
      stroke="currentColor"
      strokeOpacity="0.35"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
)

export function GlassEmpty({ description, image, children, compact, className, style }: GlassEmptyProps) {
  const locale = useGlassLocale()
  return (
    <div className={cx('lg-empty', compact && 'lg-empty--compact', className)} style={style}>
      <div className="lg-empty__image">{image ?? <Illustration />}</div>
      <div className="lg-empty__desc">{description ?? locale.common.noData}</div>
      {children && <div className="lg-empty__actions">{children}</div>}
    </div>
  )
}
