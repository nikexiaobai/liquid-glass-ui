import { useBrowserLayoutEffect } from '../../hooks/environment'
import {
  Fragment,
  useId,
  useMemo,
  useRef,
  useState,
  type AriaAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronRight, Minus, Search, X } from 'lucide-react'
import { useDisabled, useGlassConfig } from '../../config/GlassConfigProvider'
import { useControllableState } from '../../hooks/useControllableState'
import { useVirtualWindow } from '../../hooks/useVirtualWindow'
import { cx } from '../../lib/utils'
import { useGlassMessages } from '../../locale/LocaleProvider'
import { GlassSurface } from '../GlassSurface'
import { GlassCheckbox } from './GlassCheckbox'
import { PickerShell, type PickerProps } from './PickerShell'
import {
  indexTree,
  locked,
  resolvePath,
  searchPaths,
  searchText,
  toggleCheck,
  treeChecks,
  treeRows,
  type GlassCascaderOption,
  type GlassTreeNode,
  type TreeIndex,
  type TreeRow,
} from './hierarchy-model'

export type { GlassCascaderOption, GlassTreeNode } from './hierarchy-model'

const NONE: string[] = []

function toggle(keys: readonly string[], key: string) {
  return keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]
}

function Mark({ on, mixed, disabled }: { on: boolean; mixed?: boolean; disabled?: boolean }) {
  return (
    <span aria-hidden="true" className={cx('lg-hier__mark', (on || mixed) && 'is-on', disabled && 'is-locked')}>
      {mixed ? <Minus size={13} strokeWidth={3} /> : on && <Check size={13} strokeWidth={3} />}
    </span>
  )
}

interface SearchProps {
  query: string
  change: (query: string) => void
  controls: string
  disabled?: boolean
  autoFocus?: boolean
  label?: string
  submit?: () => void
}

