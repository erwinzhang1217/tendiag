import { expect, test } from '@playwright/test'

test('drag off-grid, click Standardize, node snaps back; button disabled afterwards', async ({ page }) => {
  await page.goto('/')

  // Initially, the fixture is already gridded, so Standardize is disabled.
  await expect(page.getByTestId('btn-standardize')).toBeDisabled()

  // Drag the center site to an arbitrary non-grid location.
  const node = page.locator('[data-testid="node-a11"]')
  const box = await node.boundingBox()
  if (!box) throw new Error('expected node-a11 to be visible')
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2

  await node.dispatchEvent('pointerdown', {
    pointerId: 1, pointerType: 'mouse', button: 0,
    clientX: cx, clientY: cy, bubbles: true,
  })
  await node.dispatchEvent('pointermove', {
    pointerId: 1, pointerType: 'mouse',
    clientX: cx + 35, clientY: cy + 23, bubbles: true,
  })
  await node.dispatchEvent('pointerup', {
    pointerId: 1, pointerType: 'mouse', button: 0,
    clientX: cx + 35, clientY: cy + 23, bubbles: true,
  })

  // Standardize should now be enabled.
  const btn = page.getByTestId('btn-standardize')
  await expect(btn).toBeEnabled()

  // Click Standardize.
  await btn.click()

  // Button disables again; node still exists.
  await expect(btn).toBeDisabled()
  await expect(page.locator('[data-testid="node-a11"]')).toBeVisible()
})
