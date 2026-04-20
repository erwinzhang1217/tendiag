import { expect, test } from '@playwright/test'

test('fixture matches CTMRG 3x3; callout appears with Apply button', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('match-callout')).toBeVisible()
  await expect(page.getByTestId('match-callout')).toContainText('CTMRG 3×3')
})

test('Apply template restores a jiggled node to its canonical position', async ({ page }) => {
  await page.goto('/')

  const node = page.locator('[data-testid="node-c00"]')
  const box = await node.boundingBox()
  if (!box) throw new Error('expected node-c00 to be visible')
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  await node.dispatchEvent('pointerdown', {
    pointerId: 1, pointerType: 'mouse', button: 0,
    clientX: cx, clientY: cy, bubbles: true,
  })
  await node.dispatchEvent('pointermove', {
    pointerId: 1, pointerType: 'mouse',
    clientX: cx + 40, clientY: cy + 30, bubbles: true,
  })
  await node.dispatchEvent('pointerup', {
    pointerId: 1, pointerType: 'mouse', button: 0,
    clientX: cx + 40, clientY: cy + 30, bubbles: true,
  })

  await expect(page.getByTestId('match-callout')).toContainText('CTMRG 3×3')

  await page.getByTestId('btn-apply-template').click()

  // After apply, the document is canonical → Standardize button is disabled.
  await expect(page.getByTestId('btn-standardize')).toBeDisabled()

  // Undo restores the jiggled state → Standardize enables again.
  await page.getByTestId('btn-undo').click()
  await expect(page.getByTestId('btn-standardize')).toBeEnabled()
})
