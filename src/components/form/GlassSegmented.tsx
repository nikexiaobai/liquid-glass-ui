import { useDisabled } from '../../config/GlassConfigProvider'
import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { GlassSurface } from '../GlassSurface'
import { useControllableState } from '../../hooks/useControllableState'
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator'
import { cx } from '../../lib/utils'

export interface GlassSegmentedOption {
  value: string
  label: ReactNode
  disabled?: boolean
}

export interface GlassSegmentedProps {
  options: GlassSegmentedOption[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  /** Stretch to the container width. */
  block?: boolean
  disabled?: boolean
  size?: 'sm' | 'md'
  className?: string
  style?: CSSProperties
  'aria-label'?: string
}

/** iOS-style segmented control. */
export function GlassSegmented({
  options,
  value,
  defaultValue,
  onChange,
  block,
  size = 'md',
  disabled: localDisabled,
  className,
  style,
  ...aria
}: GlassSegmentedProps) {
  const disabled = useDisabled(localDisabled)
  const firstEnabled = options.findIndex((item) => !item.disabled)
  const [current, setCurrent] = useControllableState<string | undefined>(
    value,
    defaultValue ?? options[firstEnabled]?.value,
    (v) => v !== undefined && onChange?.(v),
  )
  const indicator = useSlidingIndicator(
    current,
    options.map((option) => option.value),
  )
  const buttons = useRef<Array<HTMLButtonElement | null>>([])

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const dir =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    for (let step = 1; step <= options.length; step++) {
      const i = (index + dir * step + options.length) % options.length
      if (!options[i].disabled) {
        setCurrent(options[i].value)
        buttons.current[i]?.focus()
        break
      }
    }
  }

  return (
    <GlassSurface
      role="radiogroup"
      aria-label={aria['aria-label']}
      radius={999}
      blur={10}
      refraction={20}
      className={cx('lg-segmented', `lg-segmented--${size}`, block && 'lg-segmented--block', className)}
      style={style}
    >
      {indicator.style && <span className="lg-indicator" aria-hidden="true" style={indicator.style} />}
      {options.map((opt, i) => {
        const checked = opt.value === current
        return (
          <button
            key={opt.value}
            ref={(el) => {
              buttons.current[i] = el
              indicator.itemRef(opt.value)(el)
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={
              checked || (!options.some((o) => o.value === current && !o.disabled) && i === firstEnabled) ? 0 : -1
            }
            disabled={disabled || opt.disabled}
            className={cx('lg-segmented__item', checked && 'lg-segmented__item--active')}
            onClick={() => setCurrent(opt.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {opt.label}
          </button>
        )
      })}
    </GlassSurface>
  )
}
