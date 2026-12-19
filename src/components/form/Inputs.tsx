import {
  useState,
  useEffect,
  useId,
  useRef,
  useMemo,
  type InputHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Minus, Plus, Star, Check } from 'lucide-react'
import { useControllableState } from '../../hooks/useControllableState'
import { useGlassLocale, useGlassMessages } from '../../locale/LocaleProvider'
import { GlassPortal, useDisabled } from '../../config/GlassConfigProvider'
import { GlassSurface } from '../GlassSurface'
import { useFloating } from '../../hooks/useFloating'
import { useDismiss } from '../../hooks/useDismiss'
import { cx } from '../../lib/utils'
import { PickerShell, type PickerProps } from './PickerShell'

export interface GlassInputNumberProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'onChange' | 'value' | 'defaultValue' | 'min' | 'max' | 'step' | 'size'
  > {
  value?: number | null
  defaultValue?: number | null
  onChange?: (value: number | null) => void
  min?: number
  max?: number
  step?: number
  precision?: number
  controls?: boolean
  unit?: ReactNode
}
export function GlassInputNumber({
  value,
  defaultValue = null,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  precision,
  controls = true,
  disabled: ownDisabled,
  readOnly,
  unit,
  onBlur,
  onFocus,
  onKeyDown,
  className,
  style,
  ...rest
}: GlassInputNumberProps) {
  const [number, setNumber] = useControllableState<number | null>(value, defaultValue, onChange)
  const digits = precision == null ? undefined : Math.min(20, Math.max(0, precision))
  const limit = (v: number) => Math.min(max, Math.max(min, Number(v.toFixed(digits ?? 10))))
  const format = (v: number | null) => (v == null ? '' : digits == null ? String(v) : v.toFixed(digits))
  const [draft, setDraft] = useState<string | null>(null)
  const disabled = useDisabled(ownDisabled)
  const locale = useGlassLocale()
  const change = (n: number | null) => {
    const next = n == null ? null : limit(n)
    if (next !== number) setNumber(next)
  }
  const adjust = (n: number) => {
    if (disabled || readOnly) return
    setDraft(null)
    change((number ?? 0) + n)
  }
  return (
    <GlassSurface className={cx('lg-number lg-base', className)} radius={15} style={style}>
      {controls && (
        <button
          type="button"
          className="lg-plain"
          disabled={disabled || readOnly || (number != null && number <= min)}
          aria-label={locale.stepper.decrease}
          onClick={() => adjust(-step)}
        >
          <Minus size={15} />
        </button>
      )}
      <input
        {...rest}
        className="lg-bare lg-grow"
        type="text"
        inputMode="decimal"
        role="spinbutton"
        disabled={disabled}
        readOnly={readOnly}
        aria-valuenow={number ?? undefined}
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        value={draft ?? format(number)}
        onChange={(e) => {
          const s = e.target.value
          if (!/^[+-]?(?:\d+\.?\d*|\.\d*)?$/.test(s)) return
          setDraft(s)
          if (!s) change(null)
          else if (Number.isFinite(Number(s)) && Number(s) >= min && Number(s) <= max) change(Number(s))
        }}
        onFocus={onFocus}
        onBlur={(e) => {
          if (draft && Number.isFinite(Number(draft))) change(Number(draft))
          setDraft(null)
          onBlur?.(e)
        }}
        onKeyDown={(e) => {
          onKeyDown?.(e)
          if (e.defaultPrevented || disabled || readOnly) return
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault()
            adjust(step * (e.key === 'ArrowUp' ? 1 : -1))
          }
          if (e.key === 'Home' && Number.isFinite(min)) {
            e.preventDefault()
            setDraft(null)
            change(min)
          }
          if (e.key === 'End' && Number.isFinite(max)) {
            e.preventDefault()
            setDraft(null)
            change(max)
          }
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
      {unit && <span className="lg-muted">{unit}</span>}
      {controls && (
        <button
          type="button"
          className="lg-plain"
          disabled={disabled || readOnly || (number != null && number >= max)}
          aria-label={locale.stepper.increase}
          onClick={() => adjust(step)}
        >
          <Plus size={15} />
        </button>
      )}
    </GlassSurface>
  )
}

export interface GlassRateProps {
  count?: number
  value?: number
  defaultValue?: number
  onChange?: (value: number) => void
  allowHalf?: boolean
  allowClear?: boolean
  disabled?: boolean
  readOnly?: boolean
  color?: string
  size?: number
  id?: string
  className?: string
  style?: CSSProperties
  'aria-label'?: string
}
export function GlassRate({
  count = 5,
  value,
  defaultValue = 0,
  onChange,
  allowHalf,
  allowClear = true,
  disabled: local,
  readOnly,
  color = '#ffab00',
  size = 28,
  className,
  style,
  id,
  ...aria
}: GlassRateProps) {
  const m = useGlassMessages()
  const [current, setCurrent] = useControllableState(value, defaultValue, onChange)
  const [hover, setHover] = useState<number>()
  const step = allowHalf ? 0.5 : 1
  const disabled = useDisabled(local)
  const locked = disabled || readOnly
  const hit = (el: HTMLElement, x: number, i: number) => {
    const r = el.getBoundingClientRect()
    return i + (allowHalf && x < r.left + r.width / 2 ? 0.5 : 1)
  }
  return (
    <div
      {...aria}
      id={id}
      role="slider"
      aria-label={aria['aria-label'] ?? m.rating}
      aria-valuemin={0}
      aria-valuemax={count}
      aria-valuenow={current}
      aria-disabled={disabled}
      aria-readonly={readOnly}
      tabIndex={locked ? -1 : 0}
      className={cx('lg-rate lg-inline', className)}
      style={{ color, cursor: locked ? 'default' : 'pointer', ...style }}
      onPointerLeave={() => setHover(undefined)}
      onKeyDown={(e) => {
        if (locked) return
        const n = (
          {
            ArrowLeft: current - step,
            ArrowDown: current - step,
            ArrowUp: current + step,
            ArrowRight: current + step,
            Home: 0,
            End: count,
          } as Record<string, number>
        )[e.key]
        if (n != null) {
          e.preventDefault()
          setCurrent(Math.max(0, Math.min(count, n)))
        }
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="lg-rate__star"
          onPointerMove={(e) => {
            if (!locked) setHover(hit(e.currentTarget, e.clientX, i))
          }}
          onClick={(e) => {
            if (locked) return
            const n = hit(e.currentTarget, e.clientX, i)
            setHover(undefined)
            setCurrent(allowClear && current === n ? 0 : n)
          }}
        >
          <Star size={size} fill="var(--lg-soft)" color="var(--lg-fg-muted)" strokeWidth={1} />
          <span style={{ width: Math.min(1, Math.max(0, (hover ?? current) - i)) * 100 + '%' }}>
            <Star size={size} fill="currentColor" />
          </span>
        </span>
      ))}
    </div>
  )
}

