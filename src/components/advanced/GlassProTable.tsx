import {
  useState,
  useRef,
  useImperativeHandle,
  useMemo,
  useEffect,
  type CSSProperties,
  type Ref,
  type ReactNode,
} from 'react'
import { Search, RefreshCw, Columns3 } from 'lucide-react'
import { GlassTable, type GlassTableColumn, type GlassTableProps } from '../display/GlassTable'
import { GlassButton } from '../GlassButton'
import { GlassInput } from '../GlassInput'
import { GlassPopover } from '../feedback/GlassPopover'
import { GlassCheckbox } from '../form/GlassCheckbox'
import { GlassInputNumber } from '../form/Inputs'
import { useGlassMessages } from '../../locale/LocaleProvider'
import { useCollection, type GlassRequest, type GlassQuery } from './data'
import { cx } from '../../lib/utils'

export interface GlassProTableHandle {
  reload: () => void
  reset: () => void
}
export interface GlassProTableProps<T>
  extends Omit<
    GlassTableProps<T>,
    'data' | 'pagination' | 'manual' | 'sort' | 'filters' | 'defaultSort' | 'defaultFilters' | 'onChange'
  > {
  data?: readonly T[]
  /** When supplied, the server handles filtering, sorting and pagination. */
  request?: GlassRequest<T>
  requestKey?: string | number
  actionRef?: Ref<GlassProTableHandle>
  title?: ReactNode
  toolbar?: ReactNode
  searchText?: (record: T) => string
  search?: boolean
  pageSize?: number
  pageSizes?: number[]
  onQueryChange?: (query: GlassQuery) => void
  onRefresh?: () => void
}

export function GlassProTable<T>({
  data,
  request,
  requestKey,
  actionRef,
  title,
  toolbar,
  searchText,
  search = true,
  pageSize = 10,
  pageSizes = [10, 20, 50],
  columns,
  onQueryChange,
  onRefresh,
  loading: busy,
  className,
  style,
  ...rest
}: GlassProTableProps<T>) {
  const m = useGlassMessages()
  const [term, setTerm] = useState('')
  const [hidden, setHidden] = useState<string[]>([])
  const { query, setQuery, records, total, reload, loading, error } = useCollection({
    data,
    request,
    requestKey,
    searchText,
    pageSize,
  })
  const change = (patch: Partial<GlassQuery>) => {
    const next = { ...query, ...patch }
    setQuery(next)
    onQueryChange?.(next)
  }
  const refresh = () => {
    reload()
    onRefresh?.()
  }
  const reset = () => {
    setTerm('')
    setHidden([])
    change({ keyword: '', page: 1, pageSize, sort: null, filters: {} })
  }
  useImperativeHandle(actionRef, () => ({ reload: refresh, reset }))
  const available = useMemo(() => columns.filter((c) => !c.hidden), [columns])
  const visible = useMemo(() => available.filter((c) => !hidden.includes(c.key)), [available, hidden])
  return (
    <section className={cx('lg-pro-table lg-base', className)} style={style}>
      <header className="lg-pro-tools">
        {title && <strong>{title}</strong>}
        {search && (
          <form
            className="lg-flexrow"
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              change({ keyword: term, page: 1 })
            }}
          >
            <GlassInput
              value={term}
              type="search"
              clearable
              aria-label={m.search}
              placeholder={m.search}
              onChange={(e) => {
                setTerm(e.target.value)
                if (!e.target.value && query.keyword) change({ keyword: '', page: 1 })
              }}
            />
            <GlassButton iconOnly type="submit" aria-label={m.search} variant="tinted">
              <Search size={17} />
            </GlassButton>
          </form>
        )}
        <div className="lg-inline">
          {toolbar}
          {(request || onRefresh) && (
            <GlassButton iconOnly aria-label={m.refresh} onClick={refresh} loading={loading}>
              <RefreshCw size={16} />
            </GlassButton>
          )}
          <GlassPopover
            title={m.columns}
            content={
              <div className="lg-table__filters">
                {available.map((c) => (
                  <GlassCheckbox
                    key={c.key}
                    checked={!hidden.includes(c.key)}
                    disabled={visible.length === 1 && visible[0] === c}
                    onChange={(show) =>
                      setHidden((list) => (show ? list.filter((k) => k !== c.key) : [...list, c.key]))
                    }
                  >
                    {c.title}
                  </GlassCheckbox>
                ))}
                <GlassButton size="sm" onClick={() => setHidden([])}>
                  {m.reset}
                </GlassButton>
              </div>
            }
          >
            <GlassButton iconOnly aria-label={m.columns}>
              <Columns3 size={17} />
            </GlassButton>
          </GlassPopover>
        </div>
      </header>
      {error && (
        <div className="lg-error" role="alert">
          {error.message}{' '}
          <button className="lg-plain" type="button" onClick={refresh}>
            {m.retry}
          </button>
        </div>
      )}
      <GlassTable
        {...rest}
        columns={visible}
        data={records}
        manual={!!request}
        sort={query.sort}
        filters={query.filters}
        loading={busy || loading}
        pagination={{
          current: query.page,
          pageSize: query.pageSize,
          total,
          showTotal: true,
          pageSizes: [...new Set([query.pageSize, ...pageSizes])].sort((a, b) => a - b),
        }}
        onChange={change}
      />
    </section>
  )
}

