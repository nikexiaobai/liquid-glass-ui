import type { CSSProperties } from 'react'
import { cx } from '../../lib/utils'
import { useGlassLocale } from '../../locale/LocaleProvider'

export interface GlassSkeletonProps {
  /** `text` draws several lines; `circle` an avatar; `rect` a block. */
  variant?: 'text' | 'circle' | 'rect'
  /** Number of lines for `text`. */
  lines?: number
  width?: number | string
  height?: number | string
  className?: string
  style?: CSSProperties
}

/** Shimmering placeholder while content loads. */
export function GlassSkeleton({
  variant = 'text',
  lines = 3,
  width,
  height,
  className,
  style,
}: GlassSkeletonProps) {
  const locale = useGlassLocale()
  const common = { role: 'status' as const, 'aria-label': locale.common.loading, 'aria-busy': true }

  if (variant === 'text') {
    return (
      <div {...common} className={cx('lg-skeleton-lines', className)} style={{ width, ...style }}>
        {Array.from({ length: lines }, (_, i) => (
          <span
            key={i}
            className="lg-skeleton"
            style={{ width: i === lines - 1 && lines > 1 ? '60%' : '100%', height: height ?? 12 }}
          />
        ))}
      </div>
    )
  }

  const size = variant === 'circle' ? (width ?? 40) : undefined
  return (
    <span
      {...common}
      className={cx('lg-skeleton', variant === 'circle' && 'lg-skeleton--circle', className)}
      style={{ display: 'block', width: size ?? width ?? '100%', height: size ?? height ?? 80, ...style }}
    />
  )
}
