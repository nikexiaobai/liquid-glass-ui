import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'
import { CloseIcon } from '../icons'
import { cx } from '../../lib/utils'
import { useGlassLocale } from '../../locale/LocaleProvider'

export interface GlassTagProps extends HTMLAttributes<HTMLSpanElement> {
  /** Tints the tag. Any CSS color. */
  color?: string
  icon?: ReactNode
  closable?: boolean
  onClose?: () => void
}

export function GlassTag({ color, icon, closable, onClose, className, style, children, ...rest }: GlassTagProps) {
  const locale = useGlassLocale()
  return (
    <span
      {...rest}
      className={cx('lg-glass lg-glass-lite lg-tag', color && 'lg-tag--color', className)}
      style={{ ...(color ? ({ '--lg-accent': color } as CSSProperties) : null), ...style }}
    >
      {icon != null && <span className="lg-tag__icon">{icon}</span>}
      <span className="lg-tag__label">{children}</span>
      {closable && (
        <button type="button" className="lg-tag__close" aria-label={locale.tag.remove} onClick={onClose}>
          <CloseIcon size={9} />
        </button>
      )}
    </span>
  )
}
