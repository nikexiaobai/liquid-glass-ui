import { forwardRef, useContext, useRef, type CSSProperties, type HTMLAttributes } from 'react'
import { GlassSurface } from './GlassSurface'
import { FlatGlassRoot } from '../hooks/useLiquidGlass'
import { cx, useMergedRefs } from '../lib/utils'

export interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * `glass` — see-through Liquid Glass, for things floating over content.
   * `solid` — opaque content-layer card with a glossy gradient and a bright
   * top rim, the way macOS 26 folder icons borrow the glass look.
   */
  variant?: 'glass' | 'solid'
  /** Base color for the `solid` variant. */
  color?: string
  radius?: number
  /** Share this card's backdrop with nested controls. Portals keep their own glass. */
  flatChildren?: boolean
}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(function GlassCard(
  { variant = 'glass', color, radius = 24, flatChildren = false, className, style, children, ...rest },
  ref,
) {
  const root = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRefs(root, ref)
  const parent = useContext(FlatGlassRoot)
  const content = <FlatGlassRoot.Provider value={flatChildren ? root : parent}>{children}</FlatGlassRoot.Provider>
  const classes = cx(
    'lg-card',
    variant === 'solid' && 'lg-card--solid',
    flatChildren && 'lg-card--flat',
    className,
  )
  if (variant === 'solid') {
    return (
      <div
        {...rest}
        ref={mergedRef}
        className={classes}
        style={
          {
            '--lg-radius': `${radius}px`,
            ...(color ? { '--lg-accent': color } : null),
            ...style,
          } as CSSProperties
        }
      >
        {content}
      </div>
    )
  }

  return (
    <GlassSurface
      {...rest}
      ref={mergedRef}
      radius={radius}
      blur={14}
      refraction={40}
      className={classes}
      style={style}
    >
      {content}
    </GlassSurface>
  )
})
