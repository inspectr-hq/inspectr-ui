import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { discoveryTools } from '../src/mcpDiscoveryFixture.js';
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1486, height: 1058 } });
await context.grantPermissions(['clipboard-read', 'clipboard-write']);
const page = await context.newPage();
const base = process.env.PROTOTYPE_URL || 'http://127.0.0.1:4173';
const folder = 'qa/mcp-rich-tools';
const errors = [],
  passed = [],
  scans = [];
mkdirSync(folder, { recursive: true });
page.on('pageerror', (error) => errors.push(error.message));
async function check(name, fn) {
  await fn();
  passed.push(name);
  console.log('PASS', name);
}
async function settled() {
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 12000 });
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.getAnimations().filter((animation) => animation.playState === 'running').length
      )
    )
    .toBe(0);
}
async function scan(name) {
  await settled();
  const { violations } = await new AxeBuilder({ page }).analyze();
  scans.push({ name, violations });
  expect(violations).toEqual([]);
}
const sample = {
  id: 'qa-colors',
  method: 'POST',
  path: '/mcp',
  url: 'https://mcp.acme.test/mcp',
  status: 200,
  statusText: 'OK',
  date: '2026-11-20',
  time: '13:58:00',
  duration: 84,
  size: '1 KB',
  protocol: 'mcp',
  tags: [],
  query: [],
  requestHeaders: [],
  responseHeaders: []
};
try {
  await page.goto(base + '/?theme=light');
  await page.getByRole('tab', { name: 'MCP', exact: true }).click();
  await check(
    'Default history exposes all MCP operations without prototype navigation',
    async () => {
      await expect(
        page.getByRole('navigation', { name: 'MCP example captures', exact: true })
      ).toHaveCount(0);
      for (const path of [
        '/mcp/tools/call',
        '/mcp/tools/list',
        '/mcp/resources/list',
        '/mcp/prompts/list'
      ]) {
        await expect(
          page.getByRole('button', { name: 'Inspect POST ' + path, exact: true })
        ).toBeVisible();
      }
      await page.getByRole('button', { name: 'Inspect POST /mcp/tools/list', exact: true }).click();
      await expect(page.getByRole('tab', { name: 'MCP', exact: true })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await expect(page.getByRole('tab', { name: 'Tools (3)', exact: true })).toBeVisible();
      await expect(page.getByRole('article', { name: 'Get operation', exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Inspect POST /mcp/tools/call', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Input', exact: true })).toBeVisible();
      const output = page.getByRole('region', { name: 'Output', exact: true });
      for (const name of ['Content items', 'Raw content', 'Structured content']) {
        await output.getByRole('tab', { name, exact: true }).click();
        await expect(output.getByRole('tab', { name, exact: true })).toHaveAttribute(
          'aria-selected',
          'true'
        );
      }
      await page.getByRole('button', { name: 'Next page', exact: true }).click();
      await expect(
        page.getByRole('button', { name: 'Inspect POST /webhooks/payments', exact: true })
      ).toBeVisible();
      await page
        .getByRole('button', { name: 'Inspect GET /events/checkouts', exact: true })
        .click();
      await expect(page.getByRole('tab', { name: 'Response', exact: true })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await expect(page.getByText('4 captured events', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Next page', exact: true }).click();
      await page.getByRole('button', { name: 'Inspect POST /mcp/stream', exact: true }).click();
      await expect(page.getByRole('tab', { name: 'MCP', exact: true })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await page.getByRole('button', { name: 'SSE', exact: true }).click();
      await expect(page.getByRole('tab', { name: 'Response', exact: true })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await expect(page.getByText('1 captured event', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Page 1', exact: true }).click();
      await page.reload();
      await expect(
        page.getByRole('button', { name: 'Inspect POST /mcp/tools/list', exact: true })
      ).toBeVisible();
      const pending = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Export capture', exact: true }).click();
      const download = await pending;
      const stream = await download.createReadStream();
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      expect(JSON.parse(Buffer.concat(chunks).toString()).length).toBe(11);
    }
  );
  await page.goto(base + '/?theme=light&fixture=mcp-discovery&detail=mcp');
  const tool = page.getByRole('article', { name: 'Get operation', exact: true });
  await check(
    'Direct discovery preview exposes complete tool definitions and constraints',
    async () => {
      await expect(page.getByRole('tab', { name: 'MCP', exact: true })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await expect(tool.getByText('Read-only', { exact: true })).toBeVisible();
      await expect(tool.getByText('Idempotent', { exact: true })).toBeVisible();
      await expect(tool.getByText('5 parameters · 2 required', { exact: true })).toBeVisible();
      const table = tool.getByRole('table', { name: 'inspectr_get_operation input schema' });
      for (const text of ['uuid', '^[0-9a-f-]{36}$', 'false', 'null', '1000', '0', 'string | null'])
        await expect(table).toContainText(text);
      await expect(table.getByText('Required', { exact: true })).toHaveCount(2);
      await expect(tool.getByText('2 fields · 1 required', { exact: true })).toBeVisible();
      await expect(tool.getByText('3 keys', { exact: true })).toBeVisible();
      await expect(
        tool.getByRole('button', { name: 'Output schema', exact: true })
      ).toHaveAttribute('aria-expanded', 'false');
      await expect(
        tool.getByRole('button', { name: 'Copy inspectr_get_operation output schema', exact: true })
      ).toBeVisible();
      const replay = page.getByRole('article', { name: 'Replay operation', exact: true });
      await expect(replay.getByText('Destructive', { exact: true })).toBeVisible();
      await expect(replay.getByText('Open world', { exact: true })).toBeVisible();
      const status = page.getByRole('article', { name: 'Capture status', exact: true });
      await expect(status.getByText('No parameters', { exact: true })).toBeVisible();
      await expect(status.getByText('Destructive', { exact: true })).toHaveCount(0);
      await scan('Rich tools desktop');
      await page.screenshot({ path: folder + '/tools-light.png' });
    }
  );
  await check(
    'Nested schemas, metadata and full definitions remain independently available and copyable',
    async () => {
      await tool.getByRole('button', { name: 'Output schema', exact: true }).click();
      await tool.getByRole('button', { name: 'Metadata', exact: true }).click();
      await expect(tool.getByRole('button', { name: 'Input schema', exact: true })).toHaveAttribute(
        'aria-expanded',
        'true'
      );
      const output = tool.getByRole('region', {
        name: 'inspectr_get_operation output schema',
        exact: true
      });
      await output.getByRole('tab', { name: 'Raw schema', exact: true }).click();
      await expect(output).toContainText('next_cursor');
      await tool
        .getByRole('button', { name: 'Copy inspectr_get_operation definition', exact: true })
        .click();
      expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual(
        discoveryTools[0]
      );
      await tool
        .getByRole('button', { name: 'Copy inspectr_get_operation output schema', exact: true })
        .click();
      expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual(
        discoveryTools[0].outputSchema
      );
      await tool.getByRole('button', { name: 'Metadata', exact: true }).click();
      await expect(
        tool.getByRole('button', { name: 'Output schema', exact: true })
      ).toHaveAttribute('aria-expanded', 'true');
    }
  );
  await check(
    'Tool, resource and prompt identities retain distinct original color families',
    async () => {
      const colors = [];
      for (const [kind, method, item] of [
        ['tool', 'tools/list', discoveryTools[0]],
        [
          'resource',
          'resources/list',
          {
            name: 'Recent capture',
            uri: 'inspectr://captures/recent',
            description: 'Inspect captured traffic.',
            mimeType: 'application/json'
          }
        ],
        [
          'prompt',
          'prompts/list',
          {
            name: 'explain_capture',
            title: 'Explain capture',
            description: 'Explain a captured operation.',
            arguments: [
              {
                name: 'operation_id',
                required: true,
                description: 'Captured operation identifier.'
              }
            ]
          }
        ]
      ]) {
        const collection =
          kind === 'tool' ? 'tools' : kind === 'resource' ? 'resources' : 'prompts';
        const op = {
          ...sample,
          id: 'qa-' + kind,
          body: { jsonrpc: '2.0', id: 21, method },
          response: { jsonrpc: '2.0', id: 21, result: { [collection]: [item] } }
        };
        await page.getByLabel('Import capture file').setInputFiles({
          name: 'sample.json',
          mimeType: 'application/json',
          buffer: Buffer.from(JSON.stringify([op]))
        });
        await page.getByRole('tab', { name: 'MCP', exact: true }).click();
        const badge = page.locator('.mcp-overview-grid [data-variant="mcp-' + kind + '"]').first();
        await expect(badge).toBeVisible();
        await expect(badge.locator('svg')).toBeVisible();
        await expect(badge.locator('svg')).toHaveAttribute('aria-hidden', 'true');
        colors.push(
          await badge.evaluate((el) => ({
            background: getComputedStyle(el).backgroundColor,
            foreground: getComputedStyle(el).color
          }))
        );
        await scan(kind + ' identity');
        await page.screenshot({ path: folder + '/' + kind + '-category-light.png' });
      }
      expect(new Set(colors.map((color) => color.background)).size).toBe(3);
      expect(new Set(colors.map((color) => color.foreground)).size).toBe(3);
    }
  );
  await check(
    'Rich tool parameters remain readable without horizontal overflow at narrow sizes',
    async () => {
      for (const width of [1024, 430]) {
        await page.setViewportSize({ width, height: 932 });
        await page.goto(base + '/?theme=light&fixture=mcp-discovery&detail=mcp');
        if (width < 900)
          await page
            .getByRole('button', { name: 'Inspect POST /mcp/tools/list', exact: true })
            .click();
        await expect(
          page.getByRole('table', { name: 'inspectr_get_operation input schema' })
        ).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true
        );
        expect(
          await page
            .locator('.inspector-tabs > [data-state="active"]')
            .evaluate((el) => el.scrollWidth <= el.clientWidth + 1)
        ).toBe(true);
        await scan('Rich tools ' + width + 'px');
        await page.screenshot({ path: `${folder}/tools-${width}.png` });
      }
    }
  );
  expect(errors).toEqual([]);
  writeFileSync(folder + '/results.json', JSON.stringify({ passed, scans, errors }, null, 2));
} finally {
  await browser.close();
}