function SearchField({ query, change, controls, disabled, autoFocus, label, submit }: SearchProps) {
  const m = useGlassMessages()
  const field = useRef<HTMLInputElement>(null)
  return (
    <div className="lg-hier__search">
      <Search aria-hidden="true" size={15} />
      <input
        ref={field}
        role="searchbox"
        className="lg-bare lg-grow"
        value={query}
        disabled={disabled}
        data-lg-autofocus={autoFocus || undefined}
        aria-label={label ?? m.search}
        aria-controls={controls}
        placeholder={m.search}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            document.getElementById(controls)?.focus({ preventScroll: true })
          } else if (e.key === 'Enter') {
            e.preventDefault()
            submit?.()
          }
        }}
      />
      {query && !disabled && (
        <button
          type="button"
          className="lg-icon-btn"
          aria-label={m.clear}
          onClick={() => {
            change('')
            field.current?.focus()
          }}
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}

interface ChoiceListProps<T> {
  id: string
  rows: readonly T[]
  initial?: string
  role?: 'tree' | 'listbox'
  aria: AriaAttributes
  disabled?: boolean
  autoFocus?: boolean
  height: number
  rowHeight?: number
  virtual?: boolean
  render: (row: T) => HTMLAttributes<HTMLDivElement>
  choose: (row: T, key: 'Enter' | ' ') => void
  navigate?: (row: T, key: string, move: (key: string) => void) => void
  selectAll?: () => void
}

// Keep focus on a stable container even when virtualization unmounts a row.
function ChoiceList<T extends { key: string; disabled?: boolean }>({
  id,
  rows,
  initial,
  role = 'listbox',
  aria,
  disabled,
  autoFocus,
  height,
  rowHeight = 36,
  virtual,
  render,
  choose,
  navigate,
  selectAll,
}: ChoiceListProps<T>) {
  const m = useGlassMessages()
  const [cursor, setCursor] = useState<string>()
  const positions = useMemo(() => {
    const map = new Map<string, number>()
    rows.forEach((row, i) => {
      if (!row.disabled) map.set(row.key, i)
    })
    return map
  }, [rows])
  const active =
    (cursor !== undefined ? positions.get(cursor) : undefined) ??
    (initial !== undefined ? positions.get(initial) : undefined) ??
    positions.values().next().value ??
    -1
  const { viewport, start, end, before, after, scrollTo, onScroll } = useVirtualWindow(
    rows.length,
    height,
    rowHeight,
    4,
    virtual ?? rows.length > 100,
  )
  useBrowserLayoutEffect(() => {
    scrollTo(Math.max(0, active))
  }, [active, scrollTo])
  function keyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (disabled || active < 0 || e.nativeEvent.isComposing) return
    if (selectAll && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault()
      selectAll()
      return
    }
    if (e.altKey || e.metaKey || e.ctrlKey) return
    const key = e.key
    const row = rows[active]
    if (key === 'Enter' || key === ' ') {
      e.preventDefault()
      choose(row, key)
    } else if (navigate && (key === 'ArrowLeft' || key === 'ArrowRight')) {
      e.preventDefault()
      navigate(row, key, setCursor)
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'].includes(key)) {
      e.preventDefault()
      const step = key === 'Home' || key === 'ArrowDown' || key === 'PageDown' ? 1 : -1
      const distance = key.startsWith('Page')
        ? Math.max(1, Math.floor(e.currentTarget.clientHeight / rowHeight))
        : 1
      let i =
        key === 'Home'
          ? 0
          : key === 'End'
            ? rows.length - 1
            : Math.max(0, Math.min(rows.length - 1, active + distance * step))
      while (rows[i]?.disabled) i += step
      if (rows[i]) {
        setCursor(rows[i].key)
        scrollTo(i)
      }
    }
  }
  return (
    <>
      <div
        id={id}
        ref={viewport}
        role={role}
        {...aria}
        aria-disabled={disabled || undefined}
        data-lg-autofocus={autoFocus || undefined}
        tabIndex={disabled ? -1 : 0}
        aria-activedescendant={active >= start && active < end ? id + '-' + active : undefined}
        className="lg-hier__list"
        style={{ maxHeight: 'min(' + height + 'px, var(--lg-hier-limit, 100000px))' }}
        onScroll={onScroll}
        onFocus={() => {
          if (active >= 0) scrollTo(active)
        }}
        onKeyDown={keyDown}
      >
        {before > 0 && <div role="presentation" style={{ height: before }} />}
        {rows.slice(start, end).map((row, offset) => {
          const i = start + offset
          const props = render(row)
          return (
            <div
              key={row.key}
              id={id + '-' + i}
              role={role === 'tree' ? 'treeitem' : 'option'}
              aria-disabled={row.disabled || undefined}
              aria-posinset={i + 1}
              aria-setsize={rows.length}
              {...props}
              className={cx('lg-hier__row', i === active && 'is-current', props.className)}
              style={{ height: rowHeight, ...props.style }}
              onClick={(e) => {
                if (disabled || row.disabled) return
                setCursor(row.key)
                viewport.current?.focus({ preventScroll: true })
                props.onClick?.(e)
                if (!e.defaultPrevented) choose(row, 'Enter')
              }}
            />
          )
        })}
        {after > 0 && <div role="presentation" style={{ height: after }} />}
      </div>
      {!rows.length && (
        <div className="lg-hier__empty lg-muted" role="status">
          {m.empty}
        </div>
      )}
    </>
  )
}

interface TreeOptions {
  /** Keys must be unique throughout the hierarchy. */
  treeData: readonly GlassTreeNode[]
  expandedKeys?: string[]
  defaultExpandedKeys?: string[]
  defaultExpandAll?: boolean
  onExpand?: (keys: string[], node: GlassTreeNode) => void
  searchable?: boolean
  searchValue?: string
  defaultSearchValue?: string
  onSearch?: (query: string) => void
  filterTreeNode?: (query: string, node: GlassTreeNode) => boolean
  /** Maximum list height in pixels. */
  height?: number
  /** Window the visible rows. Automatic above 100 rows. */
  virtual?: boolean
}

export interface GlassTreeCheckInfo {
  node: GlassTreeNode
  checked: boolean
  halfCheckedKeys: string[]
}

export interface GlassTreeProps extends TreeOptions {
  multiple?: boolean
  selectable?: boolean
  selectedKeys?: string[]
  defaultSelectedKeys?: string[]
  onSelect?: (keys: string[], node: GlassTreeNode) => void
  checkable?: boolean
  /** Check each node independently. By default, enabled parents and children stay in sync. */
  checkStrictly?: boolean
  checkedKeys?: string[]
  defaultCheckedKeys?: string[]
  onCheck?: (keys: string[], info: GlassTreeCheckInfo) => void
  disabled?: boolean
  id?: string
  className?: string
  style?: CSSProperties
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
}

