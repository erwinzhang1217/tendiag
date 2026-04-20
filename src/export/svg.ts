/**
 * Clone the provided SVG, remove interaction-only elements, add an XML
 * namespace, and return a serialized string ready to save as a .svg file.
 */
export function svgToString(source: SVGSVGElement): string {
  const cloned = source.cloneNode(true) as SVGSVGElement
  cloned.querySelectorAll('[data-testid^="handle-"]').forEach(el => el.remove())
  if (!cloned.getAttribute('xmlns')) {
    cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  }
  const serializer = new XMLSerializer()
  return serializer.serializeToString(cloned)
}
