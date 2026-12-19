import { useDisabled } from '../config/GlassConfigProvider'
import { forwardRef, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { useLiquidGlass } from '../hooks/useLiquidGlass'
import { cx, useMergedRefs } from '../lib/utils'
import { Eye, EyeOff } from 'lucide-react'
import { useGlassLocale, useGlassMessages } from '../locale/LocaleProvider'

export interface GlassInputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Icon or text shown before the input. */
  leading?: ReactNode
  /** Icon or text shown after the input. */
  trailing?: ReactNode
  /** Show a × button that empties the field while it has text. */
  clearable?: boolean
  /** Toggle masking when type is password. */
  revealable?: boolean
  status?: 'error' | 'warning' | 'success'
  showCount?: boolean
  /** Class for the glass wrapper; `className` goes to the `<input>`. */
  wrapperClassName?: string
}

/** Sets the value the way a user would, so React's `onChange` fires. */
function clearNativeInput(input: HTMLInputElement) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  setter?.call(input, '')
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

export const GlassInput = forwardRef<HTMLInputElement, GlassInputProps>(function GlassInput(
  { leading, trailing, clearable, revealable, showCount, status, wrapperClassName, className, onChange, ...rest },
  ref,
) {
  const disabled = useDisabled(rest.disabled)
  const locale = useGlassLocale()
  const msg = useGlassMessages()
  const [revealed, setRevealed] = useState(false)
  const [count, setCount] = useState(String(rest.defaultValue ?? '').length)
  const glass = useLiquidGlass<HTMLLabelElement>({ radius: 999, blur: 10, refraction: 20 })
  const inputRef = useRef<HTMLInputElement>(null)
  const [uncontrolledFilled, setUncontrolledFilled] = useState(
    () => rest.defaultValue != null && String(rest.defaultValue) !== '',
  )
  const filled = rest.value != null ? String(rest.value) !== '' : uncontrolledFilled

  return (
    <label
      ref={glass.ref}
      data-status={status}
      className={cx('lg-glass lg-input', wrapperClassName)}
      style={glass.style}
    >
      {glass.filter}
      {leading != null && <span className="lg-input__adorn">{leading}</span>}
      <input
        {...rest}
        disabled={disabled}
        type={revealed && rest.type === 'password' ? 'text' : rest.type}
        aria-invalid={rest['aria-invalid'] ?? (status === 'error' || undefined)}
        ref={useMergedRefs(inputRef, ref)}
        className={cx('lg-input__field', className)}
        onChange={(e) => {
          if (rest.value == null) {
            if (showCount) setCount(e.target.value.length)
            setUncontrolledFilled(e.target.value !== '')
          }
          onChange?.(e)
        }}
      />
      {clearable && filled && !disabled && !rest.readOnly && (
        <button
          type="button"
          className="lg-input__clear"
          aria-label={locale.input.clear}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.preventDefault()
            if (!inputRef.current) return
            clearNativeInput(inputRef.current)
            inputRef.current.focus()
          }}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      )}
      {showCount && (
        <small className="lg-field-count">
          {rest.value != null ? String(rest.value).length : count}
          {rest.maxLength != null && `/${rest.maxLength}`}
        </small>
      )}
      {revealable && rest.type === 'password' && (
        <button
          type="button"
          disabled={disabled}
          aria-label={revealed ? msg.hide : msg.password}
          className="lg-icon-btn"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setRevealed(!revealed)}
        >
          {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      )}
      {trailing != null && <span className="lg-input__adorn">{trailing}</span>}
    </label>
  )
})
