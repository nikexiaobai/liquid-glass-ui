import { useDisabled } from '../../config/GlassConfigProvider'
import { forwardRef, useRef, type CSSProperties, type InputHTMLAttributes } from 'react'
import { useBrowserLayoutEffect } from '../../hooks/environment'
import { useControllableState } from '../../hooks/useControllableState'
import { cx, useMergedRefs } from '../../lib/utils'

export interface GlassSliderProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'defaultValue' | 'onChange'> {
  value?: number
  defaultValue?: number
  onChange?: (value: number) => void
  /** Native commit event. Use for expensive work such as reloading filtered data. */
  onChangeComplete?: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** Fill color. */
  color?: string
}

/** Range slider. While dragged, the knob swells into a clear lens. */
export const GlassSlider = forwardRef<HTMLInputElement, GlassSliderProps>(function GlassSlider(
  {
    value,
    defaultValue,
    onChange,
    onChangeComplete,
    min = 0,
    max = 100,
    step = 1,
    color,
    className,
    style,
    ...rest
  },
  ref,
) {
  const disabled = useDisabled(rest.disabled)
  const [current, setCurrent] = useControllableState(value, defaultValue ?? min, onChange)
  const pct = max <= min ? 0 : Math.max(0, Math.min(100, ((current - min) / (max - min)) * 100))
  const element = useRef<HTMLInputElement>(null)
  const commit = useRef(onChangeComplete)
  commit.current = onChangeComplete
  const listen = !!onChangeComplete
  useBrowserLayoutEffect(() => {
    const input = element.current
    if (!input || !listen) return
    // React's onChange follows each native input event. Native change also
    // covers keyboard and assistive input, and fires once at the end of a drag.
    const complete = () => {
      if (!input.disabled) commit.current?.(input.valueAsNumber)
    }
    input.addEventListener('change', complete)
    return () => input.removeEventListener('change', complete)
  }, [listen])
  return (
    <input
      {...rest}
      disabled={disabled}
      ref={useMergedRefs(element, ref)}
      type="range"
      min={min}
      max={max}
      step={step}
      value={current}
      onChange={(e) => setCurrent(Number(e.target.value))}
      className={cx('lg-slider', className)}
      style={{ '--lg-pct': `${pct}%`, ...(color ? { '--lg-accent': color } : null), ...style } as CSSProperties}
    />
  )
})
