import { usePortalReady } from '../hooks/environment'
import { useId, useRef, type ReactNode } from 'react'
import { GlassPortal } from '../config/GlassConfigProvider'
import { GlassSurface } from './GlassSurface'
import { GlassButton } from './GlassButton'
import { CloseIcon } from './icons'
import { useDialog } from '../hooks/useDialog'
import { cx } from '../lib/utils'
import { useGlassLocale } from '../locale/LocaleProvider'

export interface GlassModalProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children?: ReactNode
  /** Buttons row at the bottom. */
  footer?: ReactNode
  className?: string
  /** Close when the dimmed backdrop is clicked. Default true. */
  closeOnBackdrop?: boolean
  /** Show a × button in the top-right corner. Default false. */
  closable?: boolean
}

export function GlassModal({
  open,
  onClose,
  title,
  children,
  footer,
  className,
  closeOnBackdrop = true,
  closable = false,
}: GlassModalProps) {
  const locale = useGlassLocale()
  const titleId = useId()
  const panelRef = useRef<HTMLElement>(null)
  const ready = usePortalReady()
  const onBackdrop = useDialog(panelRef, open && ready, onClose, closeOnBackdrop)

  if (!open || !ready) return null

  return (
    <GlassPortal>
      <div className="lg-modal" onPointerDown={onBackdrop}>
        <GlassSurface
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={
            title ? undefined : (locale.common.dialog ?? (locale.code.startsWith('zh') ? '对话框' : 'Dialog'))
          }
          aria-labelledby={title ? titleId : undefined}
          tabIndex={-1}
          radius={32}
          blur={18}
          refraction={48}
          className={cx('lg-modal__panel', closable && 'lg-modal__panel--closable', className)}
        >
          {closable && (
            <GlassButton
              size="sm"
              iconOnly
              className="lg-modal__close"
              aria-label={locale.common.close}
              onClick={onClose}
            >
              <CloseIcon />
            </GlassButton>
          )}
          {title && (
            <h2 id={titleId} className="lg-modal__title">
              {title}
            </h2>
          )}
          {children && <div className="lg-modal__body">{children}</div>}
          {footer && <div className="lg-modal__footer">{footer}</div>}
        </GlassSurface>
      </div>
    </GlassPortal>
  )
}
