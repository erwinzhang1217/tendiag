import { expect, test } from '@playwright/test'

test('CTMRG fixture renders 9 nodes and 12 bonds', async ({ page }) => {
  await page.goto('/')

  // Title present in toolbar brand.
  await expect(page.getByTestId('toolbar')).toContainText('tendiag')

  // All 9 nodes rendered as circles with testid node-<id>.
  const nodeIds = ['c00', 'c02', 'c20', 'c22', 't01', 't21', 't10', 't12', 'a11']
  for (const id of nodeIds) {
    await expect(page.locator(`[data-testid="node-${id}"]`)).toBeVisible()
  }

  // 12 bond paths rendered in the SVG.
  const paths = page.locator('svg.canvas path')
  await expect(paths).toHaveCount(12)

  // Label "a" for the site tensor is present.
  await expect(page.locator('svg.canvas text').filter({ hasText: 'a' })).toBeVisible()
})
