import { Fragment, memo, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight, ListFilter } from 'lucide-react'
import { GlassSurface } from '../GlassSurface'
import { GlassEmpty } from './GlassEmpty'
import { GlassCheckbox } from '../form/GlassCheckbox'
import { GlassPopover } from '../feedback/GlassPopover'
import { GlassPagination } from '../navigation/GlassPagination'
import { GlassSpinner } from '../feedback/GlassSpinner'
import { useGlassLocale, useGlassMessages } from '../../locale/LocaleProvider'
import { useControllableState } from '../../hooks/useControllableState'
import { useVirtualWindow } from '../../hooks/useVirtualWindow'
import { useBrowserLayoutEffect } from '../../hooks/environment'
import { cx } from '../../lib/utils'

type RowId = string | number
export type GlassTableSort = { key: string; order: 'asc' | 'desc' } | null
export type GlassTableFilters = Record<string, string[]>
export interface GlassTableColumn<T> {
  key: string
  title: ReactNode
  /** Field to read from each row. Defaults to key. */
  dataIndex?: keyof T
  render?: (row: T, index: number) => ReactNode
  align?: 'left' | 'center' | 'right'
  width?: number | string
  sorter?: boolean | ((a: T, b: T) => number)
  filters?: { label: ReactNode; value: string }[]
  onFilter?: (value: string, row: T) => boolean
  ellipsis?: boolean
  fixed?: 'left' | 'right'
  hidden?: boolean
}
export interface GlassTableSelection<T> {
  type?: 'checkbox' | 'radio'
  selectedRowKeys?: RowId[]
  defaultSelectedRowKeys?: RowId[]
  onChange?: (keys: RowId[], rows: T[]) => void
  disabled?: (row: T) => boolean
}
export interface GlassTablePagination {
  pageSize?: number
  current?: number
  defaultCurrent?: number
  total?: number
  onChange?: (page: number, pageSize: number) => void
  showTotal?: boolean
  pageSizes?: number[]
}
export interface GlassTableProps<T> {
  columns: GlassTableColumn<T>[]
  data: readonly T[]
  rowKey: keyof T | ((row: T) => RowId)
  caption?: ReactNode
  empty?: ReactNode
  maxHeight?: number | string
  loading?: boolean
  /** Use the caller's own sort, filter and pagination pipeline. */
  manual?: boolean
  sort?: GlassTableSort
  defaultSort?: GlassTableSort
  filters?: GlassTableFilters
  defaultFilters?: GlassTableFilters
  onChange?: (state: { sort: GlassTableSort; filters: GlassTableFilters; page: number; pageSize: number }) => void
  pagination?: false | GlassTablePagination
  rowSelection?: GlassTableSelection<T>
  expandedRowRender?: (row: T) => ReactNode
  expandedRowKeys?: RowId[]
  onExpandedRowsChange?: (keys: RowId[]) => void
  onRowClick?: (row: T, index: number) => void
  summary?: (rows: readonly T[]) => ReactNode
  /** Fixed row height for long tables. Expansion uses the full row list. */
  virtual?: boolean
  rowHeight?: number
  bordered?: boolean
  striped?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
  style?: CSSProperties
}
const cellStyle = <T,>(c: GlassTableColumn<T>, index: number, header = false): CSSProperties => ({
  textAlign: c.align,
  width: c.width,
  ...(c.fixed
    ? {
        position: 'sticky',
        [c.fixed]: 'var(--lg-fixed-' + index + ', 0px)',
        zIndex: header ? 4 : 1,
        background: 'var(--lg-sheet)',
      }
    : {}),
})

const cell = <T,>(column: GlassTableColumn<T>, row: T) => row[(column.dataIndex ?? column.key) as keyof T]
// Window changes must not re-run expensive render callbacks on rows that
// remain visible. A new record, column definition or sorted index is significant.
function Cells<T>({
  columns,
  row,
  rowIndex,
  height,
}: {
  columns: GlassTableColumn<T>[]
  row: T
  rowIndex: number
  height?: number
}) {
  return (
    <>
      {columns.map((c, index) => (
        <td key={c.key} style={cellStyle(c, index)}>
          <div
            className={cx(c.ellipsis && 'lg-truncate')}
            style={height !== undefined ? { maxHeight: Math.max(1, height - 1), overflow: 'hidden' } : undefined}
          >
            {c.render ? c.render(row, rowIndex) : (cell(c, row) as ReactNode)}
          </div>
        </td>
      ))}
    </>
  )
}
const MemoCells = memo(Cells) as typeof Cells

