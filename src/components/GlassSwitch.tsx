import { useDisabled } from '../config/GlassConfigProvider'
import { useControllableState } from '../hooks/useControllableState'
import { forwardRef, type ButtonHTMLAttributes, type CSSProperties } from 'react'
import { useLiquidGlass } from '../hooks/useLiquidGlass'
import { cx, useMergedRefs } from '../lib/utils'

export interface GlassSwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'role'> {
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (checked: boolean) => void
  /** Track color when on. */
  color?: string
}

/** On/off switch. While pressed, the knob turns into a clear glass lens. */
export const GlassSwitch = forwardRef<HTMLButtonElement, GlassSwitchProps>(function GlassSwitch(
  { checked: value, defaultChecked, onChange, color, className, style, disabled: ownDisabled, onClick, ...rest },
  forwardedRef,
) {
  const disabled = useDisabled(ownDisabled)
  const [checked, setChecked] = useControllableState(value, defaultChecked ?? false, onChange)
  const glass = useLiquidGlass<HTMLButtonElement>({ radius: 999, blur: 6, refraction: 0 })
  return (
    <button
      {...rest}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      ref={useMergedRefs(glass.ref, forwardedRef)}
      className={cx('lg-glass lg-switch', checked && 'lg-switch--on', className)}
      style={{ ...glass.style, ...(color ? ({ '--lg-switch-on': color } as CSSProperties) : null), ...style }}
      onClick={(e) => {
        onClick?.(e)
        if (!e.defaultPrevented) setChecked(!checked)
      }}
    >
      {glass.filter}
      <span className="lg-switch__knob" aria-hidden="true" />
    </button>
  )
})
