import { expect, type Page, type TestInfo } from '@playwright/test'

const desktopSizes = [{ width: 1366, height: 768 }, { width: 1280, height: 720 }]

export async function captureAtDesktopSizes(page: Page, info: TestInfo, name: string) {
  if (process.env.SELINE_VISUAL_EVIDENCE !== '1') return
  for (const size of desktopSizes) {
    await page.setViewportSize(size)
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect.poll(() => page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }))).toEqual(size)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
    await page.screenshot({ path: info.outputPath(`${name}-${size.width}x${size.height}.png`), animations: 'disabled' })
  }
}
