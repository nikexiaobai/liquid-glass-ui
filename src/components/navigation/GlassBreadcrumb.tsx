import { Fragment, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { GlassSurface } from '../GlassSurface'
import { ChevronIcon } from '../icons'
import { cx } from '../../lib/utils'
import { useGlassLocale } from '../../locale/LocaleProvider'

export interface GlassBreadcrumbItem {
  label: ReactNode
  href?: string
  onClick?: (e: MouseEvent) => void
}

export interface GlassBreadcrumbProps {
  items: GlassBreadcrumbItem[]
  separator?: ReactNode
  className?: string
  style?: CSSProperties
}

export function GlassBreadcrumb({ items, separator, className, style }: GlassBreadcrumbProps) {
  const locale = useGlassLocale()
  return (
    <GlassSurface
      as="nav"
      aria-label={locale.breadcrumb.label}
      radius={999}
      blur={10}
      refraction={16}
      className={cx('lg-breadcrumb', className)}
      style={style}
    >
      <ol>
        {items.map((item, i) => {
          const last = i === items.length - 1
          return (
            <Fragment key={i}>
              <li>
                {last ? (
                  <span aria-current="page" className="lg-breadcrumb__current">
                    {item.label}
                  </span>
                ) : item.href ? (
                  <a href={item.href} onClick={item.onClick} className="lg-breadcrumb__link">
                    {item.label}
                  </a>
                ) : (
                  <button type="button" onClick={item.onClick} className="lg-breadcrumb__link">
                    {item.label}
                  </button>
                )}
              </li>
              {!last && (
                <li aria-hidden="true" className="lg-breadcrumb__sep">
                  {separator ?? <ChevronIcon direction="right" size={10} />}
                </li>
              )}
            </Fragment>
          )
        })}
      </ol>
    </GlassSurface>
  )
}
