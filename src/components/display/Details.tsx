import {
  useState,
  useRef,
  useMemo,
  useEffect,
  Children,
  type ReactNode,
  type CSSProperties,
  type ImgHTMLAttributes,
} from 'react'
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  ImageOff,
  Pause,
  Play,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import qrcode from 'qrcode-generator'
import { useGlassLocale, useGlassMessages } from '../../locale/LocaleProvider'
import { useControllableState } from '../../hooks/useControllableState'
import { useBrowserLayoutEffect } from '../../hooks/environment'
import { useDialog } from '../../hooks/useDialog'
import { cx } from '../../lib/utils'
import { GlassPortal } from '../../config/GlassConfigProvider'
import { GlassSurface } from '../GlassSurface'
import { GlassGrid, GlassCol, type GlassResponsive } from '../layout/Layout'

export interface GlassDescriptionItem {
  key: string
  label: ReactNode
  children: ReactNode
  span?: GlassResponsive
}
export interface GlassDescriptionsProps {
  items: GlassDescriptionItem[]
  title?: ReactNode
  extra?: ReactNode
  columns?: GlassResponsive
  layout?: 'horizontal' | 'vertical'
  bordered?: boolean
  className?: string
  style?: CSSProperties
}
export function GlassDescriptions({
  items,
  title,
  extra,
  columns = { xs: 1, md: 2, lg: 3 },
  layout = 'horizontal',
  bordered,
  className,
  style,
}: GlassDescriptionsProps) {
  return (
    <section
      className={cx('lg-descriptions lg-base', bordered && 'lg-descriptions--border', className)}
      style={style}
    >
      {(title != null || extra != null) && (
        <header className="lg-flexrow">
          <strong className="lg-grow">{title}</strong>
          {extra}
        </header>
      )}
      <GlassGrid columns={columns} gap={bordered ? 0 : 14} role="list">
        {items.map((item) => (
          <GlassCol key={item.key} span={item.span} role="listitem">
            <dl className={cx('lg-description', layout === 'vertical' && 'lg-description--stack')}>
              <dt>{item.label}</dt>
              <dd>{item.children}</dd>
            </dl>
          </GlassCol>
        ))}
      </GlassGrid>
    </section>
  )
}

export interface GlassStatisticProps {
  title?: ReactNode
  value: string | number
  precision?: number
  prefix?: ReactNode
  suffix?: ReactNode
  format?: Intl.NumberFormatOptions
  formatter?: (value: number | string) => ReactNode
  valueStyle?: CSSProperties
  className?: string
  style?: CSSProperties
}
export function GlassStatistic({
  title,
  value,
  precision,
  prefix,
  suffix,
  format,
  formatter,
  valueStyle,
  className,
  style,
}: GlassStatisticProps) {
  const locale = useGlassLocale()
  const display = useMemo(() => {
    if (formatter) return formatter(value)
    if (typeof value === 'string') return value
    const digits = precision == null ? undefined : Math.min(20, Math.max(0, precision))
    return new Intl.NumberFormat(locale.code, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      ...format,
    }).format(value)
  }, [value, format, precision, formatter, locale.code])
  return (
    <div className={cx('lg-stat lg-base', className)} style={style}>
      {title != null && <div className="lg-muted">{title}</div>}
      <div className="lg-stat__value" style={valueStyle}>
        {prefix != null && <span>{prefix}</span>}
        {display}
        {suffix != null && <span>{suffix}</span>}
      </div>
    </div>
  )
}