export function GlassTable<T>({
  columns,
  data,
  rowKey,
  caption,
  empty,
  maxHeight,
  loading,
  manual,
  sort,
  defaultSort = null,
  filters,
  defaultFilters = {},
  onChange,
  pagination = false,
  rowSelection,
  expandedRowRender,
  expandedRowKeys,
  onExpandedRowsChange,
  onRowClick,
  summary,
  virtual = false,
  rowHeight = 48,
  bordered,
  striped,
  size = 'md',
  className,
  style,
}: GlassTableProps<T>) {
  const m = useGlassMessages()
  const locale = useGlassLocale()
  const pg = pagination || undefined
  const [order, setOrder] = useControllableState<GlassTableSort>(sort, defaultSort)
  const [query, setQuery] = useControllableState<GlassTableFilters>(filters, defaultFilters)
  const [page, setPage] = useControllableState(pg?.current, pg?.defaultCurrent ?? 1)
  const [perPage, setPerPage] = useState(pg?.pageSize ?? 10)
  useEffect(() => {
    if (pg?.pageSize) setPerPage(pg.pageSize)
  }, [pg?.pageSize])
  const pageSize = Math.max(1, Math.floor(perPage))
  const [selected, setSelected] = useControllableState<RowId[]>(
    rowSelection?.selectedRowKeys,
    rowSelection?.defaultSelectedRowKeys ?? [],
  )
  const [expanded, setExpanded] = useControllableState<RowId[]>(expandedRowKeys, [], onExpandedRowsChange)
  const visible = useMemo(() => columns.filter((c) => !c.hidden), [columns])
  const keyOf = (row: T) => (typeof rowKey === 'function' ? rowKey(row) : (row[rowKey] as RowId))
  const rows = useMemo(() => {
    if (manual) return data
    const filtered = columns.filter((c) => query[c.key]?.length)
    const result = filtered.length
      ? data.filter((row) =>
          filtered.every((c) =>
            query[c.key].some((v) => (c.onFilter ? c.onFilter(v, row) : String(cell(c, row)) === v)),
          ),
        )
      : data
    const col = columns.find((c) => c.key === order?.key)
    if (!order || !col?.sorter) return result
    const collator = new Intl.Collator(locale.code, { numeric: true, sensitivity: 'base' })
    const compare =
      typeof col.sorter === 'function'
        ? col.sorter
        : (a: T, b: T) => {
            const x = cell(col, a),
              y = cell(col, b)
            return typeof x === 'number' && typeof y === 'number'
              ? x - y
              : collator.compare(String(x ?? ''), String(y ?? ''))
          }
    return [...result].sort((a, b) => (order.order === 'asc' ? 1 : -1) * compare(a, b))
  }, [manual, data, columns, order, query, locale.code])
  const total = manual && pg?.total != null ? pg.total : rows.length
  const current = Math.max(1, Math.min(page, Math.ceil(total / pageSize)))
  const offset = pg && !manual ? (current - 1) * pageSize : 0
  const paged = !!pg && !manual
  const pageRows = useMemo(
    () => (paged ? rows.slice(offset, offset + pageSize) : rows),
    [rows, paged, offset, pageSize],
  )
  const windowed = virtual && !expandedRowRender
  const [measured, setMeasured] = useState(400)
  const [scrollable, setScrollable] = useState(false)
  const h = typeof maxHeight === 'number' ? maxHeight : typeof maxHeight === 'string' ? measured : 400
  const {
    viewport,
    start,
    end,
    before,
    after,
    onScroll,
    row: height,
  } = useVirtualWindow(pageRows.length, h, rowHeight, 8, windowed)
  useBrowserLayoutEffect(() => {
    const node = viewport.current
    if (!node) return
    const measure = () => {
      if (windowed && typeof maxHeight === 'string' && node.clientHeight > 0) setMeasured(node.clientHeight)
      setScrollable(node.scrollHeight > node.clientHeight || node.scrollWidth > node.clientWidth)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    if (node.firstElementChild) observer.observe(node.firstElementChild)
    return () => observer.disconnect()
  }, [maxHeight, windowed])
  const header = useRef<HTMLTableRowElement>(null)
  const extra = Number(!!rowSelection) + Number(!!expandedRowRender)
  // Use the actual column widths, including flexible and percentage widths.
  // CSS variables keep the offsets in sync for new rows as the window moves.
  useBrowserLayoutEffect(() => {
    const tr = header.current
    const table = tr?.closest('table')
    if (!tr || !table || !visible.some((c) => c.fixed)) return
    const cells = Array.from(tr.cells).slice(extra)
    const measure = () => {
      const widths = cells.map((el) => el.getBoundingClientRect().width)
      for (const side of ['left', 'right'] as const) {
        let offset = 0
        for (let index = 0; index < visible.length; index++) {
          const i = side === 'left' ? index : visible.length - 1 - index
          if (visible[i].fixed !== side) continue
          table.style.setProperty('--lg-fixed-' + i, offset + 'px')
          offset += widths[i]
        }
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    cells.forEach((cell) => observer.observe(cell))
    return () => observer.disconnect()
  }, [visible, extra])
  const selectedSet = useMemo(() => new Set(selected), [selected])
  const selectable = useMemo(
    () => (rowSelection ? pageRows.filter((r) => !rowSelection.disabled?.(r)).map(keyOf) : []),
    [pageRows, rowSelection, rowKey],
  )
  const checked = useMemo(
    () => (selectedSet.size ? selectable.reduce<number>((n, k) => n + Number(selectedSet.has(k)), 0) : 0),
    [selectable, selectedSet],
  )
  const colSpan = visible.length + extra
  const updateSelection = (ids: RowId[]) => {
    setSelected(ids)
    if (rowSelection?.onChange) {
      const included = new Set(ids)
      rowSelection.onChange(
        ids,
        data.filter((r) => included.has(keyOf(r))),
      )
    }
  }
  const change = (p = current, s = order, f = query, n = pageSize) => {
    if (s !== order) setOrder(s)
    if (f !== query) setQuery(f)
    if (page !== p || n !== pageSize) {
      setPage(p)
      setPerPage(n)
      pg?.onChange?.(p, n)
    }
    onChange?.({ sort: s, filters: f, page: p, pageSize: n })
    if (viewport.current) viewport.current.scrollTop = 0
  }
  const cycle = (key: string) =>
    change(1, order?.key !== key ? { key, order: 'asc' } : order.order === 'asc' ? { key, order: 'desc' } : null)
  const setFilter = (key: string, value: string, active: boolean) => {
    const old = query[key] ?? []
    change(1, order, { ...query, [key]: active ? [...old, value] : old.filter((v) => v !== value) })
  }
  const spacer = (pixels: number) =>
    pixels > 0 ? (
      <tr aria-hidden="true">
        <td style={{ height: pixels, padding: 0, border: 0 }} colSpan={colSpan} />
      </tr>
    ) : null
  return (
    <GlassSurface
      radius={22}
      blur={14}
      refraction={28}
      className={cx(
        'lg-table',
        `lg-table--${size}`,
        striped && 'lg-table--striped',
        bordered && 'lg-table--bordered',
        windowed && 'lg-table--virtual',
        className,
      )}
      aria-busy={loading || undefined}
      style={style}
    >
      <div
        className="lg-table__scroll"
        tabIndex={scrollable ? 0 : undefined}
        ref={viewport}
        style={{ maxHeight: maxHeight ?? (windowed ? 400 : undefined) }}
        onScroll={onScroll}
      >
        <table aria-rowcount={windowed ? pageRows.length + 1 : undefined}>
          {caption && <caption>{caption}</caption>}
          <thead>
            <tr ref={header}>
              {rowSelection && (
                <th scope="col" className="lg-table__aux">
                  {rowSelection.type !== 'radio' && (
                    <GlassCheckbox
                      aria-label={m.selectAll}
                      disabled={!selectable.length}
                      checked={!!checked && checked === selectable.length}
                      indeterminate={checked > 0 && checked < selectable.length}
                      onChange={(active) => {
                        const set = new Set(selected)
                        for (const id of selectable) {
                          if (active) set.add(id)
                          else set.delete(id)
                        }
                        updateSelection([...set])
                      }}
                    />
                  )}
                </th>
              )}
              {expandedRowRender && <th className="lg-table__aux" scope="col" aria-label={m.expand} />}
              {visible.map((c, index) => {
                const sorted = order?.key === c.key ? order.order : undefined
                return (
                  <th
                    key={c.key}
                    scope="col"
                    style={cellStyle(c, index, true)}
                    aria-sort={
                      c.sorter ? (sorted === 'asc' ? 'ascending' : sorted ? 'descending' : 'none') : undefined
                    }
                  >
                    {c.sorter ? (
                      <button type="button" className="lg-plain lg-table__sort" onClick={() => cycle(c.key)}>
                        {c.title}
                        {sorted === 'desc' ? (
                          <ArrowDown size={14} />
                        ) : sorted ? (
                          <ArrowUp size={14} />
                        ) : (
                          <ArrowUpDown size={14} />
                        )}
                      </button>
                    ) : (
                      c.title
                    )}
                    {c.filters && (
                      <GlassPopover
                        placement="bottom"
                        content={
                          <div className="lg-table__filters">
                            {c.filters.map((option) => (
                              <GlassCheckbox
                                key={option.value}
                                checked={query[c.key]?.includes(option.value) ?? false}
                                onChange={(active) => setFilter(c.key, option.value, active)}
                              >
                                {option.label}
                              </GlassCheckbox>
                            ))}
                            <button
                              type="button"
                              className="lg-plain"
                              onClick={() => change(1, order, { ...query, [c.key]: [] })}
                            >
                              {m.reset}
                            </button>
                          </div>
                        }
                      >
                        <button
                          type="button"
                          className="lg-plain"
                          aria-label={m.filter + ' ' + (typeof c.title === 'string' ? c.title : c.key)}
                          style={{ color: query[c.key]?.length ? 'var(--lg-accent)' : undefined }}
                        >
                          <ListFilter size={15} />
                        </button>
                      </GlassPopover>
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {!pageRows.length ? (
              <tr>
                <td colSpan={colSpan}>{empty ?? <GlassEmpty compact />}</td>
              </tr>
            ) : (
              <>
                {spacer(before)}
                {pageRows.slice(start, end).map((row, i) => {
                  const key = keyOf(row)
                  const idx = i + start
                  const chosen = selectedSet.has(key)
                  const isOpen = expanded.includes(key)
                  return (
                    <Fragment key={key}>
                      <tr
                        aria-rowindex={windowed ? idx + 2 : undefined}
                        data-selected={chosen || undefined}
                        data-odd={idx % 2 === 1 || undefined}
                        style={{
                          height: windowed ? height : undefined,
                          cursor: onRowClick ? 'pointer' : undefined,
                        }}
                        onClick={(e) => {
                          if (!(e.target as Element).closest('button,input,select,label,a,textarea'))
                            onRowClick?.(row, offset + idx)
                        }}
                      >
                        {rowSelection && (
                          <td className="lg-table__aux">
                            {rowSelection.type === 'radio' ? (
                              <input
                                type="radio"
                                aria-label={m.selectRow + ' ' + key}
                                checked={chosen}
                                disabled={rowSelection.disabled?.(row)}
                                onChange={() => updateSelection([key])}
                              />
                            ) : (
                              <GlassCheckbox
                                aria-label={m.selectRow + ' ' + key}
                                checked={chosen}
                                disabled={rowSelection.disabled?.(row)}
                                onChange={(active) =>
                                  updateSelection(active ? [...selected, key] : selected.filter((k) => k !== key))
                                }
                              />
                            )}
                          </td>
                        )}
                        {expandedRowRender && (
                          <td className="lg-table__aux">
                            <button
                              type="button"
                              className="lg-plain"
                              aria-expanded={isOpen}
                              aria-label={(isOpen ? m.collapse : m.expand) + ' ' + key}
                              onClick={() =>
                                setExpanded(isOpen ? expanded.filter((k) => k !== key) : [...expanded, key])
                              }
                            >
                              {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </button>
                          </td>
                        )}
                        <MemoCells
                          row={row}
                          rowIndex={offset + idx}
                          columns={visible}
                          height={windowed ? height : undefined}
                        />
                      </tr>
                      {expandedRowRender && isOpen && (
                        <tr>
                          <td colSpan={colSpan}>{expandedRowRender(row)}</td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
                {spacer(after)}
              </>
            )}
          </tbody>
          {summary && (
            <tfoot>
              <tr>
                <td colSpan={colSpan}>{summary(pageRows)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {pg && (
        <div className="lg-table__footer">
          <GlassPagination
            total={total}
            current={current}
            pageSize={pageSize}
            onChange={(p) => change(p)}
            showTotal={pg.showTotal}
            siblings={0}
          />
          {pg.pageSizes && (
            <select
              className="lg-text-control"
              aria-label={m.rows}
              value={pageSize}
              onChange={(e) => change(1, order, query, Number(e.currentTarget.value))}
            >
              {pg.pageSizes.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          )}
        </div>
      )}
      {loading && (
        <div className="lg-table__loading">
          <GlassSpinner size={32} />
        </div>
      )}
    </GlassSurface>
  )
}
