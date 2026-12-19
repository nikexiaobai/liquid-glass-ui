import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { Menu as MenuIcon } from 'lucide-react'
import { useGlassMessages } from '../../locale/LocaleProvider'
import { useControllableState } from '../../hooks/useControllableState'
import { GlassMenu, type GlassMenuNode } from '../navigation/GlassMenu'
import { GlassBreadcrumb } from '../navigation/GlassBreadcrumb'
import { GlassButton } from '../GlassButton'
import { GlassCard } from '../GlassCard'
import { GlassSurface } from '../GlassSurface'
import { cx } from '../../lib/utils'

export interface GlassProLayoutProps {
  title: ReactNode
  logo?: ReactNode
  actions?: ReactNode
  menu: GlassMenuNode[]
  selectedKey?: string
  defaultSelectedKey?: string
  onSelect?: (key: string) => void
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapse?: (collapsed: boolean) => void
  breadcrumb?: boolean
  footer?: ReactNode
  children: ReactNode | ((key: string) => ReactNode)
  className?: string
  style?: CSSProperties
}

function menuPaths(items: GlassMenuNode[], parent: GlassMenuNode[] = []): GlassMenuNode[][] {
  return items.flatMap((item) =>
    item.children?.length ? menuPaths(item.children, [...parent, item]) : [[...parent, item]],
  )
}

export function GlassProLayout({
  title,
  logo,
  actions,
  menu,
  selectedKey,
  defaultSelectedKey,
  onSelect,
  collapsed,
  defaultCollapsed = false,
  onCollapse,
  breadcrumb = true,
  footer,
  children,
  className,
  style,
}: GlassProLayoutProps) {
  const m = useGlassMessages()
  const paths = useMemo(() => menuPaths(menu), [menu])
  const first = paths.find((p) => p.every((n) => !n.disabled))
  const [selected, select] = useControllableState(
    selectedKey,
    defaultSelectedKey ?? first?.[first.length - 1].key ?? '',
    onSelect,
  )
  const [compact, collapse] = useControllableState(collapsed, defaultCollapsed, onCollapse)
  const path = paths.find((p) => p[p.length - 1].key === selected) ?? []
  return (
    <GlassCard flatChildren className={cx('lg-pro-layout lg-base', className)} style={style}>
      <header className="lg-flexrow">
        <GlassButton
          iconOnly
          size="sm"
          aria-label={compact ? m.expand : m.collapse}
          aria-expanded={!compact}
          onClick={() => collapse(!compact)}
        >
          <MenuIcon size={17} />
        </GlassButton>
        {logo}
        <strong className="lg-grow">{title}</strong>
        {actions}
      </header>
      <div className="lg-pro-main">
        {!compact && (
          <GlassMenu
            items={menu}
            selectedKey={selected}
            onSelect={select}
            defaultOpenKeys={path.slice(0, -1).map((i) => i.key)}
            aria-label={m.menu}
          />
        )}
        <section className="lg-grow">
          {breadcrumb && !!path.length && (
            <GlassBreadcrumb items={path.map((item) => ({ label: item.label, href: item.href }))} />
          )}
          <div className="lg-pro-content">{typeof children === 'function' ? children(selected) : children}</div>
        </section>
      </div>
      {footer && <footer>{footer}</footer>}
    </GlassCard>
  )
}

export interface GlassPageContainerProps {
  title: ReactNode
  subTitle?: ReactNode
  extra?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  className?: string
  style?: CSSProperties
}
export function GlassPageContainer({
  title,
  subTitle,
  extra,
  children,
  footer,
  className,
  style,
}: GlassPageContainerProps) {
  return (
    <GlassSurface as="section" className={cx('lg-pro-panel lg-base', className)} style={style}>
      <header className="lg-flexrow">
        <div className="lg-grow">
          <strong>{title}</strong>
          {subTitle && <div className="lg-muted">{subTitle}</div>}
        </div>
        {extra}
      </header>
      {children}
      {footer && <footer>{footer}</footer>}
    </GlassSurface>
  )
}
