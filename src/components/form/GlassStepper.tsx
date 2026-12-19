import { useDisabled } from '../../config/GlassConfigProvider'
import type { CSSProperties } from 'react'
import { MinusIcon, PlusIcon } from '../icons'
import { useControllableState } from '../../hooks/useControllableState'
import { useLiquidGlass } from '../../hooks/useLiquidGlass'
import { cx } from '../../lib/utils'
import { useGlassLocale } from '../../locale/LocaleProvider'

export interface GlassStepperProps {
  value?: number
  defaultValue?: number
  onChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  /** Format the shown number, e.g. `(v) => v + '%'`. */
  format?: (value: number) => string
  className?: string
  style?: CSSProperties
  'aria-label'?: string
}

/** Number input with − and + buttons. Arrow keys work too. */
export function GlassStepper({
  value,
  defaultValue,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  disabled: ownDisabled,
  format,
  className,
  style,
  ...aria
}: GlassStepperProps) {
  const disabled = useDisabled(ownDisabled)
  const locale = useGlassLocale()
  const glass = useLiquidGlass<HTMLDivElement>({ radius: 999, blur: 10, refraction: 16 })
  const start = defaultValue ?? (Number.isFinite(min) ? min : 0)
  const [current, setCurrent] = useControllableState(value, start, onChange)

  const clamp = (v: number) => Math.min(max, Math.max(min, Number(v.toFixed(10))))
  const change = (delta: number) => {
    const next = clamp(current + delta)
    if (next !== current) setCurrent(next)
  }

  return (
    <div
      ref={glass.ref}
      className={cx('lg-glass lg-stepper', disabled && 'lg-stepper--disabled', className)}
      style={{ ...glass.style, ...style }}
    >
      {glass.filter}
      <button
        type="button"
        className="lg-stepper__btn"
        aria-label={locale.stepper.decrease}
        disabled={disabled || current <= min}
        onClick={() => change(-step)}
      >
        <MinusIcon />
      </button>
      <span
        role="spinbutton"
        tabIndex={disabled ? -1 : 0}
        aria-label={aria['aria-label']}
        aria-valuenow={current}
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        aria-disabled={disabled || undefined}
        className="lg-stepper__value"
        onKeyDown={(e) => {
          if (disabled) return
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') change(step)
          else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') change(-step)
          else if (e.key === 'Home' && Number.isFinite(min)) setCurrent(min)
          else if (e.key === 'End' && Number.isFinite(max)) setCurrent(max)
          else return
          e.preventDefault()
        }}
      >
        {format ? format(current) : current}
      </span>
      <button
        type="button"
        className="lg-stepper__btn"
        aria-label={locale.stepper.increase}
        disabled={disabled || current >= max}
        onClick={() => change(step)}
      >
        <PlusIcon />
      </button>
    </div>
  )
}