export interface GlassEditableColumn<T> extends GlassTableColumn<T> {
  editable?: boolean
  editor?: (value: unknown, setValue: (value: unknown) => void, draft: T) => ReactNode
  validate?: (value: unknown, draft: T) => string | undefined | Promise<string | undefined>
}
export interface GlassEditableTableProps<T> {
  columns: GlassEditableColumn<T>[]
  rowKey: keyof T | ((record: T) => string | number)
  data: readonly T[]
  onSave?: (next: T, original: T) => void | Promise<void>
  onChange?: (records: T[]) => void
  className?: string
  style?: CSSProperties
  canEdit?: (row: T) => boolean
}

export function GlassEditableTable<T extends object>({
  columns,
  rowKey,
  data,
  onSave,
  onChange,
  className,
  style,
  canEdit,
}: GlassEditableTableProps<T>) {
  const m = useGlassMessages()
  const [edit, setEdit] = useState<{ key: string | number; draft: T; source: T } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const latest = useRef(data)
  latest.current = data
  const key = (row: T) => (typeof rowKey === 'function' ? rowKey(row) : (row[rowKey] as string | number))
  const editing = edit && data.some((item) => key(item) === edit.key) ? edit : null
  useEffect(() => {
    if (!editing && edit) setEdit(null)
  }, [editing, edit])
  const save = async () => {
    if (!editing || busy) return
    setBusy(true)
    try {
      for (const col of columns) {
        if (col.editable === false || !col.validate) continue
        const msg = await col.validate(editing.draft[(col.dataIndex ?? col.key) as keyof T], editing.draft)
        if (msg) {
          setError(msg)
          return
        }
      }
      await onSave?.(editing.draft, editing.source)
      onChange?.(latest.current.map((row) => (key(row) === editing.key ? editing.draft : row)))
      setEdit(null)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }
  const editable: GlassTableColumn<T>[] = columns.map((col) => {
    const prop = (col.dataIndex ?? col.key) as keyof T
    if (col.editable === false) return col
    return {
      ...col,
      render: (row: T, index: number) => {
        if (!editing || editing.key !== key(row))
          return col.render ? col.render(row, index) : (row[prop] as ReactNode)
        const setValue = (v: unknown) => {
          setError('')
          setEdit({ ...editing, draft: { ...editing.draft, [prop]: v } })
        }
        const value = editing.draft[prop]
        if (col.editor) return col.editor(value, setValue, editing.draft)
        const label = typeof col.title === 'string' ? col.title : col.key
        if (typeof editing.source[prop] === 'number')
          return (
            <GlassInputNumber
              aria-label={label}
              value={typeof value === 'number' ? value : null}
              onChange={setValue}
              disabled={busy}
              controls={false}
            />
          )
        return (
          <GlassInput
            aria-label={label}
            value={String(value ?? '')}
            onChange={(e) => setValue(e.target.value)}
            disabled={busy}
          />
        )
      },
    }
  })
  editable.push({
    key: '__actions',
    title: m.action,
    render: (row) =>
      editing?.key === key(row) ? (
        <div className="lg-inline">
          <GlassButton size="sm" variant="tinted" loading={busy} onClick={save}>
            {m.save}
          </GlassButton>
          <GlassButton
            size="sm"
            disabled={busy}
            onClick={() => {
              setEdit(null)
              setError('')
            }}
          >
            {m.cancel}
          </GlassButton>
        </div>
      ) : (
        <GlassButton
          size="sm"
          disabled={!!editing || canEdit?.(row) === false}
          onClick={() => {
            setEdit({ key: key(row), source: row, draft: { ...row } })
            setError('')
          }}
        >
          {m.edit}
        </GlassButton>
      ),
  })
  return (
    <div
      className={cx('lg-editable lg-base', className)}
      style={style}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing || !editing || busy || e.defaultPrevented) return
        if (e.key === 'Escape') {
          e.preventDefault()
          setEdit(null)
          setError('')
        }
        if (e.key === 'Enter' && (e.target as HTMLElement).matches('input')) {
          e.preventDefault()
          void save()
        }
      }}
    >
      <GlassTable columns={editable} data={data} rowKey={rowKey} />
      {error && (
        <div className="lg-error" role="alert">
          {error}
        </div>
      )}
    </div>
  )
}
