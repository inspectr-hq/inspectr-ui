import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1486, height: 1058 } });
const page = await context.newPage();
const base = process.env.PROTOTYPE_URL || 'http://127.0.0.1:4173';
const folder = 'qa/mcp-metadata';
mkdirSync(folder, { recursive: true });
const errors = [],
  passed = [],
  scans = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
async function check(name, fn) {
  await fn();
  passed.push(name);
  console.log('PASS', name);
}
async function capture(name) {
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 12000 });
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.getAnimations().filter((animation) => animation.playState === 'running').length
      )
    )
    .toBe(0);
  await page.screenshot({ path: folder + '/' + name });
}
async function scan(name) {
  // Scan settled content, after transient copy/import notifications have expired.
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 12000 });
  const { violations } = await new AxeBuilder({ page }).analyze();
  scans.push({ name, violations });
  expect(violations).toEqual([]);
}
async function importOperation(op) {
  await page.getByLabel('Import capture file').setInputFiles({
    name: 'sample.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([op]))
  });
  await page
    .getByRole('button', { name: 'Inspect ' + op.method + ' ' + op.path, exact: true })
    .click();
}
const op = {
  id: 'qa-details',
  method: 'POST',
  path: '/mcp',
  url: 'https://mcp.acme.test/mcp',
  status: 200,
  statusText: 'OK',
  date: '2026-11-20',
  time: '12:00:00',
  duration: 84,
  size: '1 KB',
  protocol: 'mcp',
  tags: [],
  query: [],
  requestHeaders: [],
  responseHeaders: [],
  body: { jsonrpc: '2.0', id: 21, method: 'tools/list' },
  response: {
    jsonrpc: '2.0',
    id: 21,
    result: {
      tools: [
        {
          name: 'lookup_inventory',
          description: 'Look up stock.',
          inputSchema: {
            type: 'object',
            properties: { sku: { type: 'string', description: 'Product SKU' } },
            required: ['sku']
          }
        }
      ]
    }
  }
};
try {
  await page.goto(base + '/?theme=light&fixture=core');
  await check('MCP overview, tokens and independent Input/Output', async () => {
    await page.getByRole('tab', { name: 'MCP', exact: true }).click();
    await expect(page.getByRole('button', { name: 'MCP overview', exact: true })).toBeVisible();
    await expect(page.getByText('tools/call', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Token estimates', exact: true })).toBeVisible();
    await expect(page.getByRole('table', { name: 'MCP arguments' })).toContainText('linen-shirt');
    await page.getByRole('button', { name: 'Input', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Output', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    await page.getByRole('button', { name: 'MCP overview', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Token estimates', exact: true })
    ).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('button', { name: 'MCP overview', exact: true }).click();
    await page.getByRole('button', { name: 'Input', exact: true }).click();
    await capture('mcp-light.png');
    await scan('MCP desktop');
  });
  await check('Output representations and copy retain captured values', async () => {
    await page.getByRole('tab', { name: 'Content items', exact: true }).click();
    await expect(page.getByRole('article', { name: 'Content item 1' })).toContainText(
      '{"available":18,"reserved":3}'
    );
    const output = page.getByRole('region', { name: 'Output', exact: true });
    await expect(output.locator('.mcp-output-toolbar')).toBeVisible();
    await output.getByRole('button', { name: 'Copy content items', exact: true }).click();
    expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual([
      { type: 'text', text: '{"available":18,"reserved":3}' }
    ]);
    await capture('mcp-content-light.png');
    await page.getByRole('tab', { name: 'Raw content', exact: true }).click();
    await expect(page.getByRole('tabpanel', { name: 'Raw content', exact: true })).toContainText(
      'jsonrpc'
    );
    await output.getByRole('button', { name: 'Copy raw content', exact: true }).click();
    const raw = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
    expect(raw.jsonrpc).toBe('2.0');
    expect(raw.result.structuredContent).toEqual({ available: 18, reserved: 3 });
    await page.getByRole('tab', { name: 'Structured content', exact: true }).click();
    await output.getByRole('button', { name: 'Copy structured content', exact: true }).click();
    expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual({
      available: 18,
      reserved: 3
    });
    await expect(page.getByRole('button', { name: 'Output', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    const copyBox = await output
      .getByRole('button', { name: 'Copy structured content', exact: true })
      .boundingBox();
    const lastTabBox = await output
      .getByRole('tab', { name: 'Raw content', exact: true })
      .boundingBox();
    expect(copyBox.x).toBeGreaterThanOrEqual(lastTabBox.x + lastTabBox.width);
  });
  await check('Metadata restores independent Guard and directive tables', async () => {
    await page.getByRole('tab', { name: 'Metadata', exact: true }).click();
    await expect(page.getByRole('table', { name: 'Guard fields' })).toContainText(
      'inspectr-auth-token'
    );
    await expect(page.getByRole('table', { name: 'Guard fields' })).toContainText('Guard Token');
    await expect(page.getByRole('table', { name: 'Inspectr directives' })).toContainText(
      'inspectr-response-status'
    );
    await expect(
      page.getByText('Guard authentication was verified at capture time.', { exact: true })
    ).toHaveCount(0);
    await page.getByRole('button', { name: 'Guard (1)', exact: true }).click();
    await expect(page.getByRole('table', { name: 'Guard fields' })).toBeHidden();
    await expect(page.getByRole('table', { name: 'Inspectr directives' })).toBeVisible();
    await page.getByRole('button', { name: 'Guard (1)', exact: true }).click();
    await page.getByRole('button', { name: 'Copy Guard fields', exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      'inspectr-auth-token'
    );
    await capture('metadata-light.png');
    await scan('Metadata desktop');
  });
  await check('MCP over SSE retains tool output and transport frames', async () => {
    await page.getByRole('button', { name: 'Next page', exact: true }).click();
    await page.getByRole('button', { name: 'Inspect POST /mcp/stream', exact: true }).click();
    await page.getByRole('tab', { name: 'MCP', exact: true }).click();
    await expect(page.getByText('text/event-stream', { exact: true })).toBeVisible();
    await page.getByRole('tab', { name: 'Content items', exact: true }).click();
    await expect(page.getByRole('article', { name: 'Content item 1' })).toContainText(
      '18 items available'
    );
    await page.getByRole('tab', { name: 'Response', exact: true }).click();
    await expect(page.getByText('1 captured event', { exact: true })).toBeVisible();
  });
  await check('Tools discovery exposes schemas and raw fallback', async () => {
    await importOperation(op);
    await expect(page.locator('.badge-button').filter({ hasText: 'MCP' })).toContainText('TOOLS');
    await page.getByRole('tab', { name: 'MCP', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'lookup_inventory', exact: true })
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Input schema', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    await expect(page.getByRole('table', { name: 'lookup_inventory input schema' })).toContainText(
      'Required'
    );
    await capture('tools-list-light.png');
    await page.getByRole('tab', { name: 'Raw content', exact: true }).click();
    await expect(page.getByRole('tabpanel', { name: 'Raw content', exact: true })).toContainText(
      'inputSchema'
    );
  });
  await check('Protocol errors are distinct from HTTP success', async () => {
    await importOperation({
      ...op,
      id: 'qa-error',
      body: { method: 'tools/call', params: { name: 'lookup_inventory' } },
      response: { jsonrpc: '2.0', id: 21, error: { code: -32602, message: 'Missing sku argument' } }
    });
    await page.getByRole('tab', { name: 'MCP', exact: true }).click();
    await expect(page.getByText('Protocol error', { exact: true })).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Raw content', exact: true })).toContainText(
      'Missing sku argument'
    );
    await capture('mcp-error-light.png');
  });
  await check('Metadata supports directives-only, Guard Key and absent metadata', async () => {
    await importOperation({
      ...op,
      id: 'qa-directives',
      protocol: 'http',
      meta: { inspectr: { directives: { 'inspectr-response-status': '503' } } }
    });
    await page.getByRole('tab', { name: 'Metadata', exact: true }).click();
    await expect(page.getByRole('table', { name: 'Inspectr directives' })).toContainText('503');
    await expect(page.getByRole('table', { name: 'Guard fields' })).toHaveCount(0);
    await importOperation({
      ...op,
      id: 'qa-key',
      protocol: 'http',
      meta: { inspectr: { guard: [{ name: 'inspectr-auth-key', value: 'demo-key-123' }] } }
    });
    await page.getByRole('tab', { name: 'Metadata', exact: true }).click();
    await expect(page.getByRole('table', { name: 'Guard fields' })).toContainText('Guard Key');
    await expect(page.getByRole('table', { name: 'Guard fields' })).toContainText('demo-key-123');
    await importOperation({ ...op, id: 'qa-none', protocol: 'http' });
    await expect(page.getByRole('tab', { name: 'Metadata', exact: true })).toHaveCount(0);
    await expect(page.getByRole('tab', { name: 'Request', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });
  await check('Light details fit small desktop and mobile', async () => {
    await page.goto(base + '/?theme=light&fixture=core');
    for (const width of [1024, 430]) {
      await page.setViewportSize({ width, height: 932 });
      await page.goto(base + '/?theme=light&fixture=core');
      await page.getByRole('button', { name: 'Inspect POST /mcp/tools/call', exact: true }).click();
      for (const tab of ['MCP', 'Metadata']) {
        await page.getByRole('tab', { name: tab, exact: true }).click();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true
        );
        expect(
          await page
            .locator('.inspector-tabs > [data-state="active"]')
            .evaluate((el) => el.scrollWidth <= el.clientWidth + 1)
        ).toBe(true);
        await capture(`${tab.toLowerCase()}-${width}.png`);
        await scan(`${tab} ${width}px`);
      }
    }
  });
  expect(errors).toEqual([]);
  writeFileSync(folder + '/results.json', JSON.stringify({ passed, scans, errors }, null, 2));
} finally {
  await browser.close();
}
