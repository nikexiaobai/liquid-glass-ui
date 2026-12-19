import { useRef, type CSSProperties, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { useControllableState } from '../../hooks/useControllableState'
import { GlassSurface } from '../GlassSurface'
import { useGlassMessages } from '../../locale/LocaleProvider'
import { cx } from '../../lib/utils'

export interface GlassMenuNode {
  key: string
  label: ReactNode
  icon?: ReactNode
  disabled?: boolean
  children?: GlassMenuNode[]
  href?: string
}
export interface GlassMenuProps {
  items: GlassMenuNode[]
  mode?: 'vertical' | 'horizontal'
  selectedKey?: string
  defaultSelectedKey?: string
  onSelect?: (key: string) => void
  openKeys?: string[]
  defaultOpenKeys?: string[]
  onOpenChange?: (keys: string[]) => void
  accordion?: boolean
  className?: string
  style?: CSSProperties
  'aria-label'?: string
}

export function GlassMenu({
  items,
  mode = 'vertical',
  selectedKey,
  defaultSelectedKey,
  onSelect,
  openKeys,
  defaultOpenKeys = [],
  onOpenChange,
  accordion,
  className,
  style,
  ...aria
}: GlassMenuProps) {
  const [selected, select] = useControllableState(selectedKey, defaultSelectedKey ?? '', onSelect)
  const [open, setOpen] = useControllableState(openKeys, defaultOpenKeys, onOpenChange)
  const root = useRef<HTMLElement>(null)
  const m = useGlassMessages()
  function render(nodes: GlassMenuNode[], level = 0): ReactNode {
    return (
      <ul className="lg-navigation__list">
        {nodes.map((node) => {
          const branch = !!node.children?.length
          const expanded = open.includes(node.key)
          const toggle = () => {
            if (node.disabled) return
            if (!branch) {
              select(node.key)
              return
            }
            const next = expanded
              ? open.filter((k) => k !== node.key)
              : [...open.filter((k) => !accordion || !nodes.some((n) => n.key === k)), node.key]
            setOpen(next)
          }
          const label = (
            <>
              {node.icon}
              <span className="lg-grow">{node.label}</span>
              {branch && <ChevronRight size={15} className="lg-navigation__angle" />}
            </>
          )
          const attrs = {
            className: 'lg-navigation__item lg-plain',
            'aria-current': !branch && node.key === selected ? ('page' as const) : undefined,
            'aria-expanded': branch ? expanded : undefined,
            style: { paddingInlineStart: 14 + level * 18 },
            onClick: toggle,
          }
          return (
            <li key={node.key}>
              {node.href && !branch && !node.disabled ? (
                <a href={node.href} {...attrs}>
                  {label}
                </a>
              ) : (
                <button type="button" disabled={node.disabled} {...attrs}>
                  {label}
                </button>
              )}
              {branch && expanded && render(node.children!, level + 1)}
            </li>
          )
        })}
      </ul>
    )
  }
  return (
    <GlassSurface
      as="nav"
      ref={root}
      className={cx('lg-navigation lg-base', mode === 'horizontal' && 'lg-navigation--row', className)}
      radius={18}
      style={style}
      aria-label={aria['aria-label'] ?? m.navigation}
      onKeyDown={(e) => {
        const controls = Array.from(
          root.current?.querySelectorAll<HTMLElement>('.lg-navigation__item:not(:disabled)') ?? [],
        )
        const i = controls.indexOf(e.target as HTMLElement)
        if (i < 0) return
        const btn = controls[i]
        const expanded = btn.getAttribute('aria-expanded')
        if ((e.key === 'ArrowRight' && expanded === 'false') || (e.key === 'ArrowLeft' && expanded === 'true'))
          btn.click()
        else if (e.key === 'Home') controls[0].focus()
        else if (e.key === 'End') controls[controls.length - 1].focus()
        else if (e.key === 'ArrowUp' || (mode === 'horizontal' && e.key === 'ArrowLeft'))
          controls[(i + controls.length - 1) % controls.length].focus()
        else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') controls[(i + 1) % controls.length].focus()
        else if (e.key === 'ArrowLeft' || e.key === 'Escape') {
          const parent = btn.parentElement?.parentElement?.previousElementSibling as HTMLElement | null
          if (!parent?.matches('.lg-navigation__item')) return
          parent.focus()
          if (e.key === 'Escape') parent.click()
        } else return
        e.preventDefault()
      }}
    >
      {render(items)}
    </GlassSurface>
  )
}
