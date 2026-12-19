import { useId, type CSSProperties, type ReactNode } from 'react'
import { GlassSurface } from '../GlassSurface'
import { ChevronIcon } from '../icons'
import { useControllableState } from '../../hooks/useControllableState'
import { cx } from '../../lib/utils'

export interface GlassAccordionItem {
  key: string
  title: ReactNode
  content: ReactNode
  disabled?: boolean
}

export interface GlassAccordionProps {
  items: GlassAccordionItem[]
  /** Allow several sections open at once. */
  multiple?: boolean
  value?: string[]
  defaultValue?: string[]
  onChange?: (openKeys: string[]) => void
  className?: string
  style?: CSSProperties
}

export function GlassAccordion({
  items,
  multiple = false,
  value,
  defaultValue = [],
  onChange,
  className,
  style,
}: GlassAccordionProps) {
  const id = useId()
  const [openKeys, setOpenKeys] = useControllableState(value, defaultValue, onChange)

  const toggle = (key: string) => {
    const isOpen = openKeys.includes(key)
    if (isOpen) setOpenKeys(openKeys.filter((k) => k !== key))
    else setOpenKeys(multiple ? [...openKeys, key] : [key])
  }

  return (
    <GlassSurface radius={22} blur={14} refraction={28} className={cx('lg-accordion', className)} style={style}>
      {items.map((item) => {
        const open = openKeys.includes(item.key)
        return (
          <div key={item.key} className={cx('lg-accordion__item', open && 'lg-accordion__item--open')}>
            <h3 className="lg-accordion__heading">
              <button
                type="button"
                id={`${id}-h-${item.key}`}
                aria-expanded={open}
                aria-controls={`${id}-p-${item.key}`}
                disabled={item.disabled}
                className="lg-accordion__trigger"
                onClick={() => toggle(item.key)}
              >
                <span>{item.title}</span>
                <ChevronIcon className="lg-accordion__chevron" />
              </button>
            </h3>
            <div
              id={`${id}-p-${item.key}`}
              role="region"
              aria-labelledby={`${id}-h-${item.key}`}
              className="lg-accordion__panel"
            >
              <div className="lg-accordion__inner">
                <div className="lg-accordion__content">{item.content}</div>
              </div>
            </div>
          </div>
        )
      })}
    </GlassSurface>
  )
}