export interface GlassColorPickerProps extends PickerProps {
  value?: string
  defaultValue?: string
  onChange?: (hex: string) => void
  presets?: string[]
  showText?: boolean
}
export function GlassColorPicker({
  value,
  defaultValue = '#1464ff',
  onChange,
  presets = ['#1464ff', '#19b6b0', '#2bab57', '#ffc443', '#ef3d5e', '#9764f5'],
  showText = true,
  ...props
}: GlassColorPickerProps) {
  const m = useGlassMessages()
  const [current, select] = useControllableState(value, defaultValue, onChange)
  const [text, setText] = useState(current)
  const [open, setOpen] = useState(false)
  useEffect(() => setText(current), [current, open])
  const valid = (color: string) => /^#[0-9a-f]{6}$/i.test(color)
  return (
    <PickerShell
      {...props}
      open={open}
      setOpen={setOpen}
      panelClass="lg-color-menu"
      placeholder={m.color}
      display={
        <span className="lg-inline">
          <i className="lg-swatch" style={{ background: current }} />
          {showText && current}
        </span>
      }
    >
      <div className="lg-flexrow">
        <input
          type="color"
          aria-label={m.color}
          value={valid(current) ? current : '#000000'}
          onChange={(e) => select(e.currentTarget.value)}
        />
        <input
          className="lg-text-control lg-grow"
          aria-label="HEX"
          maxLength={7}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (valid(e.target.value)) select(e.target.value)
          }}
          aria-invalid={!valid(text)}
          onBlur={() => setText(current)}
        />
      </div>
      <div className="lg-inline" aria-label={m.presets}>
        {presets.map((hex) => (
          <button
            className="lg-swatch lg-plain"
            key={hex}
            type="button"
            style={{ background: hex }}
            aria-label={hex}
            onClick={() => select(hex)}
          >
            {current.toLowerCase() === hex.toLowerCase() && <Check size={15} color="white" />}
          </button>
        ))}
      </div>
    </PickerShell>
  )
}

export interface GlassSuggestion {
  value: string
  label?: ReactNode
  disabled?: boolean
}
export interface GlassAutoCompleteProps extends PickerProps {
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  options: (string | GlassSuggestion)[]
  onSearch?: (text: string) => void
  onSelect?: (value: string) => void
  filterOption?: false | ((query: string, option: GlassSuggestion) => boolean)
}
export interface GlassMentionsProps extends GlassAutoCompleteProps {
  prefix?: string
  rows?: number
}
export function GlassAutoComplete(props: GlassAutoCompleteProps) {
  return <Suggestions {...props} />
}
export function GlassMentions({ prefix = '@', ...rest }: GlassMentionsProps) {
  return <Suggestions {...rest} prefix={prefix || '@'} />
}

