import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react'
import { getDisplacementMap, supportsRefraction } from '../lib/displacement'
import { useGlassConfig } from '../config/GlassConfigProvider'
import { observeSize } from '../lib/observeSize'

// Portals inherit React context but have their own backdrop outside the card.
export const FlatGlassRoot = createContext<RefObject<HTMLElement | null> | null>(null)

export interface LiquidGlassOptions {
  /** Corner radius in px. Use a large number (e.g. 999) for pills. */
  radius?: number
  /** Backdrop blur in px. */
  blur?: number
  /** Refraction strength in px. 0 turns it off. Chromium only. */
  refraction?: number
  /** Width of the bending rim in px. Defaults to 30% of the shorter side, max 32. */
  bezel?: number
  /** Backdrop saturation multiplier. */
  saturation?: number
  /** Glass tint, any CSS color. Leave empty for the theme default. */
  tint?: string
}

export interface LiquidGlass<T extends HTMLElement> {
  ref: Ref<T>
  style: CSSProperties
  /** Must be rendered inside the element — it holds the SVG filter. */
  filter: ReactNode
}

export function useLiquidGlass<T extends HTMLElement = HTMLDivElement>(
  options: LiquidGlassOptions = {},
): LiquidGlass<T> {
  const { tokens } = useGlassConfig()
  const { bezel, tint } = options
  const radius = options.radius === 999 ? 999 : (tokens?.radius ?? options.radius ?? 24)
  const blur = (options.blur ?? 10) * (tokens?.blur ?? 1)
  const refraction = (options.refraction ?? 36) * (tokens?.refraction ?? 1)
  const saturation = options.saturation ?? tokens?.saturation ?? 1.7

  const rawId = useId()
  const filterId = `lg-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const flatRoot = useContext(FlatGlassRoot)
  const [node, setNode] = useState<T | null>(null)
  const [map, setMap] = useState<string | null>(null)
  const enabled = refraction > 0
  const ref = useCallback(
    (el: T | null) => {
      setNode(el && enabled && supportsRefraction() ? el : null)
    },
    [enabled],
  )

  useEffect(() => {
    if (!node || flatRoot?.current?.contains(node)) {
      setMap(null)
      return
    }
    let version = 0
    let timer: number | undefined
    let width: number | undefined
    let height: number | undefined
    const stop = observeSize(node, (w, h) => {
      if (w === width && h === height) return
      const initial = !width || !height
      width = w
      height = h
      const request = ++version
      window.clearTimeout(timer)
      if (!w || !h) {
        setMap(null)
        return
      }
      const update = () => {
        const texture = getDisplacementMap(w, h, radius, blur, bezel)
        setMap(texture.url)
        texture.ready?.then((url) => {
          if (version === request) setMap(url)
        })
      }
      // The existing map stretches with the box during resize and accordion animations.
      if (initial) update()
      else timer = window.setTimeout(update, 90)
    })
    return () => {
      version++
      window.clearTimeout(timer)
      stop()
    }
  }, [node, flatRoot, radius, blur, bezel])

  const texture = enabled && node ? map : null
  const blurPart = `blur(${blur}px) saturate(${saturation})`
  const style: CSSProperties = {
    ['--lg-radius' as string]: `${radius}px`,
    ...(tint ? { ['--lg-tint' as string]: tint } : null),
    backdropFilter: texture ? `url(#${filterId}) ${blurPart}` : blurPart,
    WebkitBackdropFilter: blurPart,
  }

  const filter = useMemo(() => {
    if (!texture) return null
    return (
      <svg className="lg-filter" aria-hidden="true" focusable="false">
        <filter
          id={filterId}
          x="0"
          y="0"
          width="1"
          height="1"
          filterUnits="objectBoundingBox"
          colorInterpolationFilters="sRGB"
        >
          <feImage href={texture} preserveAspectRatio="none" result="map" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="map"
            scale={-refraction}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
    )
  }, [texture, filterId, refraction])

  return { ref, style, filter }
}
