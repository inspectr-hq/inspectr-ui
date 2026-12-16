import { chromium, expect } from '@playwright/test';
import { mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
const browser = await chromium.launch({ channel: 'chrome' });
const root = 'http://127.0.0.1:4173';
mkdirSync('qa', { recursive: true });
const errors = [];
try {
  for (const [theme, width] of [
    ['light', 1486],
    ['dark', 1487]
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 1058 }, deviceScaleFactor: 1 });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(root + '/?fixture=reference&theme=' + theme);
    await expect(page.getByRole('heading', { name: '/mcp/tools/call', exact: true })).toBeVisible();
    await page.screenshot({ animations: 'disabled', path: 'qa/implemented-' + theme + '.png' });
    copyFileSync(
      '../concepts/signal-footer-v7/signal-footer-' + theme + '.png',
      'qa/reference-' + theme + '.png'
    );
    writeFileSync(
      'qa/compare-' + theme + '.html',
      '<!doctype html><html><head><style>body{margin:0;font:14px Arial;display:flex;background:#e5e7eb}.panel{width:' +
        width +
        'px;flex-shrink:0}h2{height:32px;margin:0;padding:8px 16px;box-sizing:border-box}img{display:block;width:' +
        width +
        'px;height:1058px}</style></head><body><div class="panel"><h2>V7 reference</h2><img src="reference-' +
        theme +
        '.png"></div><div class="panel"><h2>Prototype</h2><img src="implemented-' +
        theme +
        '.png"></div></body></html>'
    );
    await page.getByRole('button', { name: 'Size breakdown', exact: true }).click();
    await page.screenshot({ animations: 'disabled', path: 'qa/size-popover-' + theme + '.png' });
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Collapse request details', exact: true }).click();
    await page.screenshot({ animations: 'disabled', path: 'qa/collapsed-' + theme + '.png' });
    await page.getByRole('button', { name: 'Expand request details', exact: true }).click();
    await page.getByRole('radio', { name: 'List view', exact: true }).click();
    await page.screenshot({ animations: 'disabled', path: 'qa/list-' + theme + '.png' });
    await page.close();
    const compare = await browser.newPage({
      viewport: { width: width * 2, height: 1090 },
      deviceScaleFactor: 1
    });
    await compare.goto(root + '/qa/compare-' + theme + '.html');
    await compare.screenshot({ animations: 'disabled', path: 'qa/comparison-' + theme + '.png' });
    // Focused evidence at 1:1 density, from the combined browser-rendered comparison.
    await compare.screenshot({
      animations: 'disabled',
      path: 'qa/comparison-footer-' + theme + '.png',
      clip: { x: 0, y: 992, width: width * 2, height: 98 }
    });
    writeFileSync(
      'qa/focused-' + theme + '.html',
      '<!doctype html><html><head><style>body{margin:0;display:flex;font:14px Arial;background:#e5e7eb}.panel{width:910px;flex-shrink:0}h2{height:32px;margin:0;padding:8px 16px;box-sizing:border-box}.crop{width:910px;height:520px;overflow:hidden}img{display:block;max-width:none;width:' +
        width +
        'px;height:1058px;position:relative;left:-576px;top:-48px}</style></head><body><div class="panel"><h2>V7 inspector reference</h2><div class="crop"><img src="reference-' +
        theme +
        '.png"></div></div><div class="panel"><h2>Prototype inspector</h2><div class="crop"><img src="implemented-' +
        theme +
        '.png"></div></div></body></html>'
    );
    await compare.setViewportSize({ width: 1820, height: 552 });
    await compare.goto(root + '/qa/focused-' + theme + '.html');
    await compare.screenshot({
      animations: 'disabled',
      path: 'qa/comparison-inspector-' + theme + '.png'
    });
    await compare.close();
  }
  const page = await browser.newPage({ viewport: { width: 1486, height: 1058 } });
  await page.goto(root);
  await page.getByRole('button', { name: 'View trace', exact: true }).click();
  await page.screenshot({ animations: 'disabled', path: 'qa/trace-light.png' });
  await page.getByRole('button', { name: 'Back to request history', exact: true }).click();
  await page.getByRole('button', { name: 'Next page', exact: true }).click();
  await page.getByRole('button', { name: 'Inspect GET /events/checkouts' }).click();
  await page.getByRole('tab', { name: 'Response', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Response', exact: true })).toHaveCSS(
    'color',
    'rgb(18, 75, 197)'
  );
  await page.screenshot({ animations: 'disabled', path: 'qa/sse-light.png' });
  await page.getByRole('button', { name: 'Inspect POST /mcp/stream' }).click();
  await page.getByRole('tab', { name: 'MCP', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'MCP', exact: true })).toHaveCSS(
    'color',
    'rgb(18, 75, 197)'
  );
  await page.screenshot({ animations: 'disabled', path: 'qa/mcp-stream-light.png' });
  await page.setViewportSize({ width: 430, height: 932 });
  await page.getByRole('button', { name: 'Inspect POST /mcp/stream' }).click();
  await page.screenshot({ animations: 'disabled', path: 'qa/narrow-details-light.png' });
  await page.getByRole('button', { name: 'Back to operations', exact: true }).click();
  await page.screenshot({ animations: 'disabled', path: 'qa/narrow-operations-light.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  console.log('Captured both themes, comparisons and protocol/responsive states.');
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
