import { chromium, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const browser = await chromium.launch({ channel: 'chrome' });
const root = 'http://127.0.0.1:4173';
const folder = 'qa/trace-restored';
const errors = [];
const layouts = [];
mkdirSync(folder, { recursive: true });
async function capture(page, name) {
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(1, 48);
  await page.screenshot({ path: `${folder}/${name}.png`, animations: 'disabled' });
  const fit = await page.evaluate(() => ({
    width: innerWidth,
    pageOverflow: document.documentElement.scrollWidth > innerWidth,
    overflowingPanels: [
      ...document.querySelectorAll('.trace-timeline-panel, .trace-inspector-panel')
    ]
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.className)
  }));
  layouts.push({ name, ...fit });
  expect(fit.pageOverflow).toBe(false);
  expect(fit.overflowingPanels).toEqual([]);
}
async function openTrace(operation = 'op-mcp-inventory', width = 1486) {
  const page = await browser.newPage({ viewport: { width, height: width < 600 ? 932 : 1058 } });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${root}/?theme=light&view=trace&operation=${operation}`);
  await page.getByRole('heading', { name: 'Trace timeline', exact: true }).waitFor();
  return page;
}
try {
  const page = await openTrace();
  await capture(page, 'mcp-light');
  await page.getByRole('tab', { name: 'Raw', exact: true }).click();
  await capture(page, 'mcp-raw-light');
  await page.getByRole('button', { name: 'Trace step 1: initialize', exact: true }).click();
  await capture(page, 'session-light');
  await page.getByRole('button', { name: 'Trace step 2: tools/list', exact: true }).click();
  await capture(page, 'tools-list-light');
  await page.getByRole('button', { name: 'Filter trace operations', exact: true }).click();
  await capture(page, 'filters-light');
  await page.getByLabel('Trace path', { exact: true }).fill('no-matching-path');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await capture(page, 'empty-light');
  await page.close();

  const http = await openTrace('op-payment-webhook');
  await capture(http, 'http-light');
  for (const name of ['Request', 'Response', 'Request headers (2)']) {
    await http.getByRole('button', { name, exact: true }).click();
  }
  await capture(http, 'http-expanded-light');
  await http.close();

  const stream = await openTrace('op-mcp-stream');
  await stream.getByRole('tab', { name: 'Raw', exact: true }).click();
  await stream.getByRole('button', { name: 'Transport events (1)', exact: true }).click();
  await capture(stream, 'mcp-sse-light');
  await stream.close();

  for (const width of [1280, 1024, 430]) {
    const responsive = await openTrace('op-mcp-inventory', width);
    await capture(responsive, `mcp-${width}`);
    if (width === 430) {
      await responsive
        .getByRole('button', { name: 'Trace step 1: initialize', exact: true })
        .click();
      await capture(responsive, 'narrow-inspector-light');
    }
    await responsive.close();
  }
  const history = await browser.newPage({ viewport: { width: 1486, height: 1058 } });
  await history.goto(root + '/?theme=light');
  await history.getByRole('button', { name: 'View trace', exact: true }).waitFor();
  await capture(history, 'history-unchanged-light');
  await history.close();

  writeFileSync(
    `${folder}/comparison.html`,
    '<!doctype html><html><head><style>body{margin:0;display:flex;background:#edf0f4;font:14px Arial}section{flex:0 0 1486px}h2{box-sizing:border-box;margin:0;height:32px;padding:6px 16px;font-size:14px}img{display:block;width:1486px;height:1058px}</style></head><body><section><h2>Original MCP tracing, structural reference</h2><img src="../trace-review/original-mcp.png"></section><section><h2>Restored prototype with approved light styling</h2><img src="mcp-light.png"></section></body></html>'
  );
  const comparison = await browser.newPage({ viewport: { width: 2972, height: 1090 } });
  await comparison.goto(root + '/' + folder + '/comparison.html');
  await comparison.screenshot({ path: `${folder}/comparison.png`, animations: 'disabled' });
  await comparison.close();
  writeFileSync(`${folder}/layout-metrics.json`, JSON.stringify(layouts, null, 2));
  expect(errors).toEqual([]);
  console.log(
    'Captured trace variants, reference comparison and responsive states without overflow.'
  );
} finally {
  await browser.close();
}