export function GlassTree({ treeData, style, className, ...props }: GlassTreeProps) {
  const index = useMemo(() => indexTree(treeData), [treeData])
  return (
    <GlassSurface className={cx('lg-base lg-tree', className)} style={style} radius={19}>
      <TreeView {...props} index={index} />
    </GlassSurface>
  )
}

interface TreeViewProps extends Omit<GlassTreeProps, 'treeData'> {
  index: TreeIndex
  picker?: boolean
}

function TreeView({
  index,
  picker,
  multiple,
  selectable = true,
  checkable,
  checkStrictly = false,
  selectedKeys,
  defaultSelectedKeys = NONE,
  onSelect,
  checkedKeys,
  defaultCheckedKeys = NONE,
  onCheck,
  expandedKeys,
  defaultExpandedKeys,
  defaultExpandAll,
  onExpand,
  searchable,
  filterTreeNode,
  searchValue,
  defaultSearchValue = '',
  onSearch,
  height = 320,
  virtual,
  id,
  disabled: ownDisabled,
  ...aria
}: TreeViewProps) {
  const m = useGlassMessages()
  const disabled = useDisabled(ownDisabled)
  const rtl = useGlassConfig().direction === 'rtl'
  const listId = useId()
  const [query, search] = useControllableState(searchValue, defaultSearchValue, onSearch)
  const [selected, select] = useControllableState(selectedKeys, defaultSelectedKeys)
  const [checked, check] = useControllableState(checkedKeys, defaultCheckedKeys)
  const [expanded, expand] = useControllableState(
    expandedKeys,
    defaultExpandedKeys ?? (defaultExpandAll ? index.branches : NONE),
  )
  const [folded, fold] = useState<{ query: string; keys: Set<string> }>()
  const rows = useMemo(
    () => treeRows(index, expanded, query, folded?.query === query ? folded.keys : new Set(), filterTreeNode),
    [index, expanded, query, folded, filterTreeNode],
  )
  const marks = useMemo(() => treeChecks(index, checked, checkStrictly), [index, checked, checkStrictly])
  const selection = useMemo(() => new Set(selected), [selected])
  const canChoose = ({ entry: { node } }: TreeRow) =>
    !node.disabled && ((selectable && node.selectable !== false) || (checkable && !node.disableCheckbox))
  const firstMatch = query.trim()
    ? (rows.find((row) => row.match && canChoose(row)) ?? rows.find(canChoose))
    : undefined

  function toggleBranch(row: TreeRow) {
    if (!row.branch) return
    // Searching temporarily reveals matching paths without overwriting normal expansion.
    if (query.trim()) {
      const keys = new Set(folded?.query === query ? folded.keys : undefined)
      if (row.expanded) keys.add(row.key)
      else keys.delete(row.key)
      fold({ query, keys })
      return
    }
    const keys = toggle(expanded, row.key)
    expand(keys)
    onExpand?.(keys, row.entry.node)
  }
  function toggleBox(row: TreeRow) {
    const { entry, key } = row
    if (locked(entry.node)) return
    const next = toggleCheck(index, marks.checked, entry, checkStrictly)
    const keys = [...next.checked]
    check(keys)
    onCheck?.(keys, { node: entry.node, checked: next.checked.has(key), halfCheckedKeys: [...next.half] })
  }
  function choose(row: TreeRow, action: string) {
    const {
      key,
      entry: { node },
    } = row
    if (node.disabled) {
      toggleBranch(row)
    } else if (checkable && (action === ' ' || !selectable || node.selectable === false)) {
      toggleBox(row)
    } else if (selectable && node.selectable !== false) {
      const keys = multiple ? toggle(selected, key) : !picker && selection.has(key) ? [] : [key]
      select(keys)
      onSelect?.(keys, node)
    } else toggleBranch(row)
  }
  return (
    <>
      {searchable && (
        <SearchField
          query={query}
          change={(value) => {
            fold(undefined)
            search(value)
          }}
          controls={id ?? listId}
          disabled={disabled}
          autoFocus={picker}
          submit={() => {
            const row = firstMatch ?? rows.find(canChoose)
            if (row) choose(row, 'Enter')
          }}
        />
      )}
      <ChoiceList
        key={query}
        id={id ?? listId}
        role="tree"
        rows={rows}
        height={height}
        virtual={virtual}
        autoFocus={picker && !searchable}
        disabled={disabled}
        initial={firstMatch?.key ?? selected[0]}
        aria={{
          ...aria,
          'aria-label': aria['aria-label'] ?? m.select,
          'aria-multiselectable': multiple || checkable || undefined,
        }}
        choose={choose}
        navigate={(row, key, move) => {
          if (key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
            if (!row.branch) return
            if (!row.expanded) toggleBranch(row)
            else {
              const child = rows.find((r) => r.entry.parent === row.entry && !r.disabled)
              if (child) move(child.key)
            }
          } else if (row.expanded) toggleBranch(row)
          else if (row.entry.parent) move(row.entry.parent.key)
        }}
        render={(row) => {
          const {
            entry: { node, level },
            key,
            expanded: open,
            branch,
          } = row
          const canSelect = selectable && node.selectable !== false
          const on = marks.checked.has(key)
          const mixed = marks.half.has(key)
          return {
            'aria-expanded': branch ? open : undefined,
            'aria-level': level,
            'aria-posinset': row.position,
            'aria-setsize': row.size,
            'aria-selected': canSelect ? selection.has(key) : undefined,
            'aria-checked': checkable ? (mixed ? 'mixed' : on) : undefined,
            'aria-disabled': node.disabled,
            className: cx('lg-tree__node', row.match && 'is-match'),
            style: { paddingInlineStart: 'min(' + (level - 1) * 19 + 'px, 45%)' },
            onClick: (e) => {
              const tool = (e.target as Element).closest('[data-tree-tool]')?.getAttribute('data-tree-tool')
              if (!tool) return
              e.preventDefault()
              if (tool === 'expand') toggleBranch(row)
              else toggleBox(row)
            },
            children: (
              <>
                <span
                  className="lg-tree__angle"
                  aria-hidden="true"
                  data-tree-tool={branch ? 'expand' : undefined}
                  title={branch ? (open ? m.collapse : m.expand) : undefined}
                >
                  {branch && <ChevronRight size={15} />}
                </span>
                {checkable && (
                  <span className="lg-tree__box" data-tree-tool="check">
                    <Mark on={on} mixed={mixed} disabled={locked(node)} />
                  </span>
                )}
                {picker && multiple && canSelect && <Mark on={selection.has(key)} />}
                {node.icon}
                <span className="lg-hier__label" title={typeof node.title === 'string' ? node.title : undefined}>
                  {node.title}
                </span>
                {picker && !multiple && selection.has(key) && <Check size={15} aria-hidden="true" />}
              </>
            ),
          }
        }}
      />
    </>
  )
}

