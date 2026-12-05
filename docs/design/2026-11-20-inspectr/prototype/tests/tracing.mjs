import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1486, height: 1058 } });
const page = await context.newPage();
await context.grantPermissions(['clipboard-read', 'clipboard-write']);
const root = process.env.PROTOTYPE_URL || 'http://127.0.0.1:4173';
const passed = [];
const errors = [];
const accessibility = [];
page.on('pageerror', (error) => errors.push(error.message));
async function check(name, run) {
  await run();
  passed.push(name);
  console.log('PASS', name);
}
const inspector = page.getByRole('region', { name: 'Trace operation details', exact: true });
try {
  await page.goto(root + '/?theme=light&fixture=core');
  await page.getByRole('button', { name: 'View trace', exact: true }).click();
  await check('Grouped timeline preserves its selected inspector when collapsed', async () => {
    await expect(
      inspector.getByRole('heading', { name: 'lookup_inventory', exact: true })
    ).toBeVisible();
    await expect(
      inspector.getByRole('button', { name: 'Properties', exact: true })
    ).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('button', { name: 'Collapse mcp group', exact: true }).click();
    await expect(page.getByRole('button', { name: /^Trace step / })).toHaveCount(0);
    await expect(
      inspector.getByRole('heading', { name: 'lookup_inventory', exact: true })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Expand mcp group', exact: true }).click();
    await expect(page.getByRole('button', { name: /^Trace step / })).toHaveCount(3);
  });
  await check('MCP tool input/output, raw HTTP and independent disclosures', async () => {
    await expect(inspector.getByText('linen-shirt', { exact: true })).toBeVisible();
    await inspector.getByRole('button', { name: 'Copy structured content', exact: true }).click();
    expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual({
      available: 18,
      reserved: 3
    });
    await inspector.getByRole('tab', { name: 'Content items', exact: true }).click();
    await expect(
      inspector.getByText('{"available":18,"reserved":3}', { exact: true })
    ).toBeVisible();
    await inspector.getByRole('button', { name: 'Copy content items', exact: true }).click();
    expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual([
      { type: 'text', text: '{"available":18,"reserved":3}' }
    ]);
    await inspector.getByRole('tab', { name: 'Raw content', exact: true }).click();
    await inspector.getByRole('button', { name: 'Copy raw content', exact: true }).click();
    expect(
      JSON.parse(await page.evaluate(() => navigator.clipboard.readText())).structuredContent
    ).toEqual({ available: 18, reserved: 3 });
    await inspector.getByRole('tab', { name: 'Raw', exact: true }).click();
    const request = inspector.getByRole('button', { name: 'Request body', exact: true });
    const response = inspector.getByRole('button', { name: 'Response body', exact: true });
    await expect(request).toHaveAttribute('aria-expanded', 'true');
    await expect(response).toHaveAttribute('aria-expanded', 'true');
    const requestGroup = inspector.getByRole('button', { name: 'Request', exact: true });
    const responseGroup = inspector.getByRole('button', { name: 'Response', exact: true });
    await requestGroup.click();
    await expect(request).not.toBeVisible();
    await expect(responseGroup).toHaveAttribute('aria-expanded', 'true');
    await expect(response).toBeVisible();
    await requestGroup.click();
    await expect(request).toHaveAttribute('aria-expanded', 'true');
    await request.click();
    await expect(response).toHaveAttribute('aria-expanded', 'true');
    await inspector.getByRole('tab', { name: 'Tool call', exact: true }).click();
  });
  await check('Session and tools list have typed MCP representations', async () => {
    await page.getByRole('button', { name: 'Trace step 1: initialize', exact: true }).click();
    await expect(inspector.getByRole('heading', { name: 'initialize', exact: true })).toBeVisible();
    await expect(inspector.getByText('Acme Inventory MCP', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Trace step 2: tools/list', exact: true }).click();
    await expect(
      inspector.getByRole('heading', { name: 'lookup_inventory', exact: true })
    ).toBeVisible();
    await expect(inspector.getByText('Input schema', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Trace step 3: lookup_inventory', exact: true }).click();
  });
  await check(
    'Filter section resets preserve other sections and the reload preference',
    async () => {
      await page.getByRole('button', { name: 'Filter trace operations', exact: true }).click();
      await page.getByLabel('MCP method', { exact: true }).selectOption('initialize');
      await page.getByLabel('Total tokens minimum', { exact: true }).fill('10');
      await page.getByLabel('Trace path', { exact: true }).fill('/mcp');
      await page.getByLabel('Trace tag', { exact: true }).selectOption('env:staging');
      await page.getByLabel('Duration (ms) minimum', { exact: true }).fill('5');
      await page.getByRole('switch', { name: 'Keep trace filters on reload', exact: true }).click();
      await page.getByRole('button', { name: 'Reset MCP filters', exact: true }).click();
      await expect(page.getByLabel('MCP method', { exact: true })).toHaveValue('all');
      await expect(page.getByLabel('Total tokens minimum', { exact: true })).toHaveValue('');
      await expect(page.getByLabel('Trace path', { exact: true })).toHaveValue('/mcp');
      await expect(page.getByLabel('Trace tag', { exact: true })).toHaveValue('env:staging');
      await page.getByRole('button', { name: 'Reset HTTP filters', exact: true }).click();
      await expect(page.getByLabel('Trace path', { exact: true })).toHaveValue('');
      await expect(page.getByLabel('Duration (ms) minimum', { exact: true })).toHaveValue('5');
      await page.getByRole('button', { name: 'Reset Tags filters', exact: true }).click();
      await expect(page.getByLabel('Trace tag', { exact: true })).toHaveValue('all');
      await page.getByRole('button', { name: 'Reset Timing & Host filters', exact: true }).click();
      await expect(page.getByLabel('Duration (ms) minimum', { exact: true })).toHaveValue('');
      await expect(
        page.getByRole('switch', { name: 'Keep trace filters on reload', exact: true })
      ).toHaveAttribute('aria-checked', 'true');
      await page.getByRole('button', { name: 'Reset all filters', exact: true }).click();
      await expect(
        page.getByRole('switch', { name: 'Keep trace filters on reload', exact: true })
      ).toHaveAttribute('aria-checked', 'true');
      await page.getByRole('switch', { name: 'Keep trace filters on reload', exact: true }).click();
      await page.getByRole('button', { name: 'Close', exact: true }).click();
    }
  );
  await check('Contextual filters, empty state, persistence and refresh', async () => {
    await page.getByRole('button', { name: 'Filter trace operations', exact: true }).click();
    await page.getByLabel('MCP method', { exact: true }).selectOption('initialize');
    await page.getByRole('switch', { name: 'Keep trace filters on reload', exact: true }).click();
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.getByRole('button', { name: /^Trace step / })).toHaveCount(1);
    await page.reload();
    await expect(
      page.getByRole('button', { name: 'Trace step 1: initialize', exact: true })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Filter trace operations', exact: true }).click();
    await page.getByLabel('Trace path', { exact: true }).fill('no-such-trace-path');
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.getByText('No matching operations', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Clear trace filters', exact: true }).click();
    await expect(page.getByRole('button', { name: /^Trace step / })).toHaveCount(3);
    await page.getByRole('button', { name: 'Refresh trace', exact: true }).click();
    await expect(page.getByText('Trace refreshed', { exact: true })).toBeVisible();
  });
  await check('Timeline supports keyboard/pointer resize and reset', async () => {
    const separator = page.getByRole('separator', { name: 'Resize trace panels', exact: true });
    const timeline = page.getByRole('region', { name: 'Trace operations', exact: true });
    const initial = (await timeline.boundingBox()).width;
    await separator.focus();
    await page.keyboard.press('ArrowRight');
    expect((await timeline.boundingBox()).width).toBeGreaterThan(initial);
    await separator.dblclick();
    const box = await separator.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + 100);
    await page.mouse.down();
    await page.mouse.move(box.x - 60, box.y + 100, { steps: 6 });
    await page.mouse.up();
    expect((await timeline.boundingBox()).width).toBeLessThan(initial);
    await separator.dblclick();
  });
  await check('HTTP trace uses its own operations and Properties-led inspector', async () => {
    await page.getByRole('button', { name: 'Back to request history', exact: true }).click();
    await page
      .getByRole('button', { name: 'Inspect POST /webhooks/payments', exact: true })
      .click();
    await page.getByRole('button', { name: 'View trace', exact: true }).click();
    await expect(
      inspector.getByRole('heading', { name: '/webhooks/payments', exact: true })
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /^Trace step / })).toHaveCount(2);
    await expect(inspector.getByRole('tab', { name: 'Tool call', exact: true })).toHaveCount(0);
    const body = inspector.getByRole('button', { name: 'Request body', exact: true });
    const headers = inspector.getByRole('button', { name: 'Request headers (2)', exact: true });
    await inspector.getByRole('button', { name: 'Request', exact: true }).click();
    await headers.click();
    await expect(body).toHaveAttribute('aria-expanded', 'true');
    await expect(headers).toHaveAttribute('aria-expanded', 'true');
    await inspector.getByRole('button', { name: 'Response', exact: true }).click();
    await expect(body).toHaveAttribute('aria-expanded', 'true');
    await expect(
      inspector.getByRole('button', { name: 'Response body', exact: true })
    ).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('button', { name: 'Back to request history', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: '/webhooks/payments', exact: true })
    ).toBeVisible();
  });
  await check('MCP over SSE retains tool details and captured transport events', async () => {
    await page.getByRole('button', { name: 'Next page', exact: true }).click();
    await page.getByRole('button', { name: 'Inspect POST /mcp/stream', exact: true }).click();
    await page.getByRole('button', { name: 'View trace', exact: true }).click();
    await expect(inspector.getByRole('tab', { name: 'Tool call', exact: true })).toBeVisible();
    await inspector.getByRole('tab', { name: 'Raw', exact: true }).click();
    await inspector.getByRole('button', { name: 'Transport events (1)', exact: true }).click();
    await expect(inspector.getByText('1 captured event', { exact: true })).toBeVisible();
  });
  await check('Narrow trace selection and automated light-mode accessibility', async () => {
    await page.goto(root + '/?theme=light&fixture=core&view=trace&operation=op-mcp-inventory');
    await expect(inspector).toBeVisible();
    const desktop = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    accessibility.push({ state: 'Desktop MCP tool inspector', violations: desktop.violations });
    expect(
      desktop.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))
    ).toEqual([]);
    await page.getByRole('button', { name: 'Filter trace operations', exact: true }).click();
    // Audit the settled sheet rather than text midway through its fade-in animation.
    await page
      .getByRole('dialog', { name: 'Trace filters', exact: true })
      .evaluate(async (dialog) => {
        await Promise.all(
          dialog.getAnimations({ subtree: true }).map((animation) => animation.finished)
        );
      });
    const sheet = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    accessibility.push({ state: 'Desktop filter sheet', violations: sheet.violations });
    expect(
      sheet.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))
    ).toEqual([]);
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await page.setViewportSize({ width: 430, height: 932 });
    await expect(
      page.getByRole('separator', { name: 'Resize trace panels', exact: true })
    ).toHaveCount(0);
    await page.getByRole('button', { name: 'Trace step 1: initialize', exact: true }).click();
    await expect(inspector.getByRole('heading', { name: 'initialize', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false
    );
    const narrow = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    accessibility.push({ state: 'Narrow MCP session inspector', violations: narrow.violations });
    expect(
      narrow.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))
    ).toEqual([]);
  });
  expect(errors).toEqual([]);
  mkdirSync('qa', { recursive: true });
  writeFileSync(
    'qa/trace-results.json',
    JSON.stringify({ passed, errors, accessibility }, null, 2)
  );
} finally {
  await browser.close();
}