export interface GlassTimelineItem {
  key: string
  children: ReactNode
  label?: ReactNode
  color?: string
  dot?: ReactNode
  position?: 'left' | 'right'
}
export interface GlassTimelineProps {
  items: GlassTimelineItem[]
  reverse?: boolean
  mode?: 'left' | 'right' | 'alternate'
  pending?: ReactNode
  className?: string
  style?: CSSProperties
}
export function GlassTimeline({ items, reverse, mode = 'left', pending, className, style }: GlassTimelineProps) {
  const all =
    pending != null
      ? [...items, { key: '__pending', children: pending, color: 'var(--lg-fg-muted)' } as GlassTimelineItem]
      : [...items]
  return (
    <ol className={cx('lg-timeline lg-base', 'lg-timeline--' + mode, className)} style={style}>
      {(reverse ? all.reverse() : all).map((item, index) => {
        const side = item.position ?? (mode === 'alternate' ? (index % 2 === 0 ? 'right' : 'left') : mode)
        return (
          <li key={item.key} data-side={side}>
            <span className="lg-timeline__marker" style={{ color: item.color }}>
              {item.dot ?? <i />}
            </span>
            <div className="lg-timeline__content">
              {item.label != null && <small className="lg-muted">{item.label}</small>}
              <div>{item.children}</div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export interface GlassCarouselProps {
  children: ReactNode
  current?: number
  defaultCurrent?: number
  onChange?: (index: number) => void
  autoplay?: boolean
  interval?: number
  loop?: boolean
  dots?: boolean
  arrows?: boolean
  className?: string
  style?: CSSProperties
  'aria-label'?: string
}
export function GlassCarousel({
  children,
  current,
  defaultCurrent = 0,
  onChange,
  autoplay = false,
  interval = 4000,
  loop = true,
  dots = true,
  arrows = true,
  className,
  style,
  ...aria
}: GlassCarouselProps) {
  const slides = Children.toArray(children)
  const count = slides.length
  const msg = useGlassMessages()
  const [requested, setActive] = useControllableState(current, defaultCurrent, onChange)
  const index = Math.min(Math.max(0, requested), Math.max(count - 1, 0))
  const [paused, pause] = useState(false)
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const [visible, setVisible] = useState(false)
  const [reduce, setReduce] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const start = useRef<number | null>(null)
  const move = (delta: number) => {
    const next = loop ? (index + delta + count) % count : Math.max(0, Math.min(index + delta, count - 1))
    if (count > 1 && next !== index) setActive(next)
  }
  useEffect(() => {
    if (!autoplay || !root.current) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduce(media.matches)
    sync()
    media.addEventListener('change', sync)
    const observer =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
        : null
    if (observer) observer.observe(root.current)
    else setVisible(true)
    return () => {
      observer?.disconnect()
      media.removeEventListener('change', sync)
    }
  }, [autoplay])
  const playing = autoplay && visible && !paused && !reduce && !focus && !hover && count > 1
  useEffect(() => {
    if (!playing || (!loop && index === count - 1)) return
    const timer = window.setTimeout(() => setActive((index + 1) % count), Math.max(500, interval))
    return () => window.clearTimeout(timer)
  }, [playing, loop, index, count, interval, setActive])
  if (!count) return null
  return (
    <div
      ref={root}
      role="region"
      aria-label={aria['aria-label'] ?? msg.slide}
      tabIndex={0}
      className={cx('lg-carousel lg-base', className)}
      style={style}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false)
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'ArrowRight') move(1)
        else if (e.key === 'ArrowLeft') move(-1)
        else if (e.key === 'Home') setActive(0)
        else if (e.key === 'End') setActive(count - 1)
        else return
        e.preventDefault()
      }}
      onPointerDown={(e) => {
        if ((e.target as Element).closest('button,input,a,select,textarea')) return
        start.current = e.clientX
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onLostPointerCapture={() => {
        start.current = null
      }}
      onPointerUp={(e) => {
        if (start.current != null && Math.abs(e.clientX - start.current) > 34)
          move(e.clientX > start.current ? -1 : 1)
        start.current = null
      }}
    >
      <div
        className="lg-carousel__slide"
        key={index}
        aria-live={playing ? 'off' : 'polite'}
        role="group"
        aria-label={`${msg.slide} ${index + 1} / ${count}`}
      >
        {slides[index]}
      </div>
      {count > 1 && arrows && (
        <>
          <button
            type="button"
            className="lg-plain lg-carousel__prev"
            aria-label={msg.previous}
            disabled={!loop && index === 0}
            onClick={() => move(-1)}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className="lg-plain lg-carousel__next"
            aria-label={msg.next}
            disabled={!loop && index === count - 1}
            onClick={() => move(1)}
          >
            <ChevronRight size={20} />
          </button>
        </>
      )}
      {count > 1 && dots && (
        <div className="lg-carousel__dots">
          {slides.map((_, i) => (
            <button
              type="button"
              key={i}
              aria-label={msg.slide + ' ' + (i + 1)}
              aria-current={i === index ? 'true' : undefined}
              onClick={() => setActive(i)}
            />
          ))}
        </div>
      )}
      {autoplay && !reduce && count > 1 && (
        <button
          type="button"
          className="lg-plain lg-carousel__play"
          aria-label={paused ? msg.play : msg.pause}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
      )}
    </div>
  )
}

export interface GlassImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
  src: string
  alt: string
  fallback?: string
  preview?: boolean
  previewSrc?: string
  onPreviewChange?: (visible: boolean) => void
}
export function GlassImage({
  src,
  alt,
  fallback,
  preview = true,
  previewSrc,
  onPreviewChange,
  className,
  style,
  onError,
  ...rest
}: GlassImageProps) {
  const [failed, setFailed] = useState<string>()
  const [open, setOpen] = useState(false)
  const [scale, setScale] = useState(1)
  const [angle, rotate] = useState(0)
  const panel = useRef<HTMLDivElement>(null)
  const msg = useGlassMessages()
  const current = failed === src ? fallback : src
  const toggle = (next: boolean) => {
    setOpen(next)
    onPreviewChange?.(next)
    if (!next) {
      setScale(1)
      rotate(0)
    }
  }
  useDialog(panel, open, () => toggle(false))
  useEffect(() => {
    setFailed(undefined)
  }, [src, fallback])
  if (!current || failed === '')
    return (
      <span className="lg-image-error lg-base" role="img" aria-label={alt}>
        <ImageOff />
        {alt}
      </span>
    )
  const image = (
    <img
      {...rest}
      src={current}
      alt={alt}
      className={cx('lg-image', className)}
      style={style}
      onError={(e) => {
        setFailed(current === src ? src : '')
        onError?.(e)
      }}
    />
  )
  if (!preview) return image
  return (
    <>
      <button
        className="lg-image-trigger"
        type="button"
        aria-label={msg.preview + ' ' + alt}
        onClick={() => toggle(true)}
      >
        {image}
      </button>
      {open && (
        <GlassPortal>
          <div
            className="lg-lightbox lg-base"
            role="dialog"
            aria-modal="true"
            aria-label={alt || msg.preview}
            ref={panel}
            tabIndex={-1}
            onClick={(e) => {
              if (e.target === e.currentTarget) toggle(false)
            }}
          >
            <img
              src={previewSrc ?? current}
              alt={alt}
              style={{ transform: `rotate(${angle}deg) scale(${scale})` }}
            />
            <GlassSurface className="lg-lightbox__bar" radius={99}>
              <button
                className="lg-plain"
                type="button"
                aria-label={msg.zoomOut}
                disabled={scale <= 0.5}
                onClick={() => setScale((s) => Math.max(0.5, s - 0.25))}
              >
                <ZoomOut size={20} />
              </button>
              <button
                className="lg-plain"
                type="button"
                aria-label={msg.zoomIn}
                disabled={scale >= 4}
                onClick={() => setScale((s) => Math.min(4, s + 0.25))}
              >
                <ZoomIn size={20} />
              </button>
              <button
                className="lg-plain"
                type="button"
                aria-label={msg.rotate}
                onClick={() => rotate((a) => a + 90)}
              >
                <RotateCw size={20} />
              </button>
              <button className="lg-plain" type="button" aria-label={msg.close} onClick={() => toggle(false)}>
                <X size={20} />
              </button>
            </GlassSurface>
          </div>
        </GlassPortal>
      )}
    </>
  )
}

export interface GlassQRCodeProps {
  value: string
  size?: number
  level?: 'L' | 'M' | 'Q' | 'H'
  color?: string
  background?: string
  label?: string
  className?: string
  style?: CSSProperties
}
export function GlassQRCode({
  value,
  size = 164,
  level = 'M',
  color = '#0b1222',
  background = '#fff',
  label,
  className,
  style,
}: GlassQRCodeProps) {
  const msg = useGlassMessages()
  const svg = useRef<SVGSVGElement>(null)
  const [pixelWidth, setPixelWidth] = useState(size)
  const matrix = useMemo(() => {
    try {
      const bytes = new TextEncoder().encode(value)
      if (bytes.length > 2953) return null
      const qr = qrcode(0, level)
      qr.addData(String.fromCharCode(...bytes), 'Byte')
      qr.make()
      const n = qr.getModuleCount()
      let path = ''
      for (let row = 0; row < n; row++) {
        for (let x = 0; x < n; ) {
          if (!qr.isDark(row, x)) {
            x++
            continue
          }
          const from = x
          while (x < n && qr.isDark(row, x)) x++
          path += `M${from + 4} ${row + 4}h${x - from}v1h-${x - from}Z`
        }
      }
      return { path, extent: n + 8 }
    } catch {
      return null
    }
  }, [value, level])
  const valid = !!matrix
  useBrowserLayoutEffect(() => {
    const element = svg.current
    if (!element) return
    // Align every module to device pixels, even inside a responsive container.
    const measure = () =>
      setPixelWidth(Math.round(element.getBoundingClientRect().width * (window.devicePixelRatio || 1)))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [valid])
  if (!matrix)
    return (
      <span role="alert" className="lg-inline lg-error">
        <CircleAlert size={17} />
        {msg.invalidCode}
      </span>
    )
  const span = Math.max(matrix.extent, pixelWidth)
  const moduleSize = Math.floor(span / matrix.extent)
  const padding = Math.floor((span - matrix.extent * moduleSize) / 2)
  return (
    <svg
      ref={svg}
      role="img"
      aria-label={label ?? msg.code}
      className={cx('lg-qr', className)}
      viewBox={`0 0 ${span} ${span}`}
      width={size}
      height={size}
      style={style}
      shapeRendering="crispEdges"
    >
      <rect width="100%" height="100%" fill={background} />
      <path transform={`translate(${padding} ${padding}) scale(${moduleSize})`} d={matrix.path} fill={color} />
    </svg>
  )
}
