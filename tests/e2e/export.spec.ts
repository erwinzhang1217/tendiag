import { expect, test } from '@playwright/test'

test('Export → TikZ downloads a .tex file containing the tikzpicture', async ({ page }) => {
  await page.goto('/')

  await page.getByTestId('btn-export').click()

  const downloadPromise = page.waitForEvent('download')
  await page.getByTestId('btn-export-tikz').click()
  const download = await downloadPromise

  // Fixture matches CTMRG 3×3 → filename is derived from the template name.
  expect(download.suggestedFilename()).toBe('ctmrg-3x3.tex')

  const stream = await download.createReadStream()
  let body = ''
  for await (const chunk of stream as unknown as AsyncIterable<Buffer>) {
    body += chunk.toString('utf-8')
  }

  expect(body).toContain('\\begin{tikzpicture}')
  expect(body).toContain('\\end{tikzpicture}')
  expect(body).toContain('tensor/.style')
  const filldrawMatches = body.match(/\\filldraw\[tensor/g) ?? []
  expect(filldrawMatches.length).toBeGreaterThanOrEqual(9)
})
