import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { launchBrowser } from './browser.mjs';
import { useOfflineAssets } from './offline.mjs';

const base = process.env.STORYBOOK_URL || 'http://127.0.0.1:6106';
const output = 'artifacts/phase7/mcp-stream-badges';
await mkdir(output, { recursive: true });
const browser = await launchBrowser();
const report = { passed: false, checks: [], accessibility: {}, errors: [] };
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    colorScheme: 'light',
    reducedMotion: 'reduce'
  });
  await useOfflineAssets(context, base, report.errors);
  const page = await context.newPage();
  page.on('pageerror', (error) => report.errors.push(error.message));
  const scan = async (name) => {
    const result = await new AxeBuilder({ page })
      .include('#storybook-root')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    report.accessibility[name] = result.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map((n) => n.target)
    }));
    assert.equal(
      result.violations.length,
      0,
      `${name}: ${JSON.stringify(report.accessibility[name])}`
    );
  };
  await page.goto(`${base}/iframe.html?id=apps-workspace-workspace--mcp-stream&viewMode=story`);
  await expect(page.getByRole('heading', { name: '/mcp/stream', exact: true })).toBeVisible();
  const mcp = page.getByRole('button', { name: 'Inspect MCP tool details', exact: true });
  const sse = page.getByRole('button', { name: 'SSE', exact: true });
  await expect(mcp).toBeVisible();
  await expect(sse).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Response', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await expect(page.getByRole('tab', { name: 'Events', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await scan('stream-response');
  await page.screenshot({ path: `${output}/response.png` });
  await mcp.click();
  await expect(page.getByRole('tab', { name: 'MCP', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await expect(page.getByText('lookup_inventory', { exact: true })).toBeVisible();
  await expect(page.getByText('tools/call', { exact: true })).toBeVisible();
  await scan('mcp-details');
  await page.screenshot({ path: `${output}/mcp.png` });
  await sse.click();
  await expect(page.getByRole('tab', { name: 'Response', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await page.getByLabel('List view', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Search requests' }).fill('/mcp/stream');
  await expect(
    page
      .locator('li')
      .filter({ has: page.getByText('/mcp/stream', { exact: true }) })
      .getByText('MCP', { exact: true })
  ).toBeVisible();
  await scan('history-list');
  report.checks.push(
    'MCP TOOL and SSE badges, independent tab navigation, Events default and MCP list classification'
  );
  await page.goto(
    `${base}/iframe.html?id=apps-tracing-tracingapp--prototype-mcp-trace&viewMode=story`
  );
  await expect(page.getByRole('heading', { name: '/mcp/stream', exact: true })).toBeVisible();
  await expect(page.getByText('tools/call', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Input', exact: true })).toBeVisible();
  await scan('mcp-trace');
  await page.screenshot({ path: `${output}/trace.png` });
  report.checks.push(
    'Prototype MCP trace retains category information and rich input/output inspection'
  );
  assert.deepEqual(report.errors, []);
  report.passed = true;
} finally {
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
console.log(JSON.stringify(report, null, 2));
