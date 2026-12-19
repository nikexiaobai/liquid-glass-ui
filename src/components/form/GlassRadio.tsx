import { useDisabled } from '../../config/GlassConfigProvider'
import {
  createContext,
  useContext,
  useId,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react'
import { useControllableState } from '../../hooks/useControllableState'
import { cx } from '../../lib/utils'

interface RadioCtx {
  name: string
  value: string | undefined
  setValue: (v: string) => void
  disabled?: boolean
}
const RadioContext = createContext<RadioCtx | null>(null)

export interface GlassRadioGroupProps {
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  name?: string
  disabled?: boolean
  /** Lay items out in a row instead of a column. */
  direction?: 'horizontal' | 'vertical'
  children?: ReactNode
  className?: string
  style?: CSSProperties
  'aria-label'?: string
}

export function GlassRadioGroup({
  value,
  defaultValue,
  onChange,
  name,
  disabled,
  direction = 'vertical',
  children,
  className,
  style,
  ...aria
}: GlassRadioGroupProps) {
  const autoName = useId()
  const [current, setCurrent] = useControllableState<string | undefined>(value, defaultValue, (v) => {
    if (v !== undefined) onChange?.(v)
  })
  return (
    <RadioContext.Provider value={{ name: name ?? autoName, value: current, setValue: setCurrent, disabled }}>
      <div
        role="radiogroup"
        aria-label={aria['aria-label']}
        className={cx('lg-radio-group', `lg-radio-group--${direction}`, className)}
        style={style}
      >
        {children}
      </div>
    </RadioContext.Provider>
  )
}

export interface GlassRadioProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  value: string
  children?: ReactNode
}

/** Use inside `GlassRadioGroup`. */
export function GlassRadio({ value, children, className, style, disabled, ...rest }: GlassRadioProps) {
  const ctx = useContext(RadioContext)
  const checked = ctx?.value === value
  const isDisabled = useDisabled(disabled ?? ctx?.disabled)
  return (
    <label
      className={cx('lg-check lg-radio', checked && 'lg-check--on', isDisabled && 'lg-check--disabled', className)}
      style={style}
    >
      <input
        {...rest}
        type="radio"
        className="lg-sr-input"
        name={ctx?.name}
        value={value}
        checked={checked}
        disabled={isDisabled}
        onChange={() => ctx?.setValue(value)}
      />
      <span className="lg-glass lg-glass-lite lg-check__box lg-radio__box" aria-hidden="true">
        <span className="lg-radio__dot" />
      </span>
      {children != null && <span className="lg-check__label">{children}</span>}
    </label>
  )
}
