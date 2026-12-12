import { expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchBrowser } from './browser.mjs';
import { useOfflineAssets } from './offline.mjs';

const base = process.env.STORYBOOK_URL || 'http://127.0.0.1:6106';
const output = process.env.REGRESSION_OUTPUT || 'artifacts/regression';
const browser = await launchBrowser();
const results = [];
await mkdir(output, { recursive: true });
async function check(
  name,
  story,
  run,
  viewport = { width: 1440, height: 900 },
  deviceScaleFactor = 1
) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor,
    reducedMotion: 'reduce',
    timezoneId: 'UTC',
    permissions: ['clipboard-read', 'clipboard-write']
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await useOfflineAssets(context, base, errors);
  try {
    await page.clock.setFixedTime(new Date('2026-01-15T12:00:00Z'));
    await page.goto(`${base}/iframe.html?id=${story}&viewMode=story`, { waitUntil: 'networkidle' });
    await run(page);
    expect(errors).toEqual([]);
    results.push({ name, passed: true });
    console.log('PASS', name);
  } catch (error) {
    await page.screenshot({ path: `${output}/failed-${results.length + 1}.png`, fullPage: true });
    results.push({ name, passed: false, error: error.message, runtimeErrors: errors });
    throw error;
  } finally {
    await context.close();
  }
}

