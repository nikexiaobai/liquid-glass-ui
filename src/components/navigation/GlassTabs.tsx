import { useId, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { GlassSurface } from '../GlassSurface'
import { useControllableState } from '../../hooks/useControllableState'
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator'
import { cx } from '../../lib/utils'

export interface GlassTabItem {
  key: string
  label: ReactNode
  content?: ReactNode
  disabled?: boolean
}

export interface GlassTabsProps {
  items: GlassTabItem[]
  activeKey?: string
  defaultActiveKey?: string
  onChange?: (key: string) => void
  className?: string
  style?: CSSProperties
  'aria-label'?: string
}

export function GlassTabs({
  items,
  activeKey,
  defaultActiveKey,
  onChange,
  className,
  style,
  ...aria
}: GlassTabsProps) {
  const id = useId()
  const [current, setCurrent] = useControllableState<string | undefined>(
    activeKey,
    defaultActiveKey ?? items.find((i) => !i.disabled)?.key,
    (k) => k !== undefined && onChange?.(k),
  )
  const indicator = useSlidingIndicator(
    current,
    items.map((item) => item.key),
  )
  const tabs = useRef<Array<HTMLButtonElement | null>>([])
  const active = items.find((i) => i.key === current)

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    let dir = 0
    if (e.key === 'ArrowRight') dir = 1
    else if (e.key === 'ArrowLeft') dir = -1
    let target = -1
    if (dir) {
      for (let s = 1; s <= items.length; s++) {
        const i = (index + dir * s + items.length) % items.length
        if (!items[i].disabled) {
          target = i
          break
        }
      }
    } else if (e.key === 'Home') target = items.findIndex((i) => !i.disabled)
    else if (e.key === 'End') target = items.length - 1 - [...items].reverse().findIndex((i) => !i.disabled)
    if (target < 0) return
    e.preventDefault()
    setCurrent(items[target].key)
    tabs.current[target]?.focus()
  }

  return (
    <div className={cx('lg-tabs', className)} style={style}>
      <GlassSurface
        role="tablist"
        aria-label={aria['aria-label']}
        radius={999}
        blur={10}
        refraction={20}
        className="lg-tabs__list"
      >
        {indicator.style && <span className="lg-indicator" aria-hidden="true" style={indicator.style} />}
        {items.map((item, i) => {
          const selected = item.key === current
          return (
            <button
              key={item.key}
              ref={(el) => {
                tabs.current[i] = el
                indicator.itemRef(item.key)(el)
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${item.key}`}
              aria-selected={selected}
              aria-controls={`${id}-panel-${item.key}`}
              tabIndex={selected ? 0 : -1}
              disabled={item.disabled}
              className={cx('lg-segmented__item', selected && 'lg-segmented__item--active')}
              onClick={() => setCurrent(item.key)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              {item.label}
            </button>
          )
        })}
      </GlassSurface>
      {active?.content !== undefined && (
        <div
          role="tabpanel"
          id={`${id}-panel-${active.key}`}
          aria-labelledby={`${id}-tab-${active.key}`}
          tabIndex={0}
          className="lg-tabs__panel"
        >
          {active.content}
        </div>
      )}
    </div>
  )
}
