import {
  cloneElement,
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormHTMLAttributes,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react'
import { GlassInput } from '../GlassInput'
import { GlassTextarea } from './GlassTextarea'
import { GlassConfigProvider, useDisabled } from '../../config/GlassConfigProvider'
import { useBrowserLayoutEffect } from '../../hooks/environment'
import { useGlassMessages } from '../../locale/LocaleProvider'
import { cx } from '../../lib/utils'
import {
  createGlassForm,
  fieldKey,
  fieldPath,
  GlassValidationError,
  type GlassFieldName,
  type GlassFormInstance,
  type GlassFormValues,
  type GlassRule,
  type GlassFieldError,
  type InternalForm,
} from './form-store'

type Trigger = 'change' | 'blur' | 'submit'
interface Context {
  store: InternalForm
  trigger: Trigger
  changed?: (name: GlassFieldName, value: unknown, values: GlassFormValues) => void
}
const FormContext = createContext<Context | null>(null)
function useContextForm() {
  const context = useContext(FormContext)
  if (!context) throw new Error('Wrap this field in GlassForm.')
  return context
}

export function useGlassForm<T extends object = GlassFormValues>(initial?: Partial<T>) {
  const [form] = useState(() => createGlassForm<T>(initial))
  return form
}
export function useGlassFormInstance<T extends object = GlassFormValues>(): GlassFormInstance<T> {
  return useContextForm().store as unknown as GlassFormInstance<T>
}
export function useGlassWatch<V = unknown>(
  name: GlassFieldName,
  instance?: Pick<GlassFormInstance, 'getFieldValue' | 'subscribe'>,
): V {
  const ctx = useContext(FormContext)
  const store = instance ?? ctx?.store
  if (!store) throw new Error('Pass a form instance to useGlassWatch or use it inside GlassForm.')
  const snapshot = () => store.getFieldValue(name) as V
  return useSyncExternalStore(store.subscribe, snapshot, snapshot)
}

export interface GlassFormProps<T extends object = GlassFormValues>
  extends Omit<FormHTMLAttributes<HTMLFormElement>, 'onChange' | 'onSubmit'> {
  form?: GlassFormInstance<T>
  initialValues?: Partial<T>
  layout?: 'vertical' | 'horizontal' | 'inline'
  disabled?: boolean
  validateTrigger?: Trigger
  onValuesChange?: (name: GlassFieldName, value: unknown, all: T) => void
  onFinish?: (values: T) => void | Promise<void>
  onFinishFailed?: (fields: GlassFieldError[]) => void
  onSubmitError?: (error: unknown) => void
  focusFirstError?: boolean
}

export function GlassForm<T extends object = GlassFormValues>({
  form,
  initialValues,
  layout = 'vertical',
  disabled,
  validateTrigger = 'change',
  onValuesChange,
  onFinish,
  onFinishFailed,
  onSubmitError,
  focusFirstError = true,
  onReset,
  children,
  className,
  ...rest
}: GlassFormProps<T>) {
  const local = useGlassForm<T>(initialValues)
  const store = (form ?? local) as InternalForm<T>
  store.initialize(initialValues ?? {})
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const lock = useRef(false)
  const context = useMemo(
    () => ({ store, trigger: validateTrigger, changed: onValuesChange }) as unknown as Context,
    [store, validateTrigger, onValuesChange],
  )
  const off = useDisabled(disabled)
  return (
    <FormContext.Provider value={context}>
      <GlassConfigProvider disabled={off || busy}>
        <form
          {...rest}
          ref={(el) => {
            store.element = el
          }}
          className={cx('lg-form lg-base', `lg-form--${layout}`, className)}
          noValidate
          aria-busy={busy || undefined}
          onReset={(e) => {
            onReset?.(e)
            if (e.defaultPrevented) return
            e.preventDefault()
            setFailure('')
            store.resetFields()
          }}
          onSubmit={async (e) => {
            e.preventDefault()
            if (lock.current || off) return
            lock.current = true
            setFailure('')
            try {
              const values = await store.validateFields()
              setBusy(true)
              await onFinish?.(values)
            } catch (error) {
              if (error instanceof GlassValidationError) {
                if (!error.outOfDate) {
                  onFinishFailed?.(error.fields)
                  if (focusFirstError && error.fields.length) store.focusField(error.fields[0].name)
                }
              } else if (onSubmitError) onSubmitError(error)
              else setFailure(error instanceof Error ? error.message : String(error))
            } finally {
              lock.current = false
              setBusy(false)
            }
          }}
        >
          {children}
          {failure && (
            <div role="alert" className="lg-error">
              {failure}
            </div>
          )}
        </form>
      </GlassConfigProvider>
    </FormContext.Provider>
  )
}

export interface GlassFormItemProps {
  name: GlassFieldName
  label?: ReactNode
  children: ReactElement
  rules?: GlassRule[]
  required?: boolean
  validateTrigger?: Trigger
  dependencies?: GlassFieldName[]
  initialValue?: unknown
  valuePropName?: string
  getValueFromEvent?: (...args: unknown[]) => unknown
  help?: ReactNode
  className?: string
  style?: CSSProperties
}

export function GlassFormItem({
  name,
  label,
  children,
  rules = [],
  required,
  validateTrigger,
  dependencies,
  initialValue,
  valuePropName = 'value',
  getValueFromEvent,
  help,
  className,
  style,
}: GlassFormItemProps) {
  const { store, trigger, changed } = useContextForm()
  const disabled = useDisabled()
  const m = useGlassMessages()
  const id = useId()
  const control = useRef<HTMLDivElement>(null)
  const key = fieldKey(name)
  const readError = () => store.getFieldError(name)
  const isPending = () => store.isFieldValidating(name)
  const value = useGlassWatch(name)
  const error = useSyncExternalStore(store.subscribe, readError, readError)
  const pending = useSyncExternalStore(store.subscribe, isPending, isPending)
  const version = useSyncExternalStore(store.subscribe, store.resetVersion, store.resetVersion)
  const ruleSet = required ? [{ required: true }, ...rules] : rules
  const props = children.props as Record<string, unknown>
  const inputId = String(props.id ?? id)
  const options = {
    name,
    rules: ruleSet,
    dependencies,
    initialValue,
    messages: m,
    focus: () => {
      const root = control.current
      if (!root) return
      // A composite control can render a hidden input or a stepper before its labelled element.
      const target = root.ownerDocument.getElementById(inputId)
      const selector =
        ':is(input,textarea,select,[role="combobox"],[tabindex="0"],button):not(:disabled,[hidden],[type="hidden"],[aria-disabled="true"])'
      const el =
        target && root.contains(target) && target.matches(selector)
          ? target
          : root.querySelector<HTMLElement>(selector)
      el?.focus()
    },
  }
  const field = useRef(options)
  field.current = options
  useBrowserLayoutEffect(() => store.register(key, () => field.current), [store, key])
  const mode = validateTrigger ?? trigger
  const isRequired = ruleSet.some((r) => r.required)
  const handler = (...args: unknown[]) => {
    const event = args[0] as { target?: HTMLInputElement }
    const next = getValueFromEvent
      ? getValueFromEvent(...args)
      : event?.target
        ? valuePropName === 'checked'
          ? event.target.checked
          : event.target.value
        : args[0]
    store.setFieldValue(name, next)
    ;(props.onChange as ((...values: unknown[]) => void) | undefined)?.(...args)
    changed?.(name, next, store.getFieldsValue())
    if (mode === 'change') void store.validate(key)
  }
  const textInput =
    children.type === 'input' ||
    children.type === 'textarea' ||
    children.type === GlassInput ||
    children.type === GlassTextarea
  const fallback = valuePropName === 'checked' ? false : props.multiple ? [] : textInput ? '' : undefined
  // Buttons that open a date, time or file picker can't carry aria-required.
  // Describe the requirement in the field hint for custom control roles.
  const supportsRequired = textInput || children.type === 'select'
  const requiredHint = isRequired && !supportsRequired && !error
  const childProps: Record<string, unknown> = {
    id: inputId,
    key: version,
    [valuePropName]: value === undefined ? (initialValue ?? fallback) : value,
    ...(disabled ? { disabled: true } : {}),
    onChange: handler,
    onBlur: (e: unknown) => {
      ;(props.onBlur as ((e: unknown) => void) | undefined)?.(e)
      if (mode === 'blur') void store.validate(key)
    },
    'aria-invalid': error ? true : undefined,
    'aria-required': isRequired && supportsRequired ? true : props['aria-required'],
    'aria-describedby':
      [props['aria-describedby'], error || help || requiredHint ? id + '-hint' : null].filter(Boolean).join(' ') ||
      undefined,
    'aria-labelledby': label ? id + '-label' : props['aria-labelledby'],
  }
  return (
    <div className={cx('lg-field', className)} style={style} data-invalid={error ? true : undefined}>
      {label != null && (
        <label
          id={id + '-label'}
          htmlFor={inputId}
          onClick={(e) => {
            if (!document.getElementById(inputId)) {
              e.preventDefault()
              field.current.focus()
            }
          }}
        >
          {label}
          {isRequired && (
            <span aria-hidden="true" className="lg-error">
              {' '}
              *
            </span>
          )}
        </label>
      )}
      <div ref={control} className="lg-field__control" aria-busy={pending || undefined}>
        {cloneElement(children as ReactElement<Record<string, unknown>>, childProps)}
        {(ruleSet.length > 0 || help != null || error != null) && (
          <div
            id={id + '-hint'}
            role={error ? 'alert' : undefined}
            className={cx('lg-field__hint', error ? 'lg-error' : 'lg-muted')}
          >
            {error || help}
            {requiredHint && <span className="lg-sr-only"> {m.required}</span>}
          </div>
        )}
      </div>
    </div>
  )
}

export interface GlassFormListProps {
  name: GlassFieldName
  initialValue?: unknown[]
  children: (
    fields: { key: string; name: (string | number)[]; index: number }[],
    actions: {
      add: (value?: unknown) => void
      remove: (index: number) => void
      move: (from: number, to: number) => void
    },
  ) => ReactNode
}
export function GlassFormList({ name, initialValue, children }: GlassFormListProps) {
  const { store, changed } = useContextForm()
  const value = useGlassWatch<unknown[]>(name)
  const rows = Array.isArray(value) ? value : (initialValue ?? [])
  const id = useId()
  const next = useRef(0)
  const keys = useRef<string[]>([])
  const version = useSyncExternalStore(store.subscribe, store.resetVersion, store.resetVersion)
  const path = fieldPath(name)
  const key = fieldKey(name)
  useEffect(() => {
    if (initialValue && store.getFieldValue(name) === undefined) store.setFieldValue(name, initialValue)
  }, [store, key, version])
  while (keys.current.length < rows.length) keys.current.push(id + '-' + next.current++)
  keys.current.length = rows.length
  const commit = (next: unknown[]) => {
    store.setFieldValue(name, next)
    changed?.(name, next, store.getFieldsValue())
  }
  return (
    <>
      {children(
        rows.map((_, i) => ({ key: keys.current[i], index: i, name: [...path, i] })),
        {
          add: (entry = '') => commit([...rows, entry]),
          remove: (i) => {
            if (i < 0 || i >= rows.length) return
            keys.current.splice(i, 1)
            commit(rows.filter((_, idx) => idx !== i))
          },
          move: (i, j) => {
            if (i < 0 || j < 0 || i >= rows.length || j >= rows.length) return
            const copy = [...rows]
            copy.splice(j, 0, copy.splice(i, 1)[0])
            keys.current.splice(j, 0, keys.current.splice(i, 1)[0])
            commit(copy)
          },
        },
      )}
    </>
  )
}
