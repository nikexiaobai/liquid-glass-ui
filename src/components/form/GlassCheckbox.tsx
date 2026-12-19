import { useDisabled } from '../../config/GlassConfigProvider'
import { forwardRef, useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { CheckIcon, MinusIcon } from '../icons'
import { useControllableState } from '../../hooks/useControllableState'
import { cx, useMergedRefs } from '../../lib/utils'

export interface GlassCheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'checked' | 'defaultChecked'> {
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (checked: boolean) => void
  /** Shows a dash; for "some selected" parents. */
  indeterminate?: boolean
  children?: ReactNode
}

export const GlassCheckbox = forwardRef<HTMLInputElement, GlassCheckboxProps>(function GlassCheckbox(
  {
    checked,
    defaultChecked = false,
    onChange,
    indeterminate = false,
    children,
    className,
    style,
    disabled: ownDisabled,
    ...rest
  },
  ref,
) {
  const disabled = useDisabled(ownDisabled)
  const [isChecked, setChecked] = useControllableState(checked, defaultChecked, onChange)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate
  }, [indeterminate])

  const on = isChecked || indeterminate
  return (
    <label
      className={cx('lg-check', on && 'lg-check--on', disabled && 'lg-check--disabled', className)}
      style={style}
    >
      <input
        {...rest}
        ref={useMergedRefs(inputRef, ref)}
        type="checkbox"
        className="lg-sr-input"
        checked={isChecked}
        disabled={disabled}
        onChange={(e) => setChecked(e.target.checked)}
      />
      <span className="lg-glass lg-glass-lite lg-check__box" aria-hidden="true">
        {indeterminate ? <MinusIcon size={11} /> : <CheckIcon size={11} />}
      </span>
      {children != null && <span className="lg-check__label">{children}</span>}
    </label>
  )
})
