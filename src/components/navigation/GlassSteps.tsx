import type { CSSProperties, ReactNode } from 'react'
import { CheckIcon } from '../icons'
import { cx } from '../../lib/utils'

export interface GlassStepItem {
  title: ReactNode
  description?: ReactNode
}

export interface GlassStepsProps {
  items: GlassStepItem[]
  /** Index of the current step (0-based). */
  current: number
  direction?: 'horizontal' | 'vertical'
  className?: string
  style?: CSSProperties
}

export function GlassSteps({ items, current, direction = 'horizontal', className, style }: GlassStepsProps) {
  return (
    <ol className={cx('lg-steps', `lg-steps--${direction}`, className)} style={style}>
      {items.map((item, i) => {
        const status = i < current ? 'done' : i === current ? 'current' : 'todo'
        return (
          <li
            key={i}
            className={cx('lg-step', `lg-step--${status}`)}
            aria-current={status === 'current' ? 'step' : undefined}
          >
            <span className="lg-glass lg-glass-lite lg-step__dot" aria-hidden="true">
              {status === 'done' ? <CheckIcon size={12} /> : i + 1}
            </span>
            <span className="lg-step__text">
              <span className="lg-step__title">{item.title}</span>
              {item.description && <span className="lg-step__desc">{item.description}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
