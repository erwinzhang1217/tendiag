import { svgToString } from './svg'

export interface PngOptions {
  /** Output scale. Default 2 — retina-quality for modest paper figures. */
  scale?: number
}

/**
 * Rasterize an SVG element to a PNG Blob via an offscreen canvas.
 *
 * Pipeline: SVG → serialized XML → data URL → HTMLImageElement → canvas.
 * The canvas size is the SVG's bounding box × `scale`, so the output
 * preserves crispness at the chosen rendering resolution.
 */
export async function pngFromSvg(
  svg: SVGSVGElement,
  options: PngOptions = {},
): Promise<Blob> {
  const scale = options.scale ?? 2
  const xml = svgToString(svg)
  const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(svgBlob)
  try {
    const img = await loadImage(url)
    const box = svg.getBoundingClientRect()
    const canvas = document.createElement('canvas')
    canvas.width  = Math.max(1, Math.round(box.width  * scale))
    canvas.height = Math.max(1, Math.round(box.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2D canvas context unavailable')
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.drawImage(img, 0, 0, box.width, box.height)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(b => b ? resolve(b) : reject(new Error('PNG encode failed')), 'image/png')
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to load SVG as image'))
    img.src = src
  })
}
