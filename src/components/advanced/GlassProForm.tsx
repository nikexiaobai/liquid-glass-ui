import { type CSSProperties, type ReactElement, type ReactNode } from 'react'
import { GlassForm, GlassFormItem, useGlassForm, useGlassWatch, type GlassFormProps } from '../form/GlassForm'
import type { GlassFieldName, GlassRule, GlassFormValues, GlassFormInstance } from '../form/form-store'
import { GlassInput } from '../GlassInput'
import { GlassTextarea } from '../form/GlassTextarea'
import { GlassSelect, type GlassSelectOption } from '../form/GlassSelect'
import { GlassDatePicker, GlassRangePicker, GlassTimePicker } from '../form/Dates'
import { GlassUpload, type GlassUploadProps } from '../form/GlassUpload'
import { GlassInputNumber, GlassRate, GlassColorPicker } from '../form/Inputs'
import { GlassSwitch } from '../GlassSwitch'
import { GlassCheckbox } from '../form/GlassCheckbox'
import { GlassSlider } from '../form/GlassSlider'
import { GlassButton } from '../GlassButton'
import { GlassGrid, GlassCol, GlassSpace, type GlassResponsive } from '../layout/Layout'
import { useGlassMessages } from '../../locale/LocaleProvider'

export interface GlassProField<T extends object = GlassFormValues> {
  name: GlassFieldName
  label: ReactNode
  type?:
    | 'text'
    | 'email'
    | 'password'
    | 'number'
    | 'select'
    | 'multiSelect'
    | 'switch'
    | 'checkbox'
    | 'textarea'
    | 'rate'
    | 'slider'
    | 'color'
    | 'date'
    | 'range'
    | 'time'
    | 'upload'
  required?: boolean
  rules?: GlassRule[]
  placeholder?: string
  options?: GlassSelectOption[]
  /** Configure accepted files and optional uploads. Files stay local without action or customRequest. */
  uploadProps?: Omit<GlassUploadProps, 'value' | 'defaultValue' | 'onChange' | 'disabled'>
  span?: GlassResponsive
  initialValue?: unknown
  help?: ReactNode
  disabled?: boolean
  /** Re-render this field when a dependency changes. */
  dependsOn?: GlassFieldName
  visible?: (dependency: unknown, form: GlassFormInstance<T>) => boolean
  render?: (form: GlassFormInstance<T>) => ReactElement
  style?: CSSProperties
}

export interface GlassProFormProps<T extends object = GlassFormValues> extends GlassFormProps<T> {
  fields: GlassProField<T>[]
  columns?: GlassResponsive
  submitText?: ReactNode
  resetText?: ReactNode
  actions?: ReactNode | false
}

function ProField<T extends object>({ field, form }: { field: GlassProField<T>; form: GlassFormInstance<T> }) {
  const watched = useGlassWatch(field.dependsOn ?? field.name)
  if (field.visible && !field.visible(watched, form)) return null
  const {
    name,
    label,
    type = 'text',
    placeholder,
    disabled,
    help,
    rules = [],
    options = [],
    initialValue,
    required,
    span,
    style,
  } = field
  const attrs = { disabled, ...(placeholder === undefined ? {} : { placeholder }) }
  const control = () => {
    if (field.render) return field.render(form)
    switch (type) {
      case 'number':
        return <GlassInputNumber {...attrs} style={{ width: '100%' }} />
      case 'textarea':
        return <GlassTextarea autoSize {...attrs} />
      case 'select':
        return <GlassSelect options={options} clearable searchable {...attrs} />
      case 'multiSelect':
        return <GlassSelect options={options} multiple clearable searchable {...attrs} />
      case 'switch':
        return <GlassSwitch disabled={disabled} />
      case 'checkbox':
        return <GlassCheckbox disabled={disabled}>{label}</GlassCheckbox>
      case 'rate':
        return <GlassRate disabled={disabled} />
      case 'color':
        return <GlassColorPicker {...attrs} />
      case 'slider':
        return <GlassSlider disabled={disabled} />
      case 'date':
        return <GlassDatePicker {...attrs} />
      case 'range':
        return <GlassRangePicker {...attrs} />
      case 'time':
        return <GlassTimePicker {...attrs} />
      case 'upload':
        return <GlassUpload {...field.uploadProps} disabled={disabled} />
      default:
        return <GlassInput type={type} {...attrs} revealable={type === 'password'} />
    }
  }
  return (
    <GlassCol span={span} style={style}>
      <GlassFormItem
        name={name}
        label={type === 'checkbox' ? undefined : label}
        initialValue={initialValue}
        required={required}
        rules={type === 'email' ? [{ type: 'email' }, ...rules] : rules}
        help={help}
        dependencies={field.dependsOn ? [field.dependsOn] : undefined}
        valuePropName={type === 'switch' || type === 'checkbox' ? 'checked' : 'value'}
      >
        {control()}
      </GlassFormItem>
    </GlassCol>
  )
}

export function GlassProForm<T extends object = GlassFormValues>({
  fields,
  columns = 1,
  submitText,
  resetText,
  actions,
  form,
  children,
  ...rest
}: GlassProFormProps<T>) {
  const local = useGlassForm<T>()
  const instance = form ?? local
  const m = useGlassMessages()
  return (
    <GlassForm {...rest} form={instance}>
      <GlassGrid columns={columns} gap={[16, 20]}>
        {fields.map((field) => (
          <ProField key={JSON.stringify(field.name)} field={field} form={instance} />
        ))}
      </GlassGrid>
      {children}
      {actions ?? (
        <GlassSpace wrap>
          <GlassButton variant="tinted" type="submit">
            {submitText ?? m.submit}
          </GlassButton>
          <GlassButton type="reset">{resetText ?? m.reset}</GlassButton>
        </GlassSpace>
      )}
    </GlassForm>
  )
}
