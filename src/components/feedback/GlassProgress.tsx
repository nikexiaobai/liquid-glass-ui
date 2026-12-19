import type { CSSProperties, ReactNode } from 'react'
import { useLiquidGlass } from '../../hooks/useLiquidGlass'
import { cx } from '../../lib/utils'
import { useGlassLocale } from '../../locale/LocaleProvider'

export interface GlassProgressProps {
  /** 0–100. Leave undefined for an indeterminate bar. */
  value?: number
  type?: 'line' | 'circle'
  /** Show the percentage (line: on the right, circle: in the middle). */
  showValue?: boolean
  /** Custom text instead of the percentage. */
  label?: ReactNode
  /** Circle diameter in px. */
  size?: number
  color?: string
  className?: string
  style?: CSSProperties
  'aria-label'?: string
}

export function GlassProgress({
  value,
  type = 'line',
  showValue,
  label,
  size = 72,
  color,
  className,
  style,
  ...aria
}: GlassProgressProps) {
  const locale = useGlassLocale()
  const glass = useLiquidGlass<HTMLDivElement>({ radius: 999, blur: 8, refraction: 0 })
  const indeterminate = value === undefined
  const pct = indeterminate ? 0 : Math.min(100, Math.max(0, value))
  const text = label ?? `${Math.round(pct)}%`
  const vars = { '--lg-pct': `${pct}%`, ...(color ? { '--lg-accent': color } : null) } as CSSProperties

  const a11y = {
    role: 'progressbar' as const,
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': indeterminate ? undefined : Math.round(pct),
    'aria-label': aria['aria-label'] ?? (indeterminate ? locale.common.loading : undefined),
  }

  if (type === 'circle') {
    const stroke = Math.max(4, size / 12)
    const r = (size - stroke) / 2
    const c = 2 * Math.PI * r
    return (
      <div
        {...a11y}
        className={cx('lg-progress-circle', indeterminate && 'lg-progress--indeterminate', className)}
        style={{ width: size, height: size, ...vars, ...style }}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          <circle className="lg-progress-circle__track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
          <circle
            className="lg-progress-circle__bar"
            cx={size / 2}
            cy={size / 2}
            r={r}
            strokeWidth={stroke}
            strokeDasharray={c}
            strokeDashoffset={indeterminate ? c * 0.7 : c * (1 - pct / 100)}
          />
        </svg>
        {showValue && !indeterminate && <span className="lg-progress-circle__text">{text}</span>}
      </div>
    )
  }

  return (
    <div className={cx('lg-progress', className)} style={{ ...vars, ...style }}>
      <div
        {...a11y}
        ref={glass.ref}
        className={cx('lg-glass lg-progress__track', indeterminate && 'lg-progress--indeterminate')}
        style={glass.style}
      >
        <span className="lg-progress__bar" />
      </div>
      {showValue && !indeterminate && <span className="lg-progress__text">{text}</span>}
    </div>
  )
}
