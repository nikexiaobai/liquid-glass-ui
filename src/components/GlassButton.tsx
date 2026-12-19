import { useGlassConfig } from '../config/GlassConfigProvider'
import { forwardRef, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import { useLiquidGlass } from '../hooks/useLiquidGlass'
import { cx, useMergedRefs } from '../lib/utils'

export interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `glass` is clear glass; `tinted` fills the glass with `color`. */
  variant?: 'glass' | 'tinted' | 'outline' | 'text' | 'link'
  /** Use the destructive action color. */
  danger?: boolean
  /** Block interaction and show a spinner while an action is pending. */
  loading?: boolean
  /** Stretch to the available width. */
  block?: boolean
  icon?: ReactNode
  iconPosition?: 'start' | 'end'
  shape?: 'pill' | 'round' | 'square'
  size?: 'sm' | 'md' | 'lg'
  /** Accent color for the `tinted` variant. */
  color?: string
  /** Round icon-only button. */
  iconOnly?: boolean
}

export const GlassButton = forwardRef<HTMLButtonElement, GlassButtonProps>(function GlassButton(
  {
    variant = 'glass',
    size: ownSize,
    danger,
    loading,
    block,
    shape = 'pill',
    icon,
    iconPosition = 'start',
    color,
    iconOnly,
    disabled,
    className,
    style,
    children,
    type = 'button',
    ...rest
  },
  forwardedRef,
) {
  const config = useGlassConfig()
  const size = ownSize ?? config.size ?? 'md'
  const plain = variant === 'link' || variant === 'text'
  const glass = useLiquidGlass<HTMLButtonElement>({
    radius: shape === 'pill' ? 999 : shape === 'round' ? 12 : 5,
    blur: 8,
    refraction: plain ? 0 : 24,
  })
  const adornment = loading ? <span aria-hidden="true" className="lg-button__spinner" /> : icon
  return (
    <button
      {...rest}
      type={type}
      disabled={loading || (disabled ?? config.disabled)}
      aria-busy={loading || undefined}
      ref={useMergedRefs(glass.ref, forwardedRef)}
      className={cx(
        'lg-glass lg-button',
        `lg-button--${size}`,
        `lg-button--${variant}`,
        danger && 'lg-button--danger',
        block && 'lg-button--block',
        iconOnly && 'lg-button--icon',
        className,
      )}
      style={{ ...glass.style, ...(color ? ({ '--lg-accent': color } as CSSProperties) : null), ...style }}
    >
      {glass.filter}
      <span className="lg-button__label">
        {iconPosition === 'start' && adornment}
        {children}
        {iconPosition === 'end' && adornment}
      </span>
    </button>
  )
})
