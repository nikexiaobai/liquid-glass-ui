import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { GlassEmpty } from '../display/GlassEmpty'
import { GlassDescriptions, type GlassDescriptionsProps } from '../display/Details'
import { GlassButton } from '../GlassButton'
import { GlassInput } from '../GlassInput'
import { GlassCard } from '../GlassCard'
import { GlassCheckbox } from '../form/GlassCheckbox'
import { GlassPagination } from '../navigation/GlassPagination'
import { GlassSpinner } from '../feedback/GlassSpinner'
import { useControllableState } from '../../hooks/useControllableState'
import { useGlassMessages } from '../../locale/LocaleProvider'
import { cx } from '../../lib/utils'
import { useCollection, useRequest, type GlassRequest } from './data'

export interface GlassProDescriptionField<T> {
  key: string
  label: ReactNode
  dataIndex?: keyof T
  render?: (row: T) => ReactNode
  span?: number
  hidden?: boolean
}
export interface GlassProDescriptionsProps<T> extends Omit<GlassDescriptionsProps, 'items'> {
  fields: GlassProDescriptionField<T>[]
  data?: T
  request?: (signal: AbortSignal) => Promise<T>
  requestKey?: string | number
  empty?: ReactNode
  loading?: boolean
}
export function GlassProDescriptions<T>({
  fields,
  data,
  request,
  requestKey,
  empty,
  loading,
  extra,
  ...rest
}: GlassProDescriptionsProps<T>) {
  const m = useGlassMessages()
  const fetcher = useMemo(
    () => (request ? (_: null, signal: AbortSignal) => request(signal) : undefined),
    [request],
  )
  const remote = useRequest(fetcher, null, requestKey)
  const record = request ? remote.result : data
  if (loading || remote.loading) return <GlassSpinner />
  if (remote.error)
    return (
      <div role="alert" className="lg-error">
        {remote.error.message} <GlassButton onClick={remote.reload}>{m.retry}</GlassButton>
      </div>
    )
  if (record == null) return <>{empty ?? <GlassEmpty compact />}</>
  return (
    <GlassDescriptions
      {...rest}
      extra={
        <div className="lg-inline">
          {extra}
          {request && (
            <GlassButton aria-label={m.refresh} size="sm" iconOnly onClick={remote.reload}>
              <RefreshCw size={14} />
            </GlassButton>
          )}
        </div>
      }
      items={fields
        .filter((f) => !f.hidden)
        .map((f) => ({
          key: f.key,
          label: f.label,
          span: f.span,
          children: f.render
            ? f.render(record)
            : ((record[(f.dataIndex ?? f.key) as keyof T] as ReactNode) ?? '—'),
        }))}
    />
  )
}

export interface GlassProListProps<T> {
  data?: readonly T[]
  request?: GlassRequest<T>
  requestKey?: string | number
  rowKey: keyof T | ((record: T) => string | number)
  title?: ReactNode
  renderItem: (record: T, index: number) => ReactNode
  actions?: (record: T) => ReactNode
  selectable?: boolean
  selectedKeys?: (string | number)[]
  defaultSelectedKeys?: (string | number)[]
  onSelectionChange?: (keys: (string | number)[]) => void
  pageSize?: number
  search?: boolean
  searchText?: (record: T) => string
  toolbar?: ReactNode
  className?: string
  style?: CSSProperties
}
export function GlassProList<T>({
  data,
  request,
  requestKey,
  rowKey,
  title,
  renderItem,
  actions,
  selectable,
  selectedKeys,
  defaultSelectedKeys = [],
  onSelectionChange,
  pageSize = 5,
  search = true,
  searchText,
  toolbar,
  className,
  style,
}: GlassProListProps<T>) {
  const m = useGlassMessages()
  const [term, setTerm] = useState('')
  const { query, setQuery, records, total, loading, error, reload } = useCollection({
    data,
    request,
    requestKey,
    pageSize: Math.max(1, pageSize),
    searchText,
  })
  const [selected, select] = useControllableState(selectedKeys, defaultSelectedKeys, onSelectionChange)
  const page = Math.max(1, Math.min(query.page, Math.ceil(total / query.pageSize)))
  const start = (page - 1) * query.pageSize
  const rows = request ? records : records.slice(start, start + query.pageSize)
  return (
    <GlassCard flatChildren className={cx('lg-pro-list lg-base', className)} style={style} aria-busy={loading}>
      <header className="lg-pro-tools">
        {title && <strong>{title}</strong>}
        {search && (
          <form
            className="lg-flexrow"
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              setQuery({ ...query, page: 1, keyword: term })
            }}
          >
            <GlassInput
              type="search"
              aria-label={m.search}
              value={term}
              clearable
              placeholder={m.search}
              onChange={(e) => {
                setTerm(e.target.value)
                if (!e.target.value && query.keyword) setQuery({ ...query, page: 1, keyword: '' })
              }}
            />
            <GlassButton iconOnly type="submit" aria-label={m.search}>
              <Search size={16} />
            </GlassButton>
          </form>
        )}
        {toolbar}
        {request && (
          <GlassButton aria-label={m.refresh} iconOnly size="sm" onClick={reload}>
            <RefreshCw size={16} />
          </GlassButton>
        )}
      </header>
      {selectable && selected.length > 0 && (
        <div className="lg-inline">
          {m.selected} {selected.length}
          <button type="button" className="lg-plain" onClick={() => select([])}>
            {m.clear}
          </button>
        </div>
      )}
      {loading ? (
        <GlassSpinner />
      ) : error ? (
        <div role="alert" className="lg-error">
          {error.message}
          <button type="button" className="lg-plain" onClick={reload}>
            {m.retry}
          </button>
        </div>
      ) : !rows.length ? (
        <GlassEmpty compact />
      ) : (
        <ul>
          {rows.map((row, i) => {
            const key = typeof rowKey === 'function' ? rowKey(row) : (row[rowKey] as string | number)
            return (
              <li key={key} className="lg-flexrow">
                {selectable && (
                  <GlassCheckbox
                    aria-label={m.selectRow + ' ' + key}
                    checked={selected.includes(key)}
                    onChange={(on) => select(on ? [...selected, key] : selected.filter((k) => k !== key))}
                  />
                )}
                <div className="lg-grow">{renderItem(row, start + i)}</div>
                {actions?.(row)}
              </li>
            )
          })}
        </ul>
      )}
      {total > query.pageSize && (
        <GlassPagination
          current={page}
          total={total}
          pageSize={query.pageSize}
          onChange={(page) => setQuery({ ...query, page })}
        />
      )}
    </GlassCard>
  )
}
