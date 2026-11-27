import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const base = process.env.PROTOTYPE_URL || 'http://127.0.0.1:4173';
const folder = 'qa/operations-filter';
const passed = [],
  errors = [],
  scans = [];
mkdirSync(folder, { recursive: true });
page.on('pageerror', (error) => errors.push(error.message));
const open = () => page.getByRole('button', { name: 'Filter and sort', exact: true }).click();
const close = () => page.getByRole('button', { name: 'Close', exact: true }).click();
async function pick(label, value) {
  await page.getByRole('combobox', { name: 'Add ' + label, exact: true }).click();
  await page.getByRole('option', { name: value, exact: true }).click();
  await page.keyboard.press('Escape');
}
async function check(name, fn) {
  await fn();
  passed.push(name);
  console.log('PASS', name);
}
async function scan(name) {
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 12000 });
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})))
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  scans.push({ name, violations });
  expect(violations).toEqual([]);
}
try {
  await page.goto(base + '/?theme=light');
  await open();
  await check(
    'Original sections, time presets, sort fields and separate persistence controls are present',
    async () => {
      await expect(page.getByRole('dialog', { name: 'Filter & Sort' })).toBeVisible();
      for (const name of ['Sorting', 'Time', 'HTTP', 'Tags', 'MCP', 'Timing & Host'])
        await expect(page.getByRole('region', { name, exact: true })).toBeVisible();
      await expect(page.getByLabel('Quick time range').locator('option')).toHaveCount(12);
      await expect(page.getByRole('switch', { name: 'Keep sorting on reload' })).toHaveAttribute(
        'aria-checked',
        'false'
      );
      await expect(page.getByRole('switch', { name: 'Keep filters on reload' })).toHaveAttribute(
        'aria-checked',
        'false'
      );
      await expect(
        page.getByRole('combobox', { name: 'Add MCP resource', exact: true })
      ).toHaveCount(0);
      await scan('Filter drawer desktop');
      await page.screenshot({ path: folder + '/desktop.png' });
    }
  );
  await check(
    'Keyboard multi-select applies immediately, retains colored removable values and supports OR matching',
    async () => {
      await page.getByRole('combobox', { name: 'Add HTTP status', exact: true }).click();
      await page.getByRole('combobox', { name: 'HTTP status search', exact: true }).fill('200');
      await page.getByRole('combobox', { name: 'HTTP status search', exact: true }).press('Enter');
      await page.keyboard.press('Escape');
      await pick('HTTP status', '504');
      await expect(
        page.getByRole('button', { name: 'Remove HTTP status 200', exact: true })
      ).toBeVisible();
      await close();
      await expect(page.locator('.footer-count')).toHaveText('9 operations');
      await expect(page.locator('.operations-filter-count')).toHaveText('1');
      await expect(
        page.getByRole('button', { name: 'Filter and sort', exact: true })
      ).toHaveAccessibleDescription(/1 active filter/);
      await open();
      await pick('HTTP method', 'GET');
      await close();
      await expect(page.locator('.footer-count')).toHaveText('4 operations');
      await expect(page.locator('.operations-filter-count')).toHaveText('2');
      await open();
      await page.getByRole('button', { name: 'Reset HTTP', exact: true }).click();
    }
  );
  await check(
    'Section resets preserve other criteria, and filter resets preserve sorting',
    async () => {
      await page.getByLabel('Path', { exact: true }).fill('/events');
      await page.getByLabel('Host', { exact: true }).fill('API.ACME');
      await page.getByLabel('Minimum duration', { exact: true }).fill('5000');
      await page.getByLabel('Maximum duration', { exact: true }).fill('6000');
      await expect(page.locator('.operation-filter-footer')).toContainText('1 matching operations');
      await page.getByRole('radio', { name: 'Status', exact: true }).check();
      await page.getByRole('radio', { name: 'Ascending', exact: true }).check();
      await page.getByRole('button', { name: 'Reset HTTP', exact: true }).click();
      await expect(page.getByLabel('Host', { exact: true })).toHaveValue('API.ACME');
      await page.getByRole('button', { name: 'Reset all filters', exact: true }).click();
      await expect(page.getByRole('radio', { name: 'Status', exact: true })).toBeChecked();
      await expect(page.locator('.operation-filter-footer')).toContainText('0 active filters');
      await close();
      await expect(page.locator('.operations-filter-count')).toHaveCount(0);
      await expect(
        page.getByRole('button', { name: 'Filter and sort', exact: true })
      ).toHaveAccessibleDescription(/No active filters/);
      await open();
      await page.getByRole('button', { name: 'Reset sorting', exact: true }).click();
      await expect(page.getByRole('radio', { name: 'Timestamp', exact: true })).toBeChecked();
    }
  );
  await check(
    'Custom dates and presets replace one another, tags and MCP use captured identities',
    async () => {
      await page.getByLabel('From', { exact: true }).fill('2026-11-20T00:00');
      await expect(page.locator('.operation-filter-footer')).toContainText('5 matching operations');
      await page.getByLabel('Quick time range').selectOption('5M');
      await expect(page.getByLabel('From', { exact: true })).toHaveValue('');
      await page.getByLabel('To', { exact: true }).fill('2026-11-20T23:59');
      await expect(page.getByLabel('Quick time range')).toHaveValue('');
      await page.getByRole('button', { name: 'Reset Time', exact: true }).click();
      await pick('Tags', 'env:staging');
      await pick('MCP tool', 'lookup_inventory');
      await expect(page.locator('.operation-filter-footer')).toContainText('2 matching operations');
      await pick('MCP method', 'tools/call');
      await expect(
        page.getByRole('combobox', { name: 'Add MCP method', exact: true })
      ).toBeVisible();
      await scan('Active multi-value filters');
      await page.screenshot({ path: folder + '/selected-mcp.png' });
      await page.getByRole('button', { name: 'Reset MCP', exact: true }).click();
      await expect(
        page.getByRole('button', { name: 'Remove Tags env:staging', exact: true })
      ).toBeVisible();
      await page.getByRole('button', { name: 'Reset all filters', exact: true }).click();
    }
  );
  await check(
    'Filter and sorting persistence are independently opt-in and can be disabled',
    async () => {
      await page.getByLabel('Path', { exact: true }).fill('/events');
      await page.getByRole('radio', { name: 'Method', exact: true }).check();
      await page.getByRole('switch', { name: 'Keep filters on reload', exact: true }).click();
      await page.reload();
      await open();
      await expect(page.getByLabel('Path', { exact: true })).toHaveValue('/events');
      await expect(page.getByRole('radio', { name: 'Timestamp', exact: true })).toBeChecked();
      await page.getByRole('radio', { name: 'Method', exact: true }).check();
      await page.getByRole('switch', { name: 'Keep sorting on reload', exact: true }).click();
      await page.getByRole('switch', { name: 'Keep filters on reload', exact: true }).click();
      await page.reload();
      await open();
      await expect(page.getByLabel('Path', { exact: true })).toHaveValue('');
      await expect(page.getByRole('radio', { name: 'Method', exact: true })).toBeChecked();
      await page.getByRole('switch', { name: 'Keep sorting on reload', exact: true }).click();
      await close();
    }
  );
  await check(
    'Resource and prompt filters appear for captured operations and survive an empty result',
    async () => {
      const sample = (id, category, method, identity) => ({
        id,
        category,
        method: 'POST',
        path: '/mcp/' + id,
        url: 'https://mcp.test/mcp/' + id,
        date: '2026-11-20',
        time: '12:00:00',
        duration: 10,
        status: 200,
        protocol: 'mcp',
        tags: [],
        query: [],
        requestHeaders: [],
        responseHeaders: [],
        body: { method },
        response: {},
        meta: { mcp: { category, method, [category]: identity } }
      });
      await page.locator('input[type=file]').setInputFiles({
        name: 'capture.json',
        mimeType: 'application/json',
        buffer: Buffer.from(
          JSON.stringify([
            sample('resource', 'resource', 'resources/read', 'docs://guide'),
            sample('prompt', 'prompt', 'prompts/get', 'review')
          ])
        )
      });
      await open();
      await pick('MCP resource', 'docs://guide');
      await expect(page.locator('.operation-filter-footer')).toContainText('1 matching operations');
      await pick('MCP prompt', 'review');
      await expect(page.locator('.operation-filter-footer')).toContainText('0 matching operations');
      await expect(
        page.getByRole('button', { name: 'Remove MCP resource docs://guide', exact: true })
      ).toBeVisible();
      await page.getByRole('button', { name: 'Reset MCP', exact: true }).click();
      await close();
      await page.getByRole('button', { name: 'Sync operations', exact: true }).click();
      await expect(page.locator('.footer-count')).toHaveText('11 operations');
    }
  );
  await check(
    'Narrow drawer remains usable without horizontal overflow and Escape restores trigger focus',
    async () => {
      await page.setViewportSize({ width: 430, height: 932 });
      await open();
      await expect(page.getByRole('dialog')).toBeInViewport();
      expect(
        await page.getByRole('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth)
      ).toBe(true);
      await scan('Filter drawer 430px');
      await page.screenshot({ path: folder + '/narrow.png' });
      await page.getByLabel('Path', { exact: true }).fill('/events');
      await page.keyboard.press('Escape');
      await expect(
        page.getByRole('button', { name: 'Filter and sort', exact: true })
      ).toBeFocused();
      await expect(page.locator('.operations-filter-count')).toHaveText('1');
      await expect(page.locator('.operations-filter-count')).toBeInViewport();
    }
  );
  expect(errors).toEqual([]);
} finally {
  writeFileSync(folder + '/results.json', JSON.stringify({ passed, scans, errors }, null, 2));
  await browser.close();
}
