import { Children, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { cx } from '../../lib/utils'
import { useGlassMessages } from '../../locale/LocaleProvider'
import { useControllableState } from '../../hooks/useControllableState'
import { GlassSurface } from '../GlassSurface'

type Block = HTMLAttributes<HTMLDivElement>
export interface GlassFlexProps extends Block {
  vertical?: boolean
  gap?: number | string
  wrap?: boolean | CSSProperties['flexWrap']
  align?: CSSProperties['alignItems']
  justify?: CSSProperties['justifyContent']
  flex?: CSSProperties['flex']
}

export function GlassFlex({ vertical, gap, wrap, align, justify, flex, style, ...rest }: GlassFlexProps) {
  return (
    <div
      {...rest}
      style={{
        display: 'flex',
        minWidth: 0,
        flexDirection: vertical ? 'column' : 'row',
        gap,
        flexWrap: typeof wrap === 'boolean' ? (wrap ? 'wrap' : 'nowrap') : wrap,
        alignItems: align,
        justifyContent: justify,
        flex,
        ...style,
      }}
    />
  )
}

export interface GlassSpaceProps extends Omit<GlassFlexProps, 'gap'> {
  size?: number | 'small' | 'middle' | 'large' | [number, number]
  split?: ReactNode
  compact?: boolean
}

export function GlassSpace({
  size = 'small',
  split,
  compact,
  children,
  style,
  className,
  vertical,
  ...rest
}: GlassSpaceProps) {
  const gap =
    typeof size === 'number'
      ? size
      : Array.isArray(size)
        ? `${size[1]}px ${size[0]}px`
        : { small: 8, middle: 16, large: 24 }[size]
  return (
    <GlassFlex
      vertical={vertical}
      align={vertical ? 'stretch' : 'center'}
      {...rest}
      gap={compact ? 0 : gap}
      className={cx(compact && 'lg-compact', compact && vertical && 'lg-compact--vertical', className)}
      style={{ display: vertical ? 'flex' : 'inline-flex', ...style }}
    >
      {split === undefined
        ? children
        : Children.toArray(children).flatMap((child, i) =>
            i
              ? [
                  <span aria-hidden="true" key={'separator-' + i}>
                    {split}
                  </span>,
                  child,
                ]
              : [child],
          )}
    </GlassFlex>
  )
}

export type GlassBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl'
export type GlassResponsive = number | Partial<Record<GlassBreakpoint, number>>
function responsive(prefix: string, value: GlassResponsive, fallback: number) {
  const values = typeof value === 'number' ? { xs: value } : value
  const vars: Record<string, number> = {}
  let prev = fallback
  for (const key of ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'] as const) {
    prev = values[key] ?? prev
    vars[`--lg-${prefix}-${key}`] = prev
  }
  return vars as CSSProperties
}

export interface GlassGridProps extends Block {
  columns?: GlassResponsive
  gap?: number | [number, number]
  align?: CSSProperties['alignItems']
}
export function GlassGrid({ columns = 24, gap = 16, align, style, className, ...rest }: GlassGridProps) {
  return (
    <div
      className={cx('lg-grid', className)}
      style={{
        ...responsive('columns', columns, 24),
        gap: Array.isArray(gap) ? `${gap[1]}px ${gap[0]}px` : gap,
        alignItems: align,
        ...style,
      }}
      {...rest}
    />
  )
}
export interface GlassColProps extends Block {
  span?: GlassResponsive
  offset?: number
  order?: number
}
export function GlassCol({ span = 1, offset, order, className, style, ...rest }: GlassColProps) {
  return (
    <div
      {...rest}
      className={cx('lg-col', className)}
      style={{
        ...responsive('span', span, 1),
        gridColumnStart: offset != null ? offset + 1 : undefined,
        order,
        ...style,
      }}
    />
  )
}

export interface GlassLayoutProps extends Block {
  header?: ReactNode
  sidebar?: ReactNode
  footer?: ReactNode
  gap?: number
}
export function GlassLayout({
  header,
  sidebar,
  footer,
  gap = 16,
  children,
  className,
  style,
  ...rest
}: GlassLayoutProps) {
  return (
    <div {...rest} className={cx('lg-layout lg-base', className)} style={{ gap, ...style }}>
      {header != null && <header>{header}</header>}
      <div className="lg-layout__row" style={{ gap }}>
        {sidebar}
        <div className="lg-grow">{children}</div>
      </div>
      {footer != null && <footer>{footer}</footer>}
    </div>
  )
}

export interface GlassSiderProps extends HTMLAttributes<HTMLElement> {
  width?: number | string
  collapsedWidth?: number
  collapsible?: boolean
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapse?: (collapsed: boolean) => void
  compactContent?: ReactNode
}
export function GlassSider({
  width = 216,
  collapsedWidth = 62,
  collapsible,
  collapsed,
  defaultCollapsed = false,
  onCollapse,
  children,
  compactContent,
  className,
  style,
  ...rest
}: GlassSiderProps) {
  const [small, setSmall] = useControllableState(collapsed, defaultCollapsed, onCollapse)
  const m = useGlassMessages()
  return (
    <GlassSurface
      as="aside"
      radius={20}
      {...rest}
      className={cx('lg-sider', className)}
      style={{ width: small ? collapsedWidth : width, ...style }}
    >
      {collapsible && (
        <button
          className="lg-plain"
          type="button"
          aria-label={small ? m.expand : m.collapse}
          aria-expanded={!small}
          onClick={() => setSmall(!small)}
        >
          {small ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
        </button>
      )}
      {small ? compactContent : children}
    </GlassSurface>
  )
}

export interface GlassMasonryProps extends Block {
  columns?: GlassResponsive
  gap?: number
}
export function GlassMasonry({
  columns = { xs: 1, sm: 2, lg: 3 },
  gap = 16,
  className,
  style,
  children,
  ...rest
}: GlassMasonryProps) {
  return (
    <div
      className={cx('lg-masonry', className)}
      style={{ ...responsive('columns', columns, 3), columnGap: gap, ...style }}
      {...rest}
    >
      {Children.toArray(children).map((child, i) => (
        <div
          key={typeof child === 'object' && 'key' in child ? child.key : i}
          style={{ breakInside: 'avoid', paddingBlockEnd: gap }}
        >
          {child}
        </div>
      ))}
    </div>
  )
}

export interface GlassSplitterProps extends Omit<Block, 'onChange'> {
  first: ReactNode
  second: ReactNode
  vertical?: boolean
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  onChange?: (percentage: number) => void
  label?: string
}

export function GlassSplitter({
  first,
  second,
  vertical,
  value,
  defaultValue = 50,
  min = 10,
  max = 90,
  onChange,
  label,
  style,
  className,
  ...rest
}: GlassSplitterProps) {
  const [ratio, setRatio] = useControllableState(value, defaultValue, onChange)
  const root = useRef<HTMLDivElement>(null)
  const drag = useRef<{ start: number; length: number; flip: boolean } | null>(null)
  const m = useGlassMessages()
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 10) / 10))
  const size = clamp(ratio)
  const axis = vertical ? 'gridTemplateRows' : 'gridTemplateColumns'
  return (
    <div
      {...rest}
      ref={root}
      className={cx('lg-splitter lg-base', vertical && 'lg-splitter--vertical', className)}
      style={{ [axis]: `minmax(0,${size}fr) 14px minmax(0,${100 - size}fr)`, ...style }}
    >
      <div className="lg-splitter__pane">{first}</div>
      <div
        role="separator"
        tabIndex={0}
        aria-label={label ?? m.resize}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={size}
        aria-orientation={vertical ? 'horizontal' : 'vertical'}
        className="lg-splitter__bar"
        onDoubleClick={() => setRatio(clamp(defaultValue))}
        onPointerDown={(e) => {
          if (e.button !== 0 || !root.current) return
          const rect = root.current.getBoundingClientRect()
          drag.current = {
            start: (vertical ? rect.top : rect.left) + 7,
            length: Math.max(1, (vertical ? rect.height : rect.width) - 14),
            flip: !vertical && getComputedStyle(root.current).direction === 'rtl',
          }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          const { start, length, flip } = drag.current
          const next = (((vertical ? e.clientY : e.clientX) - start) / length) * 100
          setRatio(clamp(flip ? 100 - next : next))
        }}
        onLostPointerCapture={() => {
          drag.current = null
        }}
        onKeyDown={(e) => {
          const dir = vertical || getComputedStyle(e.currentTarget).direction !== 'rtl' ? 1 : -1
          const delta = e.shiftKey ? 10 : 2
          if (e.key === 'Home') setRatio(min)
          else if (e.key === 'End') setRatio(max)
          else if (e.key === (vertical ? 'ArrowDown' : 'ArrowRight')) setRatio(clamp(size + delta * dir))
          else if (e.key === (vertical ? 'ArrowUp' : 'ArrowLeft')) setRatio(clamp(size - delta * dir))
          else return
          e.preventDefault()
        }}
      />
      <div className="lg-splitter__pane">{second}</div>
    </div>
  )
}
