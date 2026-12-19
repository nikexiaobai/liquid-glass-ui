import type { GlassMessages } from '../../locale/messages'

export type GlassFieldName = string | readonly (string | number)[]
export type GlassFormValues = Record<string, unknown>
export interface GlassRule {
  required?: boolean
  type?: 'email' | 'url' | 'number' | 'string' | 'array'
  min?: number
  max?: number
  len?: number
  pattern?: RegExp
  message?: string
  /** Pass the signal to fetch to cancel work when a validation becomes stale. */
  validator?: (
    value: unknown,
    values: GlassFormValues,
    signal: AbortSignal,
  ) => string | boolean | void | Promise<string | boolean | void>
}
export interface GlassFieldError {
  name: GlassFieldName
  message: string
}
export class GlassValidationError extends Error {
  constructor(
    public fields: GlassFieldError[],
    public outOfDate = false,
  ) {
    super(fields.map((f) => f.message).join(', '))
    this.name = 'GlassValidationError'
  }
}

export function fieldPath(name: GlassFieldName) {
  const result = typeof name === 'string' ? name.split('.') : [...name]
  if (!result.length || result.some((k) => ['__proto__', 'constructor', 'prototype'].includes(String(k))))
    throw new TypeError('Invalid form field path')
  return result
}
export const fieldKey = (name: GlassFieldName) => JSON.stringify(fieldPath(name))
function read(values: GlassFormValues, name: GlassFieldName): unknown {
  return fieldPath(name).reduce<unknown>(
    (v, k) =>
      v && typeof v === 'object' && Object.prototype.hasOwnProperty.call(v, k)
        ? (v as GlassFormValues)[k]
        : undefined,
    values,
  )
}
function write(values: GlassFormValues, name: GlassFieldName, value: unknown) {
  const path = fieldPath(name)
  const assign = (node: unknown, i: number): unknown => {
    if (i === path.length) return value
    const current = typeof node === 'object' && node !== null ? node : undefined
    const next = Array.isArray(current)
      ? [...current]
      : !current && typeof path[i] === 'number'
        ? []
        : { ...current }
    const key = path[i]
    const data = next as GlassFormValues
    data[key] = assign(data[key], i + 1)
    return next
  }
  return assign(values, 0) as GlassFormValues
}

interface Field {
  name: GlassFieldName
  rules: GlassRule[]
  dependencies?: GlassFieldName[]
  initialValue?: unknown
  messages: GlassMessages
  focus: () => void
}

async function check(field: Field, state: GlassFormValues, signal: AbortSignal) {
  const val = read(state, field.name)
  const empty = val == null || (typeof val === 'string' && !val.trim()) || (Array.isArray(val) && !val.length)
  const m = field.messages
  for (const rule of field.rules) {
    if (signal.aborted) return
    let error: string | undefined
    if (rule.required && (empty || val === false)) error = m.required
    if (!empty) {
      const text = String(val)
      const n = typeof val === 'number' ? val : Array.isArray(val) ? val.length : text.length
      if (rule.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) error = m.email
      if (rule.type === 'url') {
        try {
          if (!['http:', 'https:'].includes(new URL(text).protocol)) error = m.url
        } catch {
          error = m.url
        }
      }
      if (rule.type === 'number' && !Number.isFinite(val)) error = m.invalid
      if (rule.type === 'array' && !Array.isArray(val)) error = m.invalid
      if (rule.type === 'string' && typeof val !== 'string') error = m.invalid
      if (rule.len !== undefined && n !== rule.len) error = m.length + ' ' + rule.len
      if (rule.min !== undefined && n < rule.min) error = m.min + ' ' + rule.min
      if (rule.max !== undefined && n > rule.max) error = m.max + ' ' + rule.max
      if (rule.pattern) {
        rule.pattern.lastIndex = 0
        if (!rule.pattern.test(text)) error = m.invalid
      }
    }
    if (!error && rule.validator) {
      try {
        const result = await rule.validator(val, state, signal)
        if (typeof result === 'string') error = result
        if (result === false) error = m.invalid
      } catch (reason) {
        error = reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : m.invalid
      }
    }
    if (error) return rule.message ?? error
  }
  return undefined
}

export interface GlassFormInstance<T extends object = GlassFormValues> {
  getFieldValue: (name: GlassFieldName) => unknown
  getFieldsValue: () => T
  setFieldValue: (name: GlassFieldName, value: unknown) => void
  setFieldsValue: (patch: Partial<T>) => void
  getFieldError: (name: GlassFieldName) => string | undefined
  setFieldError: (name: GlassFieldName, message?: string) => void
  isFieldValidating: (name: GlassFieldName) => boolean
  validateFields: (names?: GlassFieldName[]) => Promise<T>
  resetFields: () => void
  submit: () => void
  focusField: (name: GlassFieldName) => void
  subscribe: (notify: () => void) => () => void
}

