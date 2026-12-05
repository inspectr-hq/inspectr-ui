import { chromium, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const stage = process.argv[2] || 'after';
const browser = await chromium.launch({ channel: 'chrome' });
const metrics = [];
mkdirSync('qa/density', { recursive: true });
try {
  for (const [theme, width, height] of [
    ['light', 1486, 1058],
    ['dark', 1487, 1058],
    ['light', 1280, 800],
    ['light', 1024, 768]
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:4173/?fixture=reference&theme=' + theme);
    await expect(page.getByRole('button', { name: 'Inspect POST /mcp/tools/call' })).toBeVisible();
    const values = await page.evaluate(() => {
      const result = {};
      for (const [name, selector] of Object.entries({
        header: '.workspace-header',
        listRow: '.operations-table tbody tr:has(.row-select)',
        search: '.search-field input',
        summary: '.operation-summary',
        tabs: '.inspector-tabs > [role="tablist"]',
        section: '[data-slot="accordion-trigger"]',
        code: '.code-surface',
        inspector: '.operation-inspector'
      })) {
        const el = document.querySelector(selector);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const c = getComputedStyle(el);
        result[name] = {
          x: r.x,
          y: r.y,
          width: r.width,
          height: r.height,
          fontSize: c.fontSize,
          lineHeight: c.lineHeight
        };
      }
      result.pageOverflow = document.documentElement.scrollWidth > innerWidth;
      return result;
    });
    metrics.push({ stage, theme, width, height, values });
    await page.screenshot({
      animations: 'disabled',
      path: 'qa/density/' + stage + '-' + theme + '-' + width + '.png'
    });
    await page.close();
  }
  writeFileSync('qa/density/' + stage + '-metrics.json', JSON.stringify(metrics, null, 2));
  if (stage === 'after') {
    const html =
      '<!doctype html><html><head><style>body{margin:0;display:flex;background:#e5e7eb;font:14px Arial}.panel{width:1280px;flex-shrink:0}h2{margin:0;height:32px;box-sizing:border-box;padding:8px 16px}img{display:block;width:1280px;height:800px}</style></head><body><div class="panel"><h2>Before: roomy prototype</h2><img src="before-light-1280.png"></div><div class="panel"><h2>After: compact workbench</h2><img src="after-light-1280.png"></div></body></html>';
    writeFileSync('qa/density/comparison.html', html);
    const page = await browser.newPage({
      viewport: { width: 2560, height: 832 },
      deviceScaleFactor: 1
    });
    await page.goto('http://127.0.0.1:4173/qa/density/comparison.html');
    await page.screenshot({ animations: 'disabled', path: 'qa/density/comparison.png' });
    await page.close();
  }
  console.log(JSON.stringify(metrics));
} finally {
  await browser.close();
}
