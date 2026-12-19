import { useBrowserLayoutEffect } from '../../hooks/environment'
import { useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import {
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
} from 'lucide-react'
import { GlassSurface } from '../GlassSurface'
import { useDisabled, useGlassConfig } from '../../config/GlassConfigProvider'
import { useControllableState } from '../../hooks/useControllableState'
import { useGlassLocale, useGlassMessages } from '../../locale/LocaleProvider'
import { cx } from '../../lib/utils'
import { PickerShell, type PickerProps } from './PickerShell'
import {
  clockOptions,
  dateLimits,
  dayAsDate,
  firstDay,
  isoDay,
  lastDay,
  monthStart,
  moveMonth,
  pad,
  parseDay,
  parseTime,
  sortedDays,
  timeParts,
  today,
  weekStart,
} from './dateMath'

interface CalendarOptions {
  /** Inclusive first date in YYYY-MM-DD format. */
  min?: string
  /** Inclusive last date in YYYY-MM-DD format. */
  max?: string
  /** Unavailable dates also prevent a range from crossing them. */
  disabledDate?: (date: string) => boolean
  /** First weekday, starting with Sunday at 0. Defaults to the locale's first weekday. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6
  /** Initial visible date when there is no selection. */
  defaultPickerValue?: string
  /** Render a non-interactive marker underneath the day number. */
  cellRender?: (date: string) => ReactNode
  /** Called with the first day of the newly visible month. */
  onPanelChange?: (month: string) => void
  /** Show a shortcut for the current local date. */
  showToday?: boolean
}

interface DateValue {
  /** Local calendar date in YYYY-MM-DD format, or null when cleared. */
  value?: string | null
  defaultValue?: string | null
  onChange?: (value: string | null) => void
}

export interface GlassCalendarProps extends CalendarOptions, DateValue {
  disabled?: boolean
  clearable?: boolean
  id?: string
  className?: string
  style?: CSSProperties
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  onBlur?: () => void
}

export interface GlassDatePickerProps extends PickerProps, CalendarOptions, DateValue {}

export interface GlassRangePickerProps extends PickerProps, CalendarOptions {
  value?: [string, string] | null
  defaultValue?: [string, string] | null
  /** Both dates are included. The earlier date is always returned first. */
  onChange?: (value: [string, string] | null) => void
  /** Minimum length, counting both endpoints. */
  minDays?: number
  /** Maximum length, counting both endpoints. */
  maxDays?: number
}

export interface GlassTimePickerProps extends PickerProps {
  /** A 24-hour clock value in HH:mm or HH:mm:ss format. */
  value?: string | null
  defaultValue?: string | null
  onChange?: (value: string | null) => void
  /** Inclusive earliest local time. */
  min?: string
  /** Inclusive latest local time. */
  max?: string
  /** Show a seconds column and include seconds in the output. */
  showSeconds?: boolean
  /** Interval between available hours. */
  hourStep?: number
  /** Interval between available minutes. */
  minuteStep?: number
  /** Interval between available seconds. */
  secondStep?: number
}

function useDateFormat() {
  const { code } = useGlassLocale()
  return useMemo(() => {
    const make = (options: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(code, { timeZone: 'UTC', calendar: 'gregory', ...options })
    const locale = new Intl.Locale(code) as Intl.Locale & {
      weekInfo?: { firstDay: number }
      getWeekInfo?: () => { firstDay: number }
    }
    const week = locale.getWeekInfo?.() ?? locale.weekInfo
    const relative = new Intl.RelativeTimeFormat(code, { numeric: 'auto' })
    return {
      weekStartsOn: week ? week.firstDay % 7 : code.startsWith('en-US') ? 0 : 1,
      month: make({ month: 'long', year: 'numeric' }),
      weekday: make({ weekday: 'short' }),
      weekdayFull: make({ weekday: 'long' }),
      day: new Intl.NumberFormat(code, { useGrouping: false }),
      full: make({ dateStyle: 'full' }),
      short: make({ month: 'short', day: 'numeric', year: 'numeric' }),
      prevYear: relative.format(-1, 'year'),
      nextYear: relative.format(1, 'year'),
    }
  }, [code])
}

function usePicker({ id, disabled: own }: PickerProps) {
  const generated = useId()
  const triggerId = id ?? generated
  const disabled = useDisabled(own)
  const [open, setOpen] = useState(false)
  useBrowserLayoutEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])
  function close() {
    setOpen(false)
    document.getElementById(triggerId)?.focus({ preventScroll: true })
  }
  return { shell: { open, setOpen, id: triggerId }, close }
}

