import type { CSSProperties } from 'react'
import { cx } from '../../lib/utils'
import { useGlassLocale } from '../../locale/LocaleProvider'

export interface GlassSpinnerProps {
  size?: number
  className?: string
  style?: CSSProperties
  'aria-label'?: string
}

/** Apple-style activity indicator: 8 fading spokes. */
export function GlassSpinner({ size = 24, className, style, ...aria }: GlassSpinnerProps) {
  const locale = useGlassLocale()
  return (
    <span
      role="status"
      aria-label={aria['aria-label'] ?? locale.common.loading}
      className={cx('lg-spinner', className)}
      style={{ width: size, height: size, ...style }}
    >
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} className="lg-spinner__spoke" style={{ '--i': i } as CSSProperties} />
      ))}
    </span>
  )
}