interface HierarchyPickerProps extends PickerProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  onClear?: () => void
}

function usePicker(
  id: string | undefined,
  open: boolean | undefined,
  defaultOpen: boolean,
  onOpenChange?: (open: boolean) => void,
) {
  const uid = useId()
  const triggerId = id ?? uid
  const [shown, setOpen] = useControllableState(open, defaultOpen, onOpenChange)
  const commit = () => {
    setOpen(false)
    document.getElementById(triggerId)?.focus({ preventScroll: true })
  }
  const describe = (display: ReactNode, describedBy?: string) =>
    display == null
      ? {}
      : {
          display: <span id={uid + '-value'}>{display}</span>,
          'aria-describedby': [describedBy, uid + '-value'].filter(Boolean).join(' '),
        }
  return { shell: { id: triggerId, open: shown, setOpen }, commit, describe }
}

type TreeSelection<M extends boolean> = M extends true ? string[] : string

export interface GlassTreeSelectProps<M extends boolean = false> extends HierarchyPickerProps, TreeOptions {
  /** Multiple selection keeps each node independent. */
  multiple?: M
  value?: TreeSelection<M>
  defaultValue?: TreeSelection<M>
  onChange?: (value: TreeSelection<M>, nodes: GlassTreeNode[]) => void
  maxTagCount?: number
}

