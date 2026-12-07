// Saves a full-page screenshot of the latest Playwright HTML report.
// Usage: node scripts/screenshot-report.js <name>   e.g. regression-result
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('@playwright/test');

(async () => {
  const name = process.argv[2] || 'test-result';
  const report = path.resolve(__dirname, '..', 'playwright-report', 'index.html');
  const out = path.resolve(__dirname, '..', 'screenshots', `${name}.png`);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto(pathToFileURL(report).href);
  await page.getByText(/passed|failed/i).first().waitFor();
  await page.screenshot({ path: out, fullPage: true });
  await browser.close();
  console.log(`Screenshot saved to ${out}`);
})();
