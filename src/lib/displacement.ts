/**
 * Builds the displacement map used by the refraction filter.
 *
 * Red encodes horizontal offset, green encodes vertical offset, 50% grey
 * means "no offset". The map is neutral in the middle and ramps up towards
 * the rim, so the backdrop bends only near the edges — like light passing
 * through the rounded bezel of a thick piece of glass.
 */
function createDisplacementMap(width: number, height: number, radius: number, bezel: number): string {
  const w = Math.max(1, Math.round(width))
  const h = Math.max(1, Math.round(height))
  const r = Math.min(radius, w / 2, h / 2)
  const b = Math.min(bezel, w / 2, h / 2)
  const innerR = Math.max(0, r - b)

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<linearGradient id="x" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient>
<linearGradient id="y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#0f0"/></linearGradient>
<filter id="s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${(b / 2.5).toFixed(2)}"/></filter>
</defs>
<rect width="${w}" height="${h}" fill="rgb(128,128,128)"/>
<rect width="${w}" height="${h}" rx="${r}" fill="url(#x)"/>
<rect width="${w}" height="${h}" rx="${r}" fill="url(#y)" style="mix-blend-mode:screen"/>
<rect x="${b}" y="${b}" width="${w - b * 2}" height="${h - b * 2}" rx="${innerR}" fill="rgb(128,128,128)" filter="url(#s)"/>
</svg>`

  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

// A bitmap keeps Chromium from re-laying out the embedded SVG on every paint.
// Limit both the number of retained images and the size of each raster.
type Texture = { url: string; ready?: Promise<string> }
const maps = new Map<string, Texture>()
const maxMaps = 64
const maxPixels = 256 * 256

function idle() {
  return new Promise<void>((resolve) => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(() => resolve(), { timeout: 1000 })
    else setTimeout(resolve, 0)
  })
}

async function rasterize(svg: string, width: number, height: number, detail: number): Promise<string> {
  await idle()
  const image = new Image()
  image.src = svg
  await image.decode()
  await idle()
  const canvas = document.createElement('canvas')
  const scale = Math.min(detail, Math.sqrt(maxPixels / (width * height)), 512 / Math.max(width, height))
  canvas.width = Math.max(1, Math.floor(width * scale))
  canvas.height = Math.max(1, Math.floor(height * scale))
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return svg
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const png = canvas.toDataURL()
  return png === 'data:,' ? svg : png
}

export function getDisplacementMap(
  width: number,
  height: number,
  radius: number,
  blur: number,
  bezel?: number,
): Texture {
  const side = Math.min(width, height)
  const r = Math.max(0, Math.min(radius, side / 2))
  const rim = Math.max(0, Math.min(bezel ?? Math.min(32, side * 0.3), side / 2))
  // Keep sharp lenses at full detail. For frosted surfaces, aim for at
  // least four samples per blur radius and eight across the bending rim.
  const detail = Math.min(1, Math.max(4 / Math.max(1, blur), 8 / Math.max(1, rim)))
  const key = [width, height, r, rim, detail].join(':')
  const hit = maps.get(key)
  if (hit) {
    maps.delete(key)
    maps.set(key, hit)
    return hit
  }

  // Use the vector immediately. If decoding or canvas export is unavailable,
  // keep it. All surfaces with matching geometry share the same pending work.
  const svg = createDisplacementMap(width, height, r, rim)
  const map: Texture = { url: svg }
  map.ready = rasterize(svg, width, height, detail)
    .catch(() => svg)
    .then((url) => {
      map.url = url
      map.ready = undefined
      return url
    })
  if (maps.size >= maxMaps) maps.delete(maps.keys().next().value!)
  maps.set(key, map)
  return map
}

let refractionSupport: boolean | undefined

/**
 * SVG filters inside `backdrop-filter` only render in Chromium today.
 * Safari and Firefox fall back to blur + saturation.
 */
export function supportsRefraction(): boolean {
  if (refractionSupport !== undefined) return refractionSupport
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  refractionSupport = /Chrome\/|Chromium\/|Edg\//.test(ua) && !/Firefox\//.test(ua)
  return refractionSupport
}