export function createGlassForm<T extends object = GlassFormValues>(initial?: Partial<T>): GlassFormInstance<T> {
  let defaults = { ...initial } as GlassFormValues
  let values = defaults
  let resetId = 0
  const subscribers = new Set<() => void>()
  const fields = new Map<string, () => Field>()
  const errors = new Map<string, string>()
  const pending = new Map<string, AbortController>()
  const batches = new Map<AbortController, { keys: Set<string>; cancel: () => void }>()
  const emit = () => subscribers.forEach((fn) => fn())

  // All synchronous rules in a large form start and finish together. Publish
  // their status changes in batches instead of waking every subscriber per key.
  let queued = false
  const notifyValidation = () => {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      queued = false
      emit()
    })
  }

  // A newer check can invalidate a submission even when the value is unchanged
  // or this particular field already finished. Don't wait for obsolete I/O.
  const invalidate = (key?: string) => {
    for (const [task, { keys, cancel }] of batches) {
      if (key !== undefined && !keys.has(key)) continue
      batches.delete(task)
      for (const k of keys) {
        if (pending.get(k) === task) pending.delete(k)
      }
      task.abort()
      cancel()
      notifyValidation()
    }
  }
  const cancelField = (key: string) => {
    const task = pending.get(key)
    if (!task) return
    pending.delete(key)
    task.abort()
    notifyValidation()
  }
  const validate = async (key: string, batch?: AbortController) => {
    if (!batch) invalidate(key)
    else if (batch.signal.aborted) return
    const get = fields.get(key)
    if (!get) return
    cancelField(key)
    const field = get()
    if (!field.rules.length) {
      if (errors.delete(key)) notifyValidation()
      return
    }
    const task = batch ?? new AbortController()
    pending.set(key, task)
    notifyValidation()
    try {
      const message = await check(field, values, task.signal)
      if (pending.get(key) !== task) return
      if (message) errors.set(key, message)
      else errors.delete(key)
    } finally {
      if (pending.get(key) === task) {
        pending.delete(key)
        notifyValidation()
      }
    }
  }
  const change = (entries: [GlassFieldName, unknown][]) => {
    if (!entries.length) return
    const paths = entries.map(([name]) => fieldPath(name))
    invalidate()
    for (const [name, value] of entries) {
      values = write(values, name, value)
      errors.delete(fieldKey(name))
    }
    const affected = (candidate: GlassFieldName) => {
      const other = fieldPath(candidate)
      return paths.some((path) =>
        path.slice(0, Math.min(path.length, other.length)).every((p, i) => p === other[i]),
      )
    }
    for (const [key, get] of fields) {
      const field = get()
      if (affected(field.name)) {
        errors.delete(key)
        cancelField(key)
      }
      if (field.dependencies?.some(affected)) void validate(key)
    }
    emit()
  }
  const api: InternalForm<T> = {
    getFieldValue: (name) => read(values, name),
    getFieldsValue: () => ({ ...values }) as T,
    setFieldValue: (name, value) => change([[name, value]]),
    setFieldsValue: (patch) => change(Object.entries(patch).map(([key, value]) => [[key], value])),
    getFieldError: (name) => errors.get(fieldKey(name)),
    setFieldError(name, message) {
      const key = fieldKey(name)
      invalidate(key)
      cancelField(key)
      if (message) errors.set(key, message)
      else errors.delete(key)
      emit()
    },
    isFieldValidating: (name) => pending.has(fieldKey(name)),
    async validateFields(names) {
      const keys = new Set(names?.map(fieldKey) ?? fields.keys())
      for (const key of keys) invalidate(key)
      const batch = new AbortController()
      const interrupted = new Promise<void>((cancel) => batches.set(batch, { keys, cancel }))
      try {
        await Promise.race([Promise.all(Array.from(keys, (key) => validate(key, batch))), interrupted])
        if (batch.signal.aborted) throw new GlassValidationError([], true)
      } finally {
        batches.delete(batch)
      }
      const invalid = Array.from(keys).flatMap((key) => {
        const message = errors.get(key)
        return message ? [{ name: fields.get(key)?.().name ?? JSON.parse(key), message }] : []
      })
      if (invalid.length) throw new GlassValidationError(invalid)
      return api.getFieldsValue()
    },
    resetFields() {
      invalidate()
      resetId++
      values = defaults
      errors.clear()
      for (const key of pending.keys()) cancelField(key)
      emit()
    },
    focusField: (name) => fields.get(fieldKey(name))?.().focus(),
    submit: () => api.element?.requestSubmit(),
    subscribe(fn) {
      subscribers.add(fn)
      return () => {
        subscribers.delete(fn)
      }
    },
    register(key, get) {
      invalidate()
      if (fields.has(key)) {
        cancelField(key)
        errors.delete(key)
        notifyValidation()
      }
      fields.set(key, get)
      const field = get()
      if (field.initialValue !== undefined && read(values, field.name) === undefined) {
        values = write(values, field.name, field.initialValue)
        defaults = write(defaults, field.name, field.initialValue)
        emit()
      }
      return () => {
        if (fields.get(key) !== get) return
        invalidate()
        fields.delete(key)
        errors.delete(key)
        cancelField(key)
        notifyValidation()
      }
    },
    initialize(next) {
      if (api.initialized) return
      api.initialized = true
      defaults = { ...next, ...defaults }
      values = { ...defaults, ...values }
    },
    resetVersion: () => resetId,
    validate,
  }
  return api
}

export interface InternalForm<T extends object = GlassFormValues> extends GlassFormInstance<T> {
  element?: HTMLFormElement | null
  initialized?: boolean
  register: (key: string, get: () => Field) => () => void
  validate: (key: string) => Promise<void>
  initialize: (values: Partial<T>) => void
  resetVersion: () => number
}
