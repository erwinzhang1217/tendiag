import { expect, test } from '@playwright/test'

// Clear localStorage so each run starts from the shipped fixture.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.clear())
})

test('Save downloads a .tend.json; Open restores it into a fresh session', async ({ page }) => {
  await page.goto('/')

  const downloadPromise = page.waitForEvent('download')
  await page.getByTestId('btn-save-doc').click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toContain('.tend.json')

  const path = await download.path()
  if (!path) throw new Error('download failed to land on disk')
  const fs = await import('node:fs/promises')
  const body = await fs.readFile(path, 'utf-8')
  const parsed = JSON.parse(body)
  expect(parsed.version).toBe('1.0')
  expect(parsed.nodes.length).toBe(9)

  // Delete a node in the UI.
  await page.locator('[data-testid="node-c00"]').click()
  await page.getByTestId('btn-delete').click()
  await expect(page.locator('[data-testid="node-c00"]')).toHaveCount(0)

  // Re-open the file via the hidden input.
  const input = page.getByTestId('file-input')
  await input.setInputFiles(path)

  await expect(page.locator('[data-testid="node-c00"]')).toBeVisible()
})
