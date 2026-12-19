import { Children, useState, type CSSProperties, type ReactNode } from 'react'
import { cx } from '../../lib/utils'

export interface GlassAvatarProps {
  src?: string
  /** Used for alt text and the initials fallback. */
  name?: string
  size?: number
  shape?: 'circle' | 'square'
  /** Background for the initials fallback. Picked from the name if omitted. */
  color?: string
  className?: string
  style?: CSSProperties
}

const PALETTE = ['#ff9f0a', '#0a84ff', '#30d158', '#bf5af2', '#ff375f', '#64d2ff', '#ffd60a', '#5e5ce6']

function initials(name: string) {
  if (!name.trim()) return ''
  const parts = name.trim().split(/\s+/)
  // CJK names: the first character reads naturally.
  if (/[㐀-鿿]/.test(name)) return name.trim().slice(0, 1)
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

function pick(name: string) {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}

export function GlassAvatar({
  src,
  name = '',
  size = 40,
  shape = 'circle',
  color,
  className,
  style,
}: GlassAvatarProps) {
  const [failed, setFailed] = useState<string>()
  const showImage = src && failed !== src
  return (
    <span
      role="img"
      aria-label={name || undefined}
      className={cx('lg-avatar', `lg-avatar--${shape}`, className)}
      style={
        {
          width: size,
          height: size,
          fontSize: size * 0.4,
          '--lg-accent': color ?? (name ? pick(name) : '#8e8e93'),
          ...style,
        } as CSSProperties
      }
    >
      {showImage ? <img src={src} alt="" onError={() => setFailed(src)} /> : name ? initials(name) : null}
    </span>
  )
}

export interface GlassAvatarGroupProps {
  children: ReactNode
  /** Show at most this many, then "+N". */
  max?: number
  size?: number
  className?: string
}

export function GlassAvatarGroup({ children, max, size = 40, className }: GlassAvatarGroupProps) {
  const all = Children.toArray(children)
  const shown = max ? all.slice(0, max) : all
  const rest = all.length - shown.length
  return (
    <span className={cx('lg-avatar-group', className)}>
      {shown}
      {rest > 0 && (
        <span
          className="lg-avatar lg-avatar--circle lg-avatar--more"
          style={{ width: size, height: size, fontSize: size * 0.34 }}
        >
          +{rest}
        </span>
      )}
    </span>
  )
}
