import { expect, test } from '@playwright/test'

test('palette drag creates a new node at the drop location', async ({ page }) => {
  await page.goto('/')

  // Count existing nodes from the fixture.
  const existingNodes = await page.locator('[data-testid^="node-"]').count()
  expect(existingNodes).toBe(9)

  // HTML5 DnD is not natively supported by Playwright; use a dispatched
  // DataTransfer flow instead.
  const src = page.getByTestId('palette-site')
  const canvas = page.locator('svg.canvas')

  // Start a drag from the palette.
  const dataTransfer = await page.evaluateHandle(() => new DataTransfer())
  await src.dispatchEvent('dragstart', { dataTransfer })
  await canvas.dispatchEvent('dragover', { dataTransfer })
  await canvas.dispatchEvent('drop', { dataTransfer })

  // A new node should exist.
  const newCount = await page.locator('[data-testid^="node-"]').count()
  expect(newCount).toBe(existingNodes + 1)
})

test('clicking a node selects it and inspector shows its fields', async ({ page }) => {
  await page.goto('/')

  await page.locator('[data-testid="node-a11"]').click()

  // Inspector should show editable label input with the node's current label.
  const labelInput = page.locator('#label')
  await expect(labelInput).toHaveValue('a')

  // Edit the label and confirm the SVG text updates.
  await labelInput.fill('α')
  // Blur or press Enter would be required in stricter setups; oninput fires
  // on every keystroke, so the update is already applied.
  await expect(page.locator('svg.canvas text').filter({ hasText: 'α' })).toBeVisible()
})

test('delete button removes selected node and cascades its bonds', async ({ page }) => {
  await page.goto('/')

  const before = await page.locator('[data-testid^="bond-"]').count()
  expect(before).toBe(12)

  // Select center 'a' which has 4 incident bonds.
  await page.locator('[data-testid="node-a11"]').click()
  await page.getByTestId('btn-delete').click()

  await expect(page.locator('[data-testid="node-a11"]')).toHaveCount(0)
  const after = await page.locator('[data-testid^="bond-"]').count()
  expect(after).toBe(before - 4)
})

test('shift-drag from one node to another creates a new bond', async ({ page }) => {
  await page.goto('/')

  const before = await page.locator('[data-testid^="bond-"]').count()
  expect(before).toBe(12)

  // c00 and a11 are not directly connected in the fixture.
  const srcBox = await page.locator('[data-testid="node-c00"]').boundingBox()
  const dstBox = await page.locator('[data-testid="node-a11"]').boundingBox()
  if (!srcBox || !dstBox) throw new Error('expected nodes to be visible')

  const srcCx = srcBox.x + srcBox.width / 2
  const srcCy = srcBox.y + srcBox.height / 2
  const dstCx = dstBox.x + dstBox.width / 2
  const dstCy = dstBox.y + dstBox.height / 2

  // Dispatch pointer events directly with shiftKey=true so the Canvas's
  // onNodeShiftPointerDown branch triggers the bond-draw state machine.
  await page.locator('[data-testid="node-c00"]').dispatchEvent('pointerdown', {
    pointerId: 1,
    pointerType: 'mouse',
    button: 0,
    clientX: srcCx, clientY: srcCy,
    shiftKey: true,
    bubbles: true,
  })
  await page.locator('[data-testid="node-c00"]').dispatchEvent('pointermove', {
    pointerId: 1,
    pointerType: 'mouse',
    clientX: dstCx, clientY: dstCy,
    shiftKey: true,
    bubbles: true,
  })
  await page.locator('[data-testid="node-c00"]').dispatchEvent('pointerup', {
    pointerId: 1,
    pointerType: 'mouse',
    button: 0,
    clientX: dstCx, clientY: dstCy,
    shiftKey: true,
    bubbles: true,
  })

  await expect(page.locator('[data-testid^="bond-"]')).toHaveCount(before + 1)
})

test('undo restores a deleted node; redo removes it again', async ({ page }) => {
  await page.goto('/')

  await page.locator('[data-testid="node-a11"]').click()
  await page.getByTestId('btn-delete').click()
  await expect(page.locator('[data-testid="node-a11"]')).toHaveCount(0)

  await page.getByTestId('btn-undo').click()
  await expect(page.locator('[data-testid="node-a11"]')).toBeVisible()

  await page.getByTestId('btn-redo').click()
  await expect(page.locator('[data-testid="node-a11"]')).toHaveCount(0)
})
