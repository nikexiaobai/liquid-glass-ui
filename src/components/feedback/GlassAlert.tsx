import { useState, type HTMLAttributes, type ReactNode } from 'react'
import { GlassSurface } from '../GlassSurface'
import { CloseIcon, StatusIcon, type StatusType } from '../icons'
import { cx } from '../../lib/utils'
import { useGlassLocale } from '../../locale/LocaleProvider'

export interface GlassAlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  type?: StatusType
  title?: ReactNode
  /** Replace the default status icon; `false` hides it. */
  icon?: ReactNode | false
  closable?: boolean
  onClose?: () => void
  /** Buttons or links on the right. */
  action?: ReactNode
}

export function GlassAlert({
  type = 'info',
  title,
  icon,
  closable,
  onClose,
  action,
  className,
  children,
  ...rest
}: GlassAlertProps) {
  const locale = useGlassLocale()
  const [hidden, setHidden] = useState(false)
  if (hidden) return null

  return (
    <GlassSurface
      {...rest}
      role={type === 'error' || type === 'warning' ? 'alert' : 'status'}
      radius={18}
      blur={12}
      refraction={24}
      className={cx('lg-alert', `lg-tone--${type}`, className)}
    >
      {icon !== false && <span className="lg-alert__icon">{icon ?? <StatusIcon type={type} />}</span>}
      <div className="lg-alert__content">
        {title && <div className="lg-alert__title">{title}</div>}
        {children && <div className="lg-alert__desc">{children}</div>}
      </div>
      {action && <div className="lg-alert__action">{action}</div>}
      {closable && (
        <button
          type="button"
          className="lg-icon-btn"
          aria-label={locale.common.close}
          onClick={() => {
            setHidden(true)
            onClose?.()
          }}
        >
          <CloseIcon />
        </button>
      )}
    </GlassSurface>
  )
}
