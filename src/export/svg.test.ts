import { describe, expect, it } from 'vitest'
import { svgToString } from './svg'

describe('svgToString', () => {
  it('serializes an SVG element with xml namespace', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 100 100')
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    rect.setAttribute('width', '50')
    rect.setAttribute('height', '50')
    svg.appendChild(rect)
    const out = svgToString(svg)
    expect(out).toContain('xmlns="http://www.w3.org/2000/svg"')
    expect(out).toContain('viewBox="0 0 100 100"')
    expect(out).toContain('<rect')
  })

  it('strips resize-handle elements', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const keepMe = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    keepMe.setAttribute('data-testid', 'node-n1')
    const stripMe = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    stripMe.setAttribute('data-testid', 'handle-0')
    svg.appendChild(keepMe)
    svg.appendChild(stripMe)
    const out = svgToString(svg)
    expect(out).toContain('data-testid="node-n1"')
    expect(out).not.toContain('handle-0')
  })

  it('does not mutate the source SVG', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const handle = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    handle.setAttribute('data-testid', 'handle-0')
    svg.appendChild(handle)
    svgToString(svg)
    expect(svg.querySelector('[data-testid="handle-0"]')).not.toBeNull()
  })
})
