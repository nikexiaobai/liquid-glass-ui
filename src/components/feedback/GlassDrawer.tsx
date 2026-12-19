import { usePortalReady } from '../../hooks/environment'
import { useId, useRef, type ReactNode } from 'react'
import { GlassPortal } from '../../config/GlassConfigProvider'
import { GlassSurface } from '../GlassSurface'
import { GlassButton } from '../GlassButton'
import { CloseIcon } from '../icons'
import { useDialog } from '../../hooks/useDialog'
import { cx } from '../../lib/utils'
import { useGlassLocale } from '../../locale/LocaleProvider'

export interface GlassDrawerProps {
  open: boolean
  onClose: () => void
  /** Edge the panel slides in from. `bottom` makes an iOS-style sheet. */
  placement?: 'left' | 'right' | 'bottom'
  title?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  /** Width for left/right, height for bottom. */
  size?: number | string
  closable?: boolean
  className?: string
}

export function GlassDrawer({
  open,
  onClose,
  placement = 'right',
  title,
  children,
  footer,
  size,
  closable = true,
  className,
}: GlassDrawerProps) {
  const locale = useGlassLocale()
  const titleId = useId()
  const panelRef = useRef<HTMLElement>(null)
  const ready = usePortalReady()
  const onBackdrop = useDialog(panelRef, open && ready, onClose)

  if (!open || !ready) return null

  const sizeStyle = size === undefined ? undefined : placement === 'bottom' ? { height: size } : { width: size }

  return (
    <GlassPortal>
      <div className={cx('lg-modal lg-drawer', `lg-drawer--${placement}`)} onPointerDown={onBackdrop}>
        <GlassSurface
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={
            title ? undefined : (locale.common.dialog ?? (locale.code.startsWith('zh') ? '对话框' : 'Dialog'))
          }
          aria-labelledby={title ? titleId : undefined}
          tabIndex={-1}
          radius={28}
          blur={20}
          refraction={40}
          className={cx('lg-drawer__panel', className)}
          style={sizeStyle}
        >
          {placement === 'bottom' && <span className="lg-drawer__grabber" aria-hidden="true" />}
          {(title || closable) && (
            <div className="lg-drawer__header">
              {title && (
                <h2 id={titleId} className="lg-modal__title">
                  {title}
                </h2>
              )}
              {closable && (
                <GlassButton size="sm" iconOnly aria-label={locale.common.close} onClick={onClose}>
                  <CloseIcon />
                </GlassButton>
              )}
            </div>
          )}
          <div className="lg-drawer__body">{children}</div>
          {footer && <div className="lg-modal__footer lg-drawer__footer">{footer}</div>}
        </GlassSurface>
      </div>
    </GlassPortal>
  )
}