function Suggestions({
  value,
  defaultValue = '',
  onChange,
  options,
  onSearch,
  onSelect,
  filterOption,
  prefix,
  rows = 3,
  placeholder,
  disabled: localDisabled,
  clearable,
  className,
  style,
  onBlur,
  ...aria
}: GlassMentionsProps) {
  const [text, change] = useControllableState(value, defaultValue, onChange)
  const [open, setOpen] = useState(false)
  const [active, activate] = useState(0)
  const [cursor, setCursor] = useState(0)
  const input = useRef<HTMLInputElement | null>(null)
  const area = useRef<HTMLTextAreaElement | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const popup = useRef<HTMLElement>(null)
  const id = useId()
  const m = useGlassMessages()
  const disabled = useDisabled(localDisabled)
  const before = text.slice(0, cursor)
  const at = prefix ? before.lastIndexOf(prefix) : -1
  const query = prefix ? before.slice(at + prefix.length) : text
  const visible = open && !disabled && (!prefix || (at >= 0 && !/\s/.test(query)))
  const results = useMemo(
    () =>
      options
        .map((o): GlassSuggestion => (typeof o === 'string' ? { value: o } : o))
        .filter(
          (option) =>
            filterOption === false ||
            (filterOption
              ? filterOption(query, option)
              : option.value.toLowerCase().includes(query.toLowerCase())),
        ),
    [options, query, filterOption],
  )
  const shown = visible && !!results.length
  const floating = useFloating(root, popup, { open: shown, placement: 'bottom-start', matchWidth: true })
  useDismiss([root, popup], shown, () => setOpen(false))
  const select = (option: GlassSuggestion) => {
    if (option.disabled) return
    const insertion = (prefix ?? '') + option.value + (prefix ? ' ' : '')
    change(prefix ? text.slice(0, at) + insertion + text.slice(cursor) : option.value)
    onSelect?.(option.value)
    setOpen(false)
    const control = area.current ?? input.current
    control?.focus()
    if (prefix)
      requestAnimationFrame(() => control?.setSelectionRange(at + insertion.length, at + insertion.length))
  }
  const current = results[active]?.disabled ? results.findIndex((o) => !o.disabled) : active
  const move = (dir: number) => {
    if (!results.length) return
    for (let n = 1; n <= results.length; n++) {
      const index = (current + n * dir + results.length) % results.length
      if (!results[index].disabled) {
        activate(index)
        return
      }
    }
  }
  useEffect(() => {
    if (!shown) return
    const el = document.getElementById(id + '-' + current)
    const list = popup.current
    if (!el || !list) return
    if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop
    else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight
  }, [shown, current, id])
  const attrs = {
    ...aria,
    placeholder,
    disabled,
    value: text,
    autoComplete: 'off',
    role: prefix ? 'textbox' : 'combobox',
    'aria-expanded': prefix ? undefined : shown,
    'aria-autocomplete': 'list' as const,
    'aria-controls': shown ? id : undefined,
    'aria-activedescendant': shown && current >= 0 ? id + '-' + current : undefined,
    className: 'lg-bare lg-grow',
    onFocus: () => {
      if (!prefix) setOpen(true)
    },
    onBlur: () => {
      setOpen(false)
      onBlur?.()
    },
    onClick: (e: React.MouseEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setCursor(e.currentTarget.selectionStart ?? 0)
      setOpen(true)
    },
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const next = e.target.value
      const pos = e.target.selectionStart ?? next.length
      change(next)
      setCursor(pos)
      setOpen(true)
      activate(0)
      onSearch?.(prefix ? (next.slice(0, pos).split(prefix).pop() ?? '') : next)
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.nativeEvent.isComposing) return
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (prefix && !shown) return
        e.preventDefault()
        if (!shown) setOpen(true)
        else move(e.key === 'ArrowDown' ? 1 : -1)
      } else if (e.key === 'Enter' && shown && results[current]) {
        e.preventDefault()
        select(results[current])
      } else if (e.key === 'Escape' && shown) {
        e.preventDefault()
        setOpen(false)
      }
    },
  }
  return (
    <div className={cx('lg-combo lg-base', className)} style={style} ref={root}>
      <GlassSurface className="lg-combo__control" radius={16}>
        {prefix ? <textarea {...attrs} ref={area} rows={rows} /> : <input {...attrs} ref={input} />}
        {clearable && text && !disabled && (
          <button type="button" className="lg-icon-btn" aria-label={m.clear} onClick={() => change('')}>
            ×
          </button>
        )}
      </GlassSurface>
      {shown && (
        <GlassPortal>
          <GlassSurface
            id={id}
            role="listbox"
            ref={popup}
            style={floating.style}
            radius={16}
            className="lg-popup lg-listbox"
            data-side={floating.side}
          >
            {results.map((o, i) => (
              <div
                key={o.value}
                role="option"
                id={id + '-' + i}
                aria-disabled={o.disabled}
                aria-selected={i === current}
                onMouseDown={(e) => e.preventDefault()}
                onMouseMove={() => !o.disabled && activate(i)}
                onClick={() => select(o)}
                className={cx(
                  'lg-option',
                  i === current && 'lg-option--active',
                  o.disabled && 'lg-option--disabled',
                )}
              >
                {o.label ?? o.value}
              </div>
            ))}
          </GlassSurface>
        </GlassPortal>
      )}
    </div>
  )
}