function calendarProps({
  min,
  max,
  disabledDate,
  weekStartsOn,
  defaultPickerValue,
  cellRender,
  onPanelChange,
  showToday,
  ...shell
}: CalendarOptions & PickerProps) {
  return {
    options: { min, max, disabledDate, weekStartsOn, defaultPickerValue, cellRender, onPanelChange, showToday },
    shell,
  }
}

interface CalendarPanelProps extends CalendarOptions {
  start: number | null
  end?: number | null
  minDays?: number
  maxDays?: number
  range?: boolean
  disabled?: boolean
  onClear?: () => void
  onSelect: (start: number, end: number) => void
}

function CalendarPanel({
  start,
  end,
  minDays,
  maxDays,
  range,
  disabled,
  onSelect,
  onClear,
  min,
  max,
  disabledDate,
  weekStartsOn,
  defaultPickerValue,
  cellRender,
  onPanelChange,
  showToday = true,
}: CalendarPanelProps) {
  const m = useGlassMessages()
  const format = useDateFormat()
  const rtl = useGlassConfig().direction === 'rtl'
  const firstWeekday = weekStartsOn ?? format.weekStartsOn
  const [anchor, setAnchor] = useState<number>()
  const [preview, setPreview] = useState<number>()
  const limits = useMemo(
    () => dateLimits(min, max, disabledDate, anchor, minDays, maxDays),
    [min, max, disabledDate, anchor, minDays, maxDays],
  )
  const now = today()
  const [cursor, setCursor] = useState(() => start ?? parseDay(defaultPickerValue) ?? now)
  const focusGrid = useRef(false)
  const grid = useRef<HTMLTableElement>(null)
  const current = limits.clamp(cursor)
  const month = monthStart(current)
  const first = weekStart(month, firstWeekday)
  const title = format.month.format(dayAsDate(month))
  const [from, to] =
    anchor != null
      ? sortedDays(anchor, preview ?? anchor)
      : start != null
        ? sortedDays(start, end ?? start)
        : [null, null]

  // A controlled value update can also change the visible month.
  useBrowserLayoutEffect(() => {
    if (start != null) setCursor(start)
    setAnchor(undefined)
    setPreview(undefined)
  }, [start, end])

  const days = Array.from({ length: 42 }, (_, i) => {
    const day = first + i
    return { day, unavailable: disabled || limits.blocked(day), outside: monthStart(day) !== month }
  })
  // Keep exactly one tab stop. A blocked selection falls back to the closest
  // enabled day in the month. A completely unavailable month focuses the grid.
  // Keep focus on a range's first endpoint while waiting for the second one,
  // even when a minimum length prevents choosing that same day twice.
  const available = days.filter((d) => !d.outside && (!d.unavailable || d.day === anchor))
  const active = available.reduce<number | undefined>(
    (best, { day }) => (best == null || Math.abs(current - day) < Math.abs(current - best) ? day : best),
    undefined,
  )
  useBrowserLayoutEffect(() => {
    if (!focusGrid.current || !grid.current) return
    focusGrid.current = false
    const button = grid.current.querySelector<HTMLButtonElement>('button[tabindex="0"]')
    const target = button ?? grid.current
    target.focus({ preventScroll: true })
  })

  function move(day: number, focus: boolean) {
    const next = limits.clamp(day)
    focusGrid.current = focus && next !== cursor
    setCursor(next)
    setPreview(undefined)
    if (monthStart(next) !== month) onPanelChange?.(isoDay(monthStart(next)))
  }

  function monthTarget(day: number, delta: number) {
    const target = moveMonth(day, delta)
    const next = limits.clamp(target)
    const outsideYear =
      Math.abs(delta) === 12 && dayAsDate(next).getUTCFullYear() !== dayAsDate(target).getUTCFullYear()
    return limits.first > limits.last || outsideYear || monthStart(next) === month ? null : next
  }

  function select(day: number) {
    if (disabled || limits.blocked(day)) return
    move(day, true)
    if (range && anchor == null) {
      setAnchor(day)
    } else {
      onSelect(...sortedDays(anchor ?? day, day))
    }
  }

  function navigate(event: KeyboardEvent<HTMLTableElement>) {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return
    const day = parseDay((event.target as HTMLElement).dataset.date) ?? active ?? current
    const { key } = event
    if (key === 'PageDown' || key === 'PageUp') {
      event.preventDefault()
      const next = monthTarget(day, (key === 'PageDown' ? 1 : -1) * (event.shiftKey ? 12 : 1))
      if (next != null) move(next, true)
      return
    }
    const offsets: Record<string, number> = {
      ArrowLeft: rtl ? 1 : -1,
      ArrowRight: rtl ? -1 : 1,
      ArrowUp: -7,
      ArrowDown: 7,
    }
    const home = key === 'Home'
    const endOfWeek = key === 'End'
    if (!home && !endOfWeek && !(key in offsets)) return
    event.preventDefault()
    const week = weekStart(day, firstWeekday)
    let next = home ? week : endOfWeek ? week + 6 : day + offsets[key]
    const direction = home ? 1 : endOfWeek ? -1 : Math.sign(offsets[key])
    // Skip disabled dates without an unbounded scan when every date is blocked.
    for (let i = 0; i < (home || endOfWeek ? 7 : 31); i++, next += direction) {
      if (!limits.blocked(next)) {
        move(next, true)
        return
      }
    }
  }

  function nav(delta: number, label: string, icon: ReactNode) {
    const next = monthTarget(current, delta)
    return (
      <button
        className="lg-plain"
        type="button"
        aria-label={label}
        title={label}
        disabled={disabled || next == null}
        onClick={() => {
          if (next != null) move(next, false)
        }}
      >
        {icon}
      </button>
    )
  }

  return (
    <div className="lg-date-grid">
      {range && (
        <div className="lg-range-preview" aria-live="polite">
          <span data-active={anchor == null}>{from != null ? format.short.format(dayAsDate(from)) : m.start}</span>
          <span aria-hidden="true">–</span>
          <span data-active={anchor != null}>
            {to != null && (anchor == null || preview != null) ? format.short.format(dayAsDate(to)) : m.end}
          </span>
        </div>
      )}
      <div className="lg-date-nav">
        {nav(-12, format.prevYear, <ChevronsLeft size={17} />)}
        {nav(-1, m.prevMonth, <ChevronLeft size={17} />)}
        <strong aria-live="polite">{title}</strong>
        {nav(1, m.nextMonth, <ChevronRight size={17} />)}
        {nav(12, format.nextYear, <ChevronsRight size={17} />)}
      </div>
      <table
        role="grid"
        aria-label={title}
        aria-multiselectable={range || undefined}
        tabIndex={!disabled && active == null ? 0 : -1}
        data-lg-autofocus={(!disabled && active == null) || undefined}
        ref={grid}
        onKeyDown={navigate}
        onMouseLeave={() => setPreview(undefined)}
      >
        <thead>
          <tr>
            {days.slice(0, 7).map(({ day }) => (
              <th key={day} scope="col" aria-label={format.weekdayFull.format(dayAsDate(day))}>
                {format.weekday.format(dayAsDate(day))}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 6 }, (_, row) => (
            <tr key={row}>
              {days.slice(7 * row, 7 * row + 7).map(({ day, outside, unavailable }) => {
                if (day < firstDay || day > lastDay) return <td key={day} />
                const text = isoDay(day)
                const inside = from != null && to != null && day >= from && day <= to
                const edge = day === from || day === to
                const band = inside && range && from !== to
                const previewDay = () => {
                  if (anchor != null) setPreview(unavailable ? undefined : day)
                }
                return (
                  <td
                    key={day}
                    aria-selected={anchor == null ? inside : day === anchor}
                    data-band={band ? (!edge ? 'middle' : day === from ? 'start' : 'end') : undefined}
                  >
                    <button
                      type="button"
                      className="lg-day"
                      data-date={text}
                      disabled={unavailable && day !== anchor}
                      aria-disabled={unavailable || undefined}
                      data-edge={edge || undefined}
                      data-outside={outside || undefined}
                      aria-current={day === now ? 'date' : undefined}
                      data-lg-autofocus={day === active || undefined}
                      tabIndex={day === active ? 0 : -1}
                      onFocus={previewDay}
                      onMouseEnter={previewDay}
                      onClick={() => select(day)}
                    >
                      <span className="lg-sr-only">{format.full.format(dayAsDate(day))}</span>
                      <span aria-hidden="true">{format.day.format(dayAsDate(day).getUTCDate())}</span>
                      {cellRender && <span className="lg-day__extra">{cellRender(text)}</span>}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {(showToday || onClear || range) && (
        <div className="lg-date-actions">
          {onClear && (
            <button type="button" className="lg-plain" disabled={disabled || start == null} onClick={onClear}>
              {m.clear}
            </button>
          )}
          {range && (
            <button
              type="button"
              className="lg-plain"
              disabled={anchor == null}
              onClick={() => {
                setAnchor(undefined)
                setPreview(undefined)
                focusGrid.current = true
              }}
            >
              {m.reset}
            </button>
          )}
          {showToday && anchor == null && (
            <button
              type="button"
              className="lg-plain lg-date-today"
              disabled={disabled || limits.blocked(now)}
              onClick={() => select(now)}
            >
              {m.today}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function GlassCalendar({
  value,
  defaultValue = null,
  onChange,
  clearable = true,
  disabled: own,
  id,
  className,
  style,
  onBlur,
  showToday = true,
  ...rest
}: GlassCalendarProps) {
  const [date, setDate] = useControllableState(value, defaultValue, onChange)
  const disabled = useDisabled(own)
  const m = useGlassMessages()
  const { options, shell: aria } = calendarProps(rest)
  return (
    <GlassSurface
      {...aria}
      role="group"
      id={id}
      aria-label={aria['aria-label'] ?? m.date}
      aria-disabled={disabled}
      className={cx('lg-calendar lg-base', className)}
      style={style}
      radius={21}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) onBlur?.()
      }}
    >
      <CalendarPanel
        {...options}
        showToday={showToday}
        disabled={disabled}
        start={parseDay(date)}
        onClear={clearable ? () => setDate(null) : undefined}
        onSelect={(day) => setDate(isoDay(day))}
      />
    </GlassSurface>
  )
}

export function GlassDatePicker({
  value,
  defaultValue = null,
  onChange,
  showToday = true,
  clearable = true,
  ...rest
}: GlassDatePickerProps) {
  const [date, setDate] = useControllableState(value, defaultValue, onChange)
  const picker = usePicker(rest)
  const { options, shell } = calendarProps(rest)
  const m = useGlassMessages()
  const format = useDateFormat()
  const day = parseDay(date)
  function commit(next: string | null) {
    setDate(next)
    picker.close()
  }
  return (
    <PickerShell
      placeholder={m.date}
      {...shell}
      {...picker.shell}
      clearable={clearable}
      panelClass="lg-date-popup"
      icon={<CalendarDays size={17} />}
      display={day == null ? null : format.short.format(dayAsDate(day))}
      onClear={() => commit(null)}
    >
      <CalendarPanel {...options} showToday={showToday} start={day} onSelect={(next) => commit(isoDay(next))} />
    </PickerShell>
  )
}

export function GlassRangePicker({
  value,
  defaultValue = null,
  onChange,
  showToday = true,
  clearable = true,
  minDays = 1,
  maxDays,
  ...rest
}: GlassRangePickerProps) {
  const [dates, setDates] = useControllableState(value, defaultValue, onChange)
  const picker = usePicker(rest)
  const { options, shell } = calendarProps(rest)
  const m = useGlassMessages()
  const format = useDateFormat()
  const start = parseDay(dates?.[0])
  const end = parseDay(dates?.[1])
  const display =
    start != null && end != null
      ? format.short.format(dayAsDate(start)) + ' – ' + format.short.format(dayAsDate(end))
      : null
  function commit(next: [string, string] | null) {
    setDates(next)
    picker.close()
  }
  return (
    <PickerShell
      placeholder={m.start + ' – ' + m.end}
      {...shell}
      {...picker.shell}
      clearable={clearable}
      panelClass="lg-date-popup"
      icon={<CalendarRange size={17} />}
      display={display}
      onClear={() => commit(null)}
    >
      <CalendarPanel
        {...options}
        showToday={showToday}
        range
        start={start}
        end={end}
        minDays={minDays}
        maxDays={maxDays}
        onSelect={(a, b) => commit([isoDay(a), isoDay(b)])}
      />
    </PickerShell>
  )
}

function localTime() {
  const now = new Date()
  return [now.getHours(), now.getMinutes(), now.getSeconds()]
}

function clockText(parts: number[], showSeconds: boolean) {
  return parts
    .slice(0, showSeconds ? 3 : 2)
    .map(pad)
    .join(':')
}

interface ClockPanelProps {
  value: number | null
  resolve: ReturnType<typeof clockOptions>
  showSeconds: boolean
  onCancel: () => void
  onSelect: (value: string) => void
}

function ClockPanel({ value, resolve, showSeconds, onCancel, onSelect }: ClockPanelProps) {
  const [draft, setDraft] = useState(() => (value == null ? localTime() : timeParts(value)))
  const { parts, columns } = resolve(draft)
  const m = useGlassMessages()
  const { code } = useGlassLocale()
  const rtl = useGlassConfig().direction === 'rtl'
  const format = useMemo(() => new Intl.NumberFormat(code, { minimumIntegerDigits: 2 }), [code])
  const id = useId()
  const lists = useRef<(HTMLDivElement | null)[]>([])
  const available = columns[0].length > 0
  const labels = showSeconds ? [m.hour, m.minute, m.second] : [m.hour, m.minute]

  useBrowserLayoutEffect(() => {
    lists.current.forEach((list) => {
      const item = list?.querySelector<HTMLElement>('[aria-selected="true"]')
      if (!list || !item) return
      const top = item.offsetTop
      if (top < list.scrollTop || top + item.offsetHeight > list.scrollTop + list.clientHeight) {
        list.scrollTop = top - (list.clientHeight - item.offsetHeight) / 2
      }
    })
  }, [draft, resolve])

  function select(column: number, part: number) {
    const next = [...parts]
    next[column] = part
    setDraft(resolve(next).parts)
    lists.current[column]?.focus({ preventScroll: true })
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>, column: number) {
    const { key } = event
    const values = columns[column]
    const index = values.indexOf(parts[column])
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault()
      const delta = (key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1)
      lists.current[column + delta]?.focus({ preventScroll: true })
    } else if (key === 'Enter') {
      event.preventDefault()
      onSelect(clockText(parts, showSeconds))
    } else {
      const targets: Record<string, number> = {
        ArrowUp: index - 1,
        ArrowDown: index + 1,
        Home: 0,
        End: values.length - 1,
        PageUp: index - 5,
        PageDown: index + 5,
      }
      if (!(key in targets)) return
      event.preventDefault()
      select(column, values[Math.max(0, Math.min(targets[key], values.length - 1))])
    }
  }

  return (
    <>
      {available ? (
        <div className="lg-clock">
          {labels.map((label, index) => (
            <div key={index} className="lg-clock__column">
              <div className="lg-clock__label" id={id + '-label-' + index}>
                {label}
              </div>
              <div
                ref={(el) => {
                  lists.current[index] = el
                }}
                className="lg-clock__list"
                tabIndex={0}
                role="listbox"
                aria-labelledby={id + '-label-' + index}
                aria-activedescendant={id + '-' + index + '-' + parts[index]}
                data-lg-autofocus={index === 0 || undefined}
                onKeyDown={(event) => navigate(event, index)}
              >
                {columns[index].map((n) => (
                  <div
                    role="option"
                    key={n}
                    id={id + '-' + index + '-' + n}
                    aria-selected={n === parts[index]}
                    onClick={() => select(index, n)}
                  >
                    {format.format(n)}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="lg-clock__empty" role="status">
          {m.empty}
        </div>
      )}
      <div className="lg-date-actions">
        <button
          className="lg-plain lg-clock__now"
          type="button"
          disabled={!available || !resolve(localTime()).inBounds}
          onClick={() => {
            const now = resolve(localTime())
            if (now.inBounds) onSelect(clockText(now.parts, showSeconds))
          }}
        >
          {m.now}
        </button>
        <button className="lg-plain" type="button" data-lg-autofocus={!available || undefined} onClick={onCancel}>
          {m.cancel}
        </button>
        <button
          className="lg-plain lg-clock__ok"
          type="button"
          disabled={!available}
          onClick={() => onSelect(clockText(parts, showSeconds))}
        >
          {m.ok}
        </button>
      </div>
    </>
  )
}

export function GlassTimePicker({
  value,
  defaultValue = null,
  onChange,
  min,
  max,
  hourStep = 1,
  minuteStep = 1,
  secondStep = 1,
  showSeconds = false,
  clearable = true,
  ...rest
}: GlassTimePickerProps) {
  const [time, setTime] = useControllableState(value, defaultValue, onChange)
  const picker = usePicker(rest)
  const m = useGlassMessages()
  const { code } = useGlassLocale()
  const parsed = parseTime(time)
  const format = useMemo(
    () =>
      new Intl.DateTimeFormat(code, {
        hourCycle: 'h23',
        hour: '2-digit',
        minute: '2-digit',
        second: showSeconds ? '2-digit' : undefined,
        timeZone: 'UTC',
      }),
    [code, showSeconds],
  )
  const resolve = useMemo(
    () =>
      clockOptions(
        hourStep,
        minuteStep,
        showSeconds ? secondStep : 60,
        parseTime(min) ?? 0,
        parseTime(max) ?? 86399,
      ),
    [hourStep, minuteStep, secondStep, showSeconds, min, max],
  )

  function commit(next: string | null) {
    setTime(next)
    picker.close()
  }
  return (
    <PickerShell
      placeholder={m.time}
      {...rest}
      {...picker.shell}
      clearable={clearable}
      panelClass="lg-clock-popup"
      icon={<Clock size={17} />}
      display={parsed == null ? null : format.format(parsed * 1000)}
      onClear={() => commit(null)}
    >
      <ClockPanel
        key={time}
        value={parsed}
        resolve={resolve}
        showSeconds={showSeconds}
        onCancel={picker.close}
        onSelect={commit}
      />
    </PickerShell>
  )
}
