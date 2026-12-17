// Screenshots for a visual check: node tools/shots.mjs [url] [outdir]
import { chromium } from 'playwright-core'

const url = process.argv[2] || 'http://localhost:8765/'
const out = process.argv[3] || '/tmp'
const browser = await chromium.launch({ channel: 'chrome' })
for (const scheme of ['light', 'dark']) {
  for (const [name, opts] of [['desk', { viewport: { width: 1440, height: 1000 } }], ['mob', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
    const page = await browser.newPage({ ...opts, colorScheme: scheme })
    await page.goto(url, { waitUntil: 'networkidle' })
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    console.log(name, scheme, 'horizontal overflow px:', over)
    await page.screenshot({ path: `${out}/${name}-${scheme}.png` })
    const ref = page.locator('.refs').nth(12)
    await ref.scrollIntoViewIfNeeded()
    await ref.locator('xpath=ancestor::li[1]//button[contains(@class,"pt-text")]').click()
    await ref.click()
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${out}/${name}-${scheme}-pop.png` })
    await page.close()
  }
}
await browser.close()