export function GlassTreeSelect<M extends boolean = false>({
  treeData,
  multiple,
  value,
  defaultValue,
  onChange,
  maxTagCount = 3,
  searchable = true,
  height = 272,
  onSearch,
  searchValue,
  defaultSearchValue,
  filterTreeNode,
  virtual,
  expandedKeys,
  defaultExpandedKeys,
  defaultExpandAll,
  onExpand,
  open,
  defaultOpen = false,
  onOpenChange,
  onClear,
  ...props
}: GlassTreeSelectProps<M>) {
  const index = useMemo(() => indexTree(treeData), [treeData])
  const picker = usePicker(props.id, open, defaultOpen, onOpenChange)
  const [current, change] = useControllableState<TreeSelection<M> | undefined>(value, defaultValue)
  const keys = useMemo<string[]>(() => (Array.isArray(current) ? current : current ? [current] : NONE), [current])
  const label = (key: string) => index.byKey.get(key)?.node.title ?? key
  const count = Math.max(0, maxTagCount)
  const display = !keys.length ? undefined : !multiple ? (
    label(keys[0])
  ) : (
    <>
      {keys.slice(0, count).map((key) => (
        <span key={key} className="lg-select__chip">
          {label(key)}
        </span>
      ))}
      {keys.length > count && <span>+{keys.length - count}</span>}
    </>
  )
  const initialBranches = useMemo(() => {
    if (defaultExpandedKeys || defaultExpandAll) return defaultExpandedKeys
    const ancestors = new Set<string>()
    for (const key of keys) {
      for (let p = index.byKey.get(key)?.parent; p && !ancestors.has(p.key); p = p.parent) ancestors.add(p.key)
    }
    return [...ancestors]
  }, [keys, index, defaultExpandedKeys, defaultExpandAll])
  function emit(next: string[]) {
    const result = (multiple ? next : (next[0] ?? '')) as TreeSelection<M>
    change(result)
    onChange?.(
      result,
      next.flatMap((key) => index.byKey.get(key)?.node ?? []),
    )
  }
  const retained = keys.filter((key) => index.byKey.get(key)?.node.disabled)
  return (
    <PickerShell
      {...props}
      {...picker.shell}
      {...picker.describe(display, props['aria-describedby'])}
      matchWidth
      panelClass="lg-tree-popup"
      onClear={
        retained.length < keys.length
          ? () => {
              emit(retained)
              if (picker.shell.open) picker.commit()
              onClear?.()
            }
          : undefined
      }
    >
      <TreeView
        index={index}
        picker
        multiple={multiple}
        searchable={searchable}
        disabled={props.disabled}
        selectedKeys={keys}
        aria-label={props['aria-label'] ?? props.placeholder}
        height={height}
        virtual={virtual}
        searchValue={searchValue}
        defaultSearchValue={defaultSearchValue}
        onSearch={onSearch}
        filterTreeNode={filterTreeNode}
        expandedKeys={expandedKeys}
        defaultExpandedKeys={initialBranches}
        defaultExpandAll={defaultExpandAll}
        onExpand={onExpand}
        onSelect={(next) => {
          emit(next)
          if (!multiple) picker.commit()
        }}
      />
    </PickerShell>
  )
}

export interface GlassCascaderProps extends HierarchyPickerProps {
  options: readonly GlassCascaderOption[]
  /** A complete sequence of values from the root. Clear emits an empty array. */
  value?: string[]
  defaultValue?: string[]
  onChange?: (value: string[], path: GlassCascaderOption[]) => void
  /** Commit intermediate nodes while keeping their children available. */
  changeOnSelect?: boolean
  searchable?: boolean
  onSearch?: (query: string) => void
  filterOption?: (query: string, path: GlassCascaderOption[]) => boolean
  displayRender?: (labels: ReactNode[], path: GlassCascaderOption[]) => ReactNode
  height?: number
  virtual?: boolean
}

function PathLabel({ labels }: { labels: ReactNode[] }) {
  return (
    <>
      {labels.map((label, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="lg-muted"> / </span>}
          {label}
        </Fragment>
      ))}
    </>
  )
}

interface CascaderPanelProps
  extends Pick<
    GlassCascaderProps,
    'options' | 'searchable' | 'onSearch' | 'changeOnSelect' | 'filterOption' | 'virtual'
  > {
  value: string[]
  height: number
  commit: (path: GlassCascaderOption[], close: boolean) => void
}

