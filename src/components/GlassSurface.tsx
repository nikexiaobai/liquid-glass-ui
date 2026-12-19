import { forwardRef, type ElementType, type HTMLAttributes } from 'react'
import { useLiquidGlass, type LiquidGlassOptions } from '../hooks/useLiquidGlass'
import { cx, useMergedRefs } from '../lib/utils'

export interface GlassSurfaceProps extends HTMLAttributes<HTMLElement>, LiquidGlassOptions {
  /** Element to render. Defaults to `div`. */
  as?: ElementType
}

/** The raw Liquid Glass material. Every other glass component is built on it. */
export const GlassSurface = forwardRef<HTMLElement, GlassSurfaceProps>(function GlassSurface(
  { as: Tag = 'div', radius, blur, refraction, bezel, saturation, tint, className, style, children, ...rest },
  forwardedRef,
) {
  const glass = useLiquidGlass<HTMLElement>({ radius, blur, refraction, bezel, saturation, tint })
  return (
    <Tag
      {...rest}
      ref={useMergedRefs(glass.ref, forwardedRef)}
      className={cx('lg-glass', className)}
      style={{ ...glass.style, ...style }}
    >
      {glass.filter}
      {children}
    </Tag>
  )
})