try {
  await check(
    'HTTP sections, exact payload copy and sibling request/response navigation',
    'components-operations-requestdetailspanel--default-panel',
    async (page) => {
      await page.getByRole('button', { name: 'Query Parameters (1)', exact: true }).click();
      const headers = page.getByRole('button', { name: 'Headers', exact: true });
      await expect(headers).toHaveText(/^Headers\s*\(1\)\s*$/);
      await headers.click();
      await expect(page.getByText('search', { exact: true })).toBeVisible();
      await expect(page.getByText('Content-Type', { exact: true })).toBeVisible();
      const body = page.getByRole('button', { name: 'Request Body', exact: true });
      await body.locator('..').getByRole('button', { name: 'Copy', exact: true }).click();
      expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual({
        key: 'value'
      });
      await page.getByRole('button', { name: 'Query Parameters (1)', exact: true }).click();
      await expect(page.getByText('search', { exact: true })).toHaveCount(0);
      await expect(page.getByText('Content-Type', { exact: true })).toBeVisible();
      await expect(
        page.getByRole('tabpanel', { name: 'Request', exact: true }).locator('.monaco-editor')
      ).toBeVisible();
      await page.getByRole('tab', { name: 'Response', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Response Body', exact: true })).toBeVisible();
      await expect(page.getByRole('tab', { name: 'MCP', exact: true })).toHaveCount(0);
      await page.getByRole('tab', { name: 'Request', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Request Body', exact: true })).toBeVisible();
    }
  );

  await check(
    'MCP discovery retains schemas alongside HTTP details',
    'components-operations-requestdetailspanel--imported-mcp-operation',
    async (page) => {
      await expect(page.getByText('Get operation', { exact: true }).first()).toBeVisible();
      await page.getByRole('tab', { name: 'Request', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Request Body', exact: true })).toBeVisible();
      await page.getByRole('tab', { name: 'MCP', exact: true }).click();
      await expect(page.getByText('Get operation', { exact: true }).first()).toBeVisible();
    }
  );

  await check(
    'MCP copy follows the active structured, content-item and raw view',
    'components-mcp-mcpcontent--tools-call-structured-output',
    async (page) => {
      const structured = {
        operation: {
          id: '304a86f6-79d0-4c58-a1bb-7db03d878231',
          method: 'POST',
          path: '/mcp',
          status: 200
        }
      };
      const content = [
        {
          type: 'text',
          text: 'Captured operation 304a86f6-79d0-4c58-a1bb-7db03d878231 returned 200.'
        }
      ];
      for (const [name, expected] of [
        ['Structured content', structured],
        ['Content items', content],
        [
          'Raw content',
          { jsonrpc: '2.0', id: 22, result: { structuredContent: structured, content } }
        ]
      ]) {
        await page.getByRole('tab', { name, exact: true }).click();
        await page.getByRole('button', { name: `Copy ${name}`, exact: true }).click();
        expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual(
          expected
        );
      }
    }
  );

  await check(
    'Rule editing saves reordered conditions and cancellation preserves saved data',
    'apps-rules-rulesapp--populated-workspace',
    async (page) => {
      await page.getByRole('button', { name: /^Escalate high-value card payments/ }).click();
      await page.getByRole('button', { name: 'Edit rule', exact: true }).click();
      const name = page.getByRole('textbox', { name: 'Rule name', exact: true });
      await name.fill('Reviewed payment threshold');
      await page
        .getByRole('button', { name: 'Move condition 1 down', exact: true })
        .first()
        .click();
      await expect(
        page.getByRole('combobox', { name: 'JSON path for condition 1', exact: true }).first()
      ).toHaveValue('operation.amount');
      await page.getByRole('button', { name: 'Update rule', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Edit rule', exact: true })).toHaveCount(0);
      await expect(page.getByText('Reviewed payment threshold', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Edit rule', exact: true }).click();
      await expect(name).toHaveValue('Reviewed payment threshold');
      await expect(
        page.getByRole('combobox', { name: 'JSON path for condition 1', exact: true }).first()
      ).toHaveValue('operation.amount');
      await name.fill('Discard this draft');
      await page.getByRole('button', { name: 'Cancel edit', exact: true }).click();
      await expect(page.getByText('Discard this draft', { exact: true })).toHaveCount(0);
      await expect(page.getByText('Reviewed payment threshold', { exact: true })).toBeVisible();
    }
  );

  await check(
    'SSE responses preserve events when switching to request details and back',
    'components-operations-requestdetailspanel--sse-response-basic',
    async (page) => {
      await expect(page.getByRole('tab', { name: 'Events', exact: true })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await page.getByRole('tab', { name: 'List', exact: true }).click();
      await expect(page.getByRole('columnheader', { name: /Type/ })).toBeVisible();
      await page.getByRole('tab', { name: 'Request', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Request Body', exact: true })).toBeVisible();
      await page.getByRole('tab', { name: 'Response', exact: true }).click();
      await expect(page.getByRole('columnheader', { name: /Type/ })).toBeVisible();
    }
  );

  await check(
    'Pagination supports keyboard selection and boundary states',
    'components-operations-listpagination--few-pages',
    async (page) => {
      await expect(page.getByRole('button', { name: 'Previous', exact: true })).toBeDisabled();
      const next = page.getByRole('button', { name: 'Next', exact: true });
      await next.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('button', { name: 'Previous', exact: true })).toBeEnabled();
      await page.getByRole('button', { name: '4', exact: true }).click();
      await expect(next).toBeDisabled();
    },
    { width: 390, height: 844 }
  );

  await check(
    'Guard metadata coexists with request and response inspection',
    'components-operations-requestdetailspanel--info-tab',
    async (page) => {
      await expect(page.getByRole('button', { name: /^Guard \(\d+\)$/ })).toBeVisible();
      await page.getByRole('tab', { name: 'Request', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Request Body', exact: true })).toBeVisible();
      await page.getByRole('tab', { name: 'Metadata', exact: true }).click();
      await expect(page.getByRole('button', { name: /^Guard \(\d+\)$/ })).toBeVisible();
      await expect(page.getByRole('button', { name: /^Directives \(\d+\)$/ })).toBeVisible();
    }
  );

  await check(
    'Production split resizing persists and double-click restores the default',
    'apps-workspace-workspace--large-operations-with-trace',
    async (page) => {
      const handle = page.getByRole('button', { name: 'Resize panels', exact: true });
      await expect(handle).toBeVisible();
      const initial = await handle.boundingBox();
      await page.mouse.move(initial.x + initial.width / 2, initial.y + initial.height / 2);
      await page.mouse.down();
      await page.mouse.move(initial.x + 150, initial.y + initial.height / 2, { steps: 8 });
      await page.mouse.up();
      await expect.poll(async () => (await handle.boundingBox()).x).toBeGreaterThan(initial.x + 80);
      const resized = await handle.boundingBox();
      await page.reload({ waitUntil: 'networkidle' });
      await expect.poll(async () => (await handle.boundingBox()).x).toBeCloseTo(resized.x, 0);
      await handle.dblclick();
      await expect.poll(async () => (await handle.boundingBox()).x).toBeCloseTo(initial.x, 0);
    }
  );

  await check(
    'Request details reflow at the CSS viewport equivalent of 200% zoom',
    'components-operations-requestdetailspanel--default-panel',
    async (page) => {
      // 720 x 450 CSS px at DPR 2 occupies a 1440 x 900 physical-pixel surface.
      // This is a reflow contract, not a claim to exercise Chrome's zoom setting.
      expect(await page.evaluate(() => devicePixelRatio)).toBe(2);
      for (const tab of ['Request', 'Response']) {
        const control = page.getByRole('tab', { name: tab, exact: true });
        await control.click();
        const bounds = await control.boundingBox();
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(720);
      }
      await expect(page.getByRole('button', { name: 'Response Body', exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        720
      );
    },
    { width: 720, height: 450 },
    2
  );
} finally {
  await browser.close();
  await writeFile(`${output}/migration-interactions.json`, JSON.stringify(results, null, 2));
}