function CascaderPanel({
  options,
  value,
  searchable,
  onSearch,
  changeOnSelect,
  filterOption,
  virtual,
  height,
  commit,
}: CascaderPanelProps) {
  const m = useGlassMessages()
  const rtl = useGlassConfig().direction === 'rtl'
  const [query, setQuery] = useState('')
  const [route, setRoute] = useState(value)
  const selected = useMemo(() => resolvePath(options, route), [options, route])
  const hits = useMemo(
    () => (query.trim() ? searchPaths(options, query, !!changeOnSelect, filterOption) : undefined),
    [options, query, changeOnSelect, filterOption],
  )
  const columns = [options]
  for (const item of selected) {
    if (item.disabled || !item.children?.length) break
    columns.push(item.children)
  }
  const listId = useId()
  const pending = useRef<number | null>(null)
  const focus = (level: number) => {
    const col = document.getElementById(listId + level)
    if (!col) return
    col.focus({ preventScroll: true })
    col.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  useBrowserLayoutEffect(() => {
    if (pending.current !== null) {
      focus(pending.current)
      pending.current = null
    }
  })
  function enter(level: number, option: GlassCascaderOption) {
    const path = [...selected.slice(0, level), option]
    if (!option.children?.length) {
      commit(path, true)
      return
    }
    pending.current = level + 1
    setRoute(path.map((o) => o.value))
    if (changeOnSelect) commit(path, false)
  }
  return (
    <>
      {searchable && (
        <SearchField
          controls={listId + 0}
          query={query}
          autoFocus
          change={(q) => {
            setQuery(q)
            onSearch?.(q)
          }}
          submit={() => {
            if (!hits) {
              focus(0)
              return
            }
            const first = hits.find((r) => !r.disabled)
            if (first) commit(first.path, true)
          }}
        />
      )}
      {hits ? (
        <ChoiceList
          key={query}
          rows={hits}
          id={listId + 0}
          aria={{ 'aria-label': m.search }}
          virtual={virtual}
          height={height}
          choose={(row) => commit(row.path, true)}
          render={(row) => ({
            'aria-selected': row.path.length === value.length && row.path.every((o, i) => o.value === value[i]),
            children: (
              <span className="lg-hier__label">
                <PathLabel labels={row.path.map((o) => o.label)} />
              </span>
            ),
          })}
        />
      ) : (
        <div className="lg-cascader__columns">
          {columns.map((column, level) => {
            const parent = selected[level - 1]
            const label = parent && typeof parent.label === 'string' ? parent.label : m.select
            return (
              <div className="lg-cascader__column" key={JSON.stringify(route.slice(0, level))}>
                <ChoiceList
                  id={listId + level}
                  aria={{ 'aria-label': label }}
                  initial={selected[level]?.value}
                  autoFocus={!searchable && level === 0}
                  height={height}
                  virtual={virtual}
                  rows={column.map((option) => ({ key: option.value, disabled: option.disabled, option }))}
                  choose={(row) => enter(level, row.option)}
                  navigate={(row, key) => {
                    if (key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
                      if (row.option.children?.length) enter(level, row.option)
                    } else if (level > 0) focus(level - 1)
                  }}
                  render={({ option }) => {
                    const branch = !!option.children?.length
                    const active = option === selected[level]
                    return {
                      'aria-selected': active,
                      children: (
                        <>
                          <span
                            className="lg-hier__label"
                            title={typeof option.label === 'string' ? option.label : undefined}
                          >
                            {option.label}
                          </span>
                          {branch ? (
                            <ChevronRight className="lg-hier__forward" size={15} aria-hidden="true" />
                          ) : (
                            active && <Check size={15} aria-hidden="true" />
                          )}
                        </>
                      ),
                    }
                  }}
                />
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

export function GlassCascader({
  options,
  value,
  defaultValue = NONE,
  onChange,
  changeOnSelect,
  displayRender,
  searchable = true,
  onSearch,
  filterOption,
  height = 252,
  virtual,
  open,
  defaultOpen = false,
  onOpenChange,
  onClear,
  ...props
}: GlassCascaderProps) {
  const [current, setCurrent] = useControllableState(value, defaultValue)
  const picker = usePicker(props.id, open, defaultOpen, onOpenChange)
  const selected = useMemo(() => resolvePath(options, current), [options, current])
  const labels = current.map((key, i) => selected[i]?.label ?? key)
  const display = current.length ? (
    displayRender ? (
      displayRender(labels, selected)
    ) : (
      <PathLabel labels={labels} />
    )
  ) : undefined
  function commit(path: GlassCascaderOption[], close: boolean) {
    const keys = path.map((o) => o.value)
    setCurrent(keys)
    onChange?.(keys, path)
    if (close) picker.commit()
  }
  return (
    <PickerShell
      {...props}
      {...picker.shell}
      {...picker.describe(display, props['aria-describedby'])}
      panelClass="lg-cascader-popup"
      onClear={() => {
        commit([], picker.shell.open)
        onClear?.()
      }}
    >
      <CascaderPanel
        options={options}
        value={current}
        commit={commit}
        changeOnSelect={changeOnSelect}
        searchable={searchable}
        onSearch={onSearch}
        filterOption={filterOption}
        height={height}
        virtual={virtual}
      />
    </PickerShell>
  )
}

export interface GlassTransferItem {
  key: string
  title: ReactNode
  description?: ReactNode
  keywords?: string
  disabled?: boolean
}

export type GlassTransferDirection = 'left' | 'right'

export interface GlassTransferProps {
  dataSource: readonly GlassTransferItem[]
  /** Destination order follows these keys. */
  targetKeys?: string[]
  defaultTargetKeys?: string[]
  onChange?: (targetKeys: string[], direction: GlassTransferDirection, movedKeys: string[]) => void
  /** Checked keys from both panels. */
  selectedKeys?: string[]
  defaultSelectedKeys?: string[]
  onSelectChange?: (source: string[], target: string[]) => void
  titles?: readonly [ReactNode, ReactNode]
  render?: (item: GlassTransferItem) => ReactNode
  searchable?: boolean
  onSearch?: (direction: GlassTransferDirection, query: string) => void
  filterOption?: (query: string, item: GlassTransferItem, direction: GlassTransferDirection) => boolean
  /** Show a button to return every enabled destination item, including filtered items. */
  clearable?: boolean
  disabled?: boolean
  height?: number
  virtual?: boolean
  id?: string
  className?: string
  style?: CSSProperties
  onBlur?: () => void
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

function useTransferList(
  items: GlassTransferItem[],
  direction: GlassTransferDirection,
  selected: ReadonlySet<string>,
  filter: GlassTransferProps['filterOption'],
  searchable: boolean,
) {
  const [query, search] = useState('')
  const rows = useMemo(() => {
    const text = query.trim().toLowerCase()
    if (!searchable || !text) return items
    return items.filter((item) =>
      filter
        ? filter(query, item, direction)
        : searchText(item.key, item.title, item.keywords).includes(text) ||
          (typeof item.description === 'string' && item.description.toLowerCase().includes(text)),
    )
  }, [items, direction, query, filter, searchable])
  const enabled = useMemo(() => rows.filter((item) => !item.disabled).map((item) => item.key), [rows])
  const checked = useMemo(() => enabled.filter((key) => selected.has(key)), [enabled, selected])
  return { direction, query, search, rows, enabled, checked }
}

export function GlassTransfer({
  dataSource,
  targetKeys,
  defaultTargetKeys = NONE,
  selectedKeys,
  defaultSelectedKeys = NONE,
  onChange,
  onSelectChange,
  titles,
  render,
  searchable = true,
  onSearch,
  filterOption,
  clearable,
  disabled: ownDisabled,
  height = 216,
  virtual,
  id,
  className,
  style,
  onBlur,
  ...aria
}: GlassTransferProps) {
  const m = useGlassMessages()
  const disabled = useDisabled(ownDisabled)
  const uid = useId()
  const [target, setTarget] = useControllableState(targetKeys, defaultTargetKeys)
  const [selected, setSelected] = useControllableState(selectedKeys, defaultSelectedKeys)
  const chosen = useMemo(() => new Set(selected), [selected])
  const { source, destination, inTarget } = useMemo(() => {
    const inTarget = new Set(target)
    const byKey = new Map(dataSource.map((item) => [item.key, item]))
    const source = dataSource.filter((item) => !inTarget.has(item.key))
    const destination = [...inTarget].flatMap((key) => byKey.get(key) ?? [])
    return { source, destination, inTarget }
  }, [dataSource, target])
  const left = useTransferList(source, 'left', chosen, filterOption, searchable)
  const right = useTransferList(destination, 'right', chosen, filterOption, searchable)
  const allTargets = useMemo(
    () => destination.filter((item) => !item.disabled).map((item) => item.key),
    [destination],
  )
  const rowHeight = useMemo(() => (dataSource.some((item) => item.description != null) ? 50 : 36), [dataSource])

  function select(next: string[]) {
    setSelected(next)
    onSelectChange?.(
      next.filter((key) => !inTarget.has(key)),
      next.filter((key) => inTarget.has(key)),
    )
  }
  function move(keys: string[], direction: GlassTransferDirection) {
    if (disabled || !keys.length) return
    const moving = new Set(keys)
    const next = direction === 'right' ? [...target, ...keys] : target.filter((key) => !moving.has(key))
    setTarget(next)
    onChange?.(next, direction, keys)
    select(selected.filter((key) => !moving.has(key)))
  }
  function panel(list: ReturnType<typeof useTransferList>, title: ReactNode, fallback: string) {
    const { enabled, checked, rows, query, direction } = list
    const all = enabled.length > 0 && checked.length === enabled.length
    const label = typeof title === 'string' ? title : fallback
    const listId = uid + direction
    function selectAll() {
      const keys = new Set(selected)
      for (const key of enabled) {
        if (all) keys.delete(key)
        else keys.add(key)
      }
      select([...keys])
    }
    return (
      <div className="lg-transfer__panel lg-plate">
        <div className="lg-transfer__head">
          <GlassCheckbox
            disabled={disabled || !enabled.length}
            aria-label={m.all + ' · ' + label}
            checked={all}
            indeterminate={!all && checked.length > 0}
            onChange={selectAll}
          >
            {title ?? fallback}
          </GlassCheckbox>
          <span className="lg-transfer__count" aria-live="polite">
            {checked.length} / {rows.length}
          </span>
          {direction === 'right' && clearable && (
            <button
              type="button"
              className="lg-icon-btn"
              aria-label={m.clear + ' · ' + label}
              title={m.clear}
              disabled={disabled || !allTargets.length}
              onClick={() => move(allTargets, 'left')}
            >
              <X size={14} />
            </button>
          )}
        </div>
        {searchable && (
          <SearchField
            query={query}
            controls={listId}
            disabled={disabled}
            label={m.search + ' · ' + label}
            change={(q) => {
              list.search(q)
              onSearch?.(direction, q)
            }}
            submit={() => {
              if (enabled.length) select(toggle(selected, enabled[0]))
            }}
          />
        )}
        <ChoiceList
          key={query}
          id={listId}
          aria={{ 'aria-label': label, 'aria-multiselectable': true }}
          rows={rows}
          disabled={disabled}
          height={height}
          virtual={virtual}
          rowHeight={rowHeight}
          selectAll={selectAll}
          choose={(item) => select(toggle(selected, item.key))}
          render={(item) => ({
            'aria-selected': chosen.has(item.key),
            children: (
              <>
                <Mark on={chosen.has(item.key)} />
                <div className="lg-hier__label">
                  {render ? render(item) : item.title}
                  {!render && item.description != null && <small className="lg-muted">{item.description}</small>}
                </div>
              </>
            ),
          })}
        />
      </div>
    )
  }
  return (
    <GlassSurface
      id={id}
      role="group"
      aria-label={m.select}
      {...aria}
      radius={20}
      className={cx('lg-base lg-transfer', className)}
      style={style}
      aria-disabled={disabled || undefined}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) onBlur?.()
      }}
    >
      <div className="lg-transfer__grid">
        {panel(left, titles?.[0], m.available)}
        <div className="lg-transfer__actions">
          <button
            className="lg-plain"
            type="button"
            aria-label={m.toRight}
            title={m.toRight}
            disabled={disabled || !left.checked.length}
            onClick={() => move(left.checked, 'right')}
          >
            <ArrowRight size={17} />
          </button>
          <button
            className="lg-plain"
            type="button"
            aria-label={m.toLeft}
            title={m.toLeft}
            disabled={disabled || !right.checked.length}
            onClick={() => move(right.checked, 'left')}
          >
            <ArrowLeft size={17} />
          </button>
        </div>
        {panel(right, titles?.[1], m.selected)}
      </div>
    </GlassSurface>
  )
}
