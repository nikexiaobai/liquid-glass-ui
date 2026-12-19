// Calendar arithmetic uses integer civil days. UTC is only an arithmetic and
// formatting reference, so a local DST change never adds or removes a date.
const DAY = 86_400_000

export function pad(number: number) {
  return String(number).padStart(2, '0')
}

export function isoDay(day: number) {
  return new Date(day * DAY).toISOString().slice(0, 10)
}

export function parseDay(text?: string | null) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text) || text.startsWith('0000')) return null
  const day = Date.parse(text + 'T00:00:00Z') / DAY
  return Number.isInteger(day) && isoDay(day) === text ? day : null
}

export const firstDay = parseDay('0001-01-01')!
export const lastDay = parseDay('9999-12-31')!

export function today() {
  const now = new Date()
  const year = String(now.getFullYear()).padStart(4, '0')
  return parseDay(`${year}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`)!
}

export function dayAsDate(day: number) {
  return new Date(day * DAY)
}

export function monthStart(day: number) {
  return day + 1 - dayAsDate(day).getUTCDate()
}

export function moveMonth(day: number, delta: number) {
  const date = dayAsDate(day)
  const number = date.getUTCDate()
  date.setUTCMonth(date.getUTCMonth() + delta + 1, 0)
  // Jan 31 + one month should land on the last day of February.
  date.setUTCDate(Math.min(number, date.getUTCDate()))
  return date.getTime() / DAY
}

export function parseTime(value?: string | null) {
  if (typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value)) return null
  const [hour, minute, second = 0] = value.split(':').map(Number)
  return hour * 3600 + minute * 60 + second
}

export function timeParts(value: number) {
  return [Math.floor(value / 3600), Math.floor(value / 60) % 60, value % 60]
}

function steps(count: number, step: number) {
  const stride = Number.isFinite(step) ? Math.max(1, Math.floor(step)) : 1
  return Array.from({ length: Math.ceil(count / stride) }, (_, i) => i * stride)
}

/** Build only three short option lists, even at one-second resolution. */
export function clockOptions(hourStep: number, minuteStep: number, secondStep: number, min: number, max: number) {
  const minutes = steps(60, minuteStep)
  const seconds = steps(60, secondStep)
  const allowedSeconds = (h: number, m: number) => {
    const base = h * 3600 + m * 60
    if (base > max || base + 59 < min) return []
    if (base >= min && base + 59 <= max) return seconds
    return seconds.filter((s) => base + s >= min && base + s <= max)
  }
  const allowedMinutes = (h: number) => minutes.filter((m) => allowedSeconds(h, m).length > 0)
  const hours = steps(24, hourStep).filter((h) => minutes.some((m) => allowedSeconds(h, m).length))
  function resolve([hour, minute, second]: number[]) {
    // Round each column down to its step, staying inside the valid interval.
    const match = (values: number[], n: number) => values.reduce((a, b) => (b <= n ? b : a), values[0] ?? 0)
    const h = match(hours, hour)
    const mins = hours.length ? allowedMinutes(h) : []
    const m = match(mins, minute)
    const secs = mins.length ? allowedSeconds(h, m) : []
    const requested = hour * 3600 + minute * 60 + second
    return {
      parts: [h, m, match(secs, second)],
      columns: [hours, mins, secs],
      inBounds: requested >= min && requested <= max,
    }
  }
  return resolve
}

export function weekStart(day: number, firstWeekday: number) {
  return day - ((dayAsDate(day).getUTCDay() + 7 - firstWeekday) % 7)
}

export function sortedDays(a: number, b: number): [number, number] {
  return a <= b ? [a, b] : [b, a]
}

/**
 * While selecting the second date, each blocked day also blocks the dates
 * beyond it. Extend the checked interval only as far as the user navigates.
 */
export function dateLimits(
  min?: string,
  max?: string,
  disabledDate?: (date: string) => boolean,
  anchor?: number,
  minDays = 1,
  maxDays = Infinity,
) {
  const minSpan = Number.isFinite(minDays) ? Math.max(0, Math.ceil(minDays) - 1) : 0
  const maxSpan = Number.isFinite(maxDays) ? Math.floor(maxDays) - 1 : Infinity
  const first = Math.max(parseDay(min) ?? firstDay, anchor == null ? firstDay : anchor - maxSpan)
  const last = Math.min(parseDay(max) ?? lastDay, anchor == null ? lastDay : anchor + maxSpan)
  let left = anchor
  let right = anchor
  let blockedBefore = first - 1
  let blockedAfter = last + 1

  function blocked(day: number) {
    if (day <= blockedBefore || day >= blockedAfter) return true
    if (anchor == null) return disabledDate?.(isoDay(day)) ?? false
    if (Math.abs(day - anchor) < minSpan) return true
    if (disabledDate && left != null && right != null) {
      while (day < left) {
        if (disabledDate(isoDay(--left))) {
          blockedBefore = left
          return true
        }
      }
      while (day > right) {
        if (disabledDate(isoDay(++right))) {
          blockedAfter = right
          return true
        }
      }
    }
    return false
  }

  const clamp = (day: number) =>
    first > last ? Math.min(lastDay, Math.max(firstDay, day)) : Math.min(last, Math.max(first, day))
  return { first, last, blocked, clamp }
}
