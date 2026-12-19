import {
  memo,
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
  type Key,
  type ReactNode,
  type Ref,
} from 'react'
import { useVirtualWindow } from '../../hooks/useVirtualWindow'
import { cx } from '../../lib/utils'
import { GlassEmpty } from './GlassEmpty'

export interface GlassVirtualListHandle {
  scrollToIndex: (index: number, align?: 'start' | 'center' | 'end' | 'auto') => void
}
export interface GlassVirtualListProps<T> {
  data: readonly T[]
  height: number
  itemHeight: number
  itemKey: keyof T | ((item: T, index: number) => Key)
  renderItem: (item: T, index: number) => ReactNode
  overscan?: number
  listRef?: Ref<GlassVirtualListHandle>
  onRangeChange?: (start: number, endExclusive: number) => void
  empty?: ReactNode
  className?: string
  style?: CSSProperties
  'aria-label'?: string
}
function Item<T>({
  item,
  index,
  count,
  row,
  renderItem,
}: {
  item: T
  index: number
  count: number
  row: number
  renderItem: GlassVirtualListProps<T>['renderItem']
}) {
  return (
    <div
      role="listitem"
      aria-setsize={count}
      aria-posinset={index + 1}
      style={{ height: row, overflow: 'hidden' }}
    >
      {renderItem(item, index)}
    </div>
  )
}
const WindowItem = memo(Item) as typeof Item

export function GlassVirtualList<T>({
  data,
  height,
  itemHeight,
  itemKey,
  renderItem,
  overscan,
  listRef,
  onRangeChange,
  empty,
  className,
  style,
  ...aria
}: GlassVirtualListProps<T>) {
  const { viewport, start, end, row, onScroll, scrollTo } = useVirtualWindow(
    data.length,
    height,
    itemHeight,
    overscan,
  )
  useImperativeHandle(listRef, () => ({ scrollToIndex: scrollTo }), [scrollTo])
  const previous = useRef<[number, number] | null>(null)
  useEffect(() => {
    if (!onRangeChange) {
      previous.current = null
      return
    }
    if (previous.current?.[0] === start && previous.current[1] === end) return
    previous.current = [start, end]
    onRangeChange(start, end)
  }, [start, end, onRangeChange])
  return (
    <div
      ref={viewport}
      role="list"
      tabIndex={0}
      aria-label={aria['aria-label']}
      onScroll={onScroll}
      className={cx('lg-virtual lg-base', className)}
      style={{ height, ...style }}
    >
      {!data.length ? (
        (empty ?? <GlassEmpty compact />)
      ) : (
        <div role="presentation" style={{ height: row * data.length, position: 'relative' }}>
          {/* Move just the small window as a unit. The scroll-height spacer
              stays off the compositor and retained rows keep their keys. */}
          <div
            role="presentation"
            style={{
              position: 'absolute',
              insetInline: 0,
              top: 0,
              contain: 'layout paint',
              transform: `translate3d(0,${start * row}px,0)`,
              willChange: start > 0 || end < data.length ? 'transform' : undefined,
            }}
          >
            {data.slice(start, end).map((item, i) => {
              const index = i + start
              return (
                <WindowItem
                  key={typeof itemKey === 'function' ? itemKey(item, index) : String(item[itemKey])}
                  item={item}
                  index={index}
                  count={data.length}
                  row={row}
                  renderItem={renderItem}
                />
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
