import { useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { GlassPortal, useDisabled } from '../../config/GlassConfigProvider'
import { GlassSurface } from '../GlassSurface'
import { useBrowserLayoutEffect } from '../../hooks/environment'
import { useControllableState } from '../../hooks/useControllableState'
import { useDismiss } from '../../hooks/useDismiss'
import { useFloating } from '../../hooks/useFloating'
import { useVirtualWindow } from '../../hooks/useVirtualWindow'
import { cx } from '../../lib/utils'
import { useGlassLocale, useGlassMessages } from '../../locale/LocaleProvider'

export interface GlassSelectOption {
  value: string
  label: ReactNode
  keywords?: string
  disabled?: boolean
}
type Selection<M extends boolean> = M extends true ? string[] : string
export interface GlassSelectProps<M extends boolean = false> {
  id?: string
  options: GlassSelectOption[]
  multiple?: M
  value?: Selection<M>
  defaultValue?: Selection<M>
  onChange?: (value: Selection<M>) => void
  onClear?: () => void
  onSearch?: (query: string) => void
  onBlur?: () => void
  placeholder?: ReactNode
  disabled?: boolean
  clearable?: boolean
  searchable?: boolean
  filterOption?: false | ((query: string, item: GlassSelectOption) => boolean)
  /** Window large option sets. Automatic above 100 matches. */
  virtual?: boolean
  maxTagCount?: number
  className?: string
  style?: CSSProperties
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

const rowHeight = 38

export function GlassSelect<M extends boolean = false>({
  options,
  multiple,
  value,
  defaultValue,
  onChange,
  onClear,
  onSearch,
  onBlur,
  placeholder,
  disabled: ownDisabled,
  clearable,
  searchable,
  filterOption,
  virtual,
  maxTagCount = 3,
  className,
  style,
  ...aria
}: GlassSelectProps<M>) {
  const locale = useGlassLocale()
  const msg = useGlassMessages()
  const listId = useId() + '-list'
  const anchor = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const focused = useRef(false)
  const disabled = useDisabled(ownDisabled)
  const [current, change] = useControllableState<Selection<M> | undefined>(value, defaultValue, (v) => {
    if (v !== undefined) onChange?.(v)
  })
  const [expanded, setOpen] = useState(false)
  const open = expanded && !disabled
  const [query, setQuery] = useState('')
  // A remote search can replace or reorder results while the user navigates.
  // Keep identity by value and fall back to the first enabled match.
  const [cursor, setCursor] = useState<{ value: string; hover?: boolean }>()
  const dictionary = useMemo(() => new Map(options.map((o) => [o.value, o])), [options])
  const selected = useMemo<string[]>(
    () => (typeof current === 'string' ? (current ? [current] : []) : (current ?? [])),
    [current],
  )
  const selectedSet = useMemo(() => new Set(selected), [selected])
  // Preserve selected labels and disabled state when the next remote page
  // no longer includes them. Retain only selected items across result sets.
  const cache = useRef(new Map<string, GlassSelectOption>())
  const optionFor = (key: string) => dictionary.get(key) ?? cache.current.get(key)
  useBrowserLayoutEffect(() => {
    const next = new Map<string, GlassSelectOption>()
    for (const key of selected) {
      const option = optionFor(key)
      if (option) next.set(key, option)
    }
    cache.current = next
  }, [dictionary, selected])
  const filtered = useMemo(() => {
    if (!query || filterOption === false) return options
    const word = query.toLowerCase()
    return options.filter((o) =>
      filterOption
        ? filterOption(query, o)
        : [o.value, typeof o.label === 'string' ? o.label : '', o.keywords].join(' ').toLowerCase().includes(word),
    )
  }, [options, query, filterOption])
  const { indices, positions } = useMemo(() => {
    const indices: number[] = []
    const positions = new Map<string, number>()
    filtered.forEach((option, index) => {
      if (option.disabled) return
      positions.set(option.value, indices.length)
      indices.push(index)
    })
    return { indices, positions }
  }, [filtered])
  const index = cursor ? (positions.get(cursor.value) ?? 0) : 0
  const active = indices[index] ?? -1
  const activeValue = filtered[active]?.value
  const position = useFloating(anchor, popup, { open, placement: 'bottom-start', matchWidth: true })
  const windowed = virtual ?? filtered.length > 100
  // The scroll element is unmounted on close. Reset its window at the same time.
  const { viewport, start, end, before, after, onScroll, scrollTo } = useVirtualWindow(
    open ? filtered.length : 0,
    248,
    rowHeight,
    4,
    windowed,
  )

  const close = (focus = false) => {
    setOpen(false)
    setQuery('')
    setCursor(undefined)
    if (focus) trigger.current?.focus({ preventScroll: true })
  }
  const leave = () => {
    if (!focused.current) return
    focused.current = false
    onBlur?.()
  }
  useDismiss([anchor, popup], open, () => {
    close()
    leave()
  })
  useBrowserLayoutEffect(() => {
    if (disabled && expanded) close()
  }, [disabled, expanded])

  const show = (last = false) => {
    const initial = selected.length ? options.find((o) => !o.disabled && selectedSet.has(o.value)) : undefined
    const item = initial ?? filtered[indices[last ? indices.length - 1 : 0]]
    setCursor(item && { value: item.value })
    setOpen(true)
  }
  const choose = (option: GlassSelectOption) => {
    if (option.disabled) return
    // onChange may replace the option list in this same render.
    cache.current.set(option.value, option)
    const next = multiple
      ? selectedSet.has(option.value)
        ? selected.filter((s) => s !== option.value)
        : [...selected, option.value]
      : option.value
    change(next as Selection<M>)
    if (multiple) {
      setQuery('')
      setCursor({ value: option.value })
      input.current?.focus({ preventScroll: true })
    } else close(true)
  }
  useBrowserLayoutEffect(() => {
    if (open && position.ready) input.current?.focus({ preventScroll: true })
  }, [open, position.ready])
  useBrowserLayoutEffect(() => {
    if (!open || !position.ready) return
    // Hovering a clipped edge row must not push its neighbor under the pointer.
    if (cursor?.hover && cursor.value === activeValue) return
    if (active >= 0) scrollTo(active)
    else scrollTo(0, 'start')
  }, [open, position.ready, cursor, active, activeValue, query, scrollTo])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return
    const move = (pos: number) => {
      const option = filtered[indices[pos]]
      if (option) setCursor({ value: option.value })
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) show(e.key === 'ArrowUp')
      else if (indices.length) move((index + (e.key === 'ArrowDown' ? 1 : -1) + indices.length) % indices.length)
    } else if (
      open &&
      (e.key === 'Home' || e.key === 'End') &&
      (e.target !== input.current || e.ctrlKey || e.metaKey)
    ) {
      e.preventDefault()
      move(e.key === 'Home' ? 0 : indices.length - 1)
    } else if (open && (e.key === 'PageDown' || e.key === 'PageUp')) {
      e.preventDefault()
      const page = Math.max(1, Math.floor((viewport.current?.clientHeight ?? 0) / rowHeight))
      move(Math.min(indices.length - 1, Math.max(0, index + (e.key === 'PageDown' ? page : -page))))
    } else if (open && (e.key === 'Enter' || (e.key === ' ' && e.target !== input.current))) {
      e.preventDefault()
      if (filtered[active]) choose(filtered[active])
    } else if (open && e.key === 'Escape') {
      e.preventDefault()
      close(true)
    } else if (open && e.key === 'Tab') {
      // Return to the source DOM order before the native Tab action runs.
      close(true)
    } else if (e.key === 'Backspace' && multiple && !query && selected.length) {
      const last = [...selected].reverse().find((k) => !optionFor(k)?.disabled)
      if (last !== undefined) {
        e.preventDefault()
        change(selected.filter((k) => k !== last) as Selection<M>)
      }
    }
  }

  const hasValue = selected.length > 0
  const limit = Math.max(0, Math.floor(maxTagCount))
  const display = multiple
    ? selected.slice(0, limit).map((k) => (
        <span key={k} className="lg-select__chip">
          {optionFor(k)?.label ?? k}
        </span>
      ))
    : (optionFor(selected[0])?.label ?? selected[0])
  const clear = clearable && hasValue && !disabled
  const activeId = open && active >= start && active < end ? listId + '-' + active : undefined
  return (
    <GlassSurface
      as="span"
      ref={anchor}
      radius={999}
      blur={10}
      refraction={20}
      style={style}
      className={cx(
        'lg-select-wrap lg-select',
        open && 'lg-select--open',
        multiple && 'lg-select--multiple',
        clear && 'lg-select--clearable',
        className,
      )}
      onFocus={() => {
        focused.current = true
      }}
      onBlur={(e) => {
        if (anchor.current?.contains(e.relatedTarget) || popup.current?.contains(e.relatedTarget)) return
        if (open) close()
        leave()
      }}
    >
      <button
        type="button"
        {...aria}
        ref={trigger}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={activeId}
        disabled={disabled}
        className="lg-select__trigger"
        onClick={() => (open ? close() : show())}
        onKeyDown={onKeyDown}
      >
        <span className={cx('lg-select__value', !hasValue && 'lg-select__value--placeholder')}>
          {hasValue ? display : (placeholder ?? locale.select.placeholder)}
          {multiple && selected.length > limit && <span> +{selected.length - limit}</span>}
        </span>
        <ChevronDown size={16} className="lg-select__chevron" />
      </button>
      {clear && (
        <button
          type="button"
          aria-label={locale.input.clear}
          className="lg-icon-btn lg-select-clear"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            change((multiple ? selected.filter((k) => optionFor(k)?.disabled) : '') as Selection<M>)
            onClear?.()
            close(true)
          }}
        >
          <X size={14} />
        </button>
      )}
      {open && (
        <GlassPortal>
          <GlassSurface
            ref={popup}
            radius={18}
            blur={16}
            refraction={24}
            className="lg-popup lg-listbox"
            style={position.style}
            data-side={position.side}
            onKeyDown={onKeyDown}
            onMouseDown={(e) => {
              if (e.target !== input.current) e.preventDefault()
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {searchable && (
              <div className="lg-search">
                <Search size={16} />
                <input
                  ref={input}
                  value={query}
                  className="lg-bare lg-grow"
                  aria-label={msg.search}
                  role="searchbox"
                  aria-controls={listId}
                  aria-activedescendant={activeId}
                  placeholder={msg.search}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setCursor(undefined)
                    onSearch?.(e.target.value)
                  }}
                />
              </div>
            )}
            <div
              id={listId}
              ref={viewport}
              role="listbox"
              aria-multiselectable={multiple || undefined}
              aria-label={aria['aria-label'] ?? msg.select}
              className="lg-select-options"
              onScroll={onScroll}
            >
              {filtered.length === 0 && <div className="lg-listbox__empty">{locale.common.noData}</div>}
              <div style={{ height: before }} />
              {filtered.slice(start, end).map((o, i) => {
                const idx = start + i
                const checked = selectedSet.has(o.value)
                return (
                  <div
                    key={o.value}
                    id={listId + '-' + idx}
                    role="option"
                    aria-disabled={o.disabled}
                    aria-selected={checked}
                    aria-setsize={filtered.length}
                    aria-posinset={idx + 1}
                    className={cx(
                      'lg-option',
                      idx === active && 'lg-option--active',
                      checked && 'lg-option--selected',
                      o.disabled && 'lg-option--disabled',
                    )}
                    onMouseMove={(e) => {
                      if (idx !== active && !o.disabled && (e.movementX || e.movementY))
                        setCursor({ value: o.value, hover: true })
                    }}
                    onClick={() => choose(o)}
                  >
                    <span className="lg-option__check">{checked && <Check size={16} />}</span>
                    <span className="lg-option__text">{o.label}</span>
                  </div>
                )
              })}
              <div style={{ height: after }} />
            </div>
          </GlassSurface>
        </GlassPortal>
      )}
    </GlassSurface>
  )
}
