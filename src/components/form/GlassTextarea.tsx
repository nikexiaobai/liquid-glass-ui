import { useBrowserLayoutEffect } from '../../hooks/environment'
import { useDisabled } from '../../config/GlassConfigProvider'
import { forwardRef, useRef, type TextareaHTMLAttributes } from 'react'
import { useLiquidGlass } from '../../hooks/useLiquidGlass'
import { cx, useMergedRefs } from '../../lib/utils'

export interface GlassTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Grow with the content. */
  autoSize?: boolean
  /** Class for the glass wrapper; `className` goes to the `<textarea>`. */
  wrapperClassName?: string
}

export const GlassTextarea = forwardRef<HTMLTextAreaElement, GlassTextareaProps>(function GlassTextarea(
  { autoSize, wrapperClassName, className, rows = 3, onInput, ...rest },
  ref,
) {
  const disabled = useDisabled(rest.disabled)
  const glass = useLiquidGlass<HTMLDivElement>({ radius: 18, blur: 10, refraction: 20 })
  const areaRef = useRef<HTMLTextAreaElement>(null)

  const resize = () => {
    const el = areaRef.current
    if (!el || !autoSize) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }
  useBrowserLayoutEffect(resize, [autoSize, rest.value])

  return (
    <div ref={glass.ref} className={cx('lg-glass lg-textarea', wrapperClassName)} style={glass.style}>
      {glass.filter}
      <textarea
        {...rest}
        disabled={disabled}
        ref={useMergedRefs(areaRef, ref)}
        rows={rows}
        className={cx('lg-textarea__field', autoSize && 'lg-textarea__field--auto', className)}
        onInput={(e) => {
          resize()
          onInput?.(e)
        }}
      />
    </div>
  )
})
