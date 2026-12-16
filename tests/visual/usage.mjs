import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { launchBrowser } from './browser.mjs';
import { useOfflineAssets } from './offline.mjs';

const base = process.env.STORYBOOK_URL || 'http://127.0.0.1:6106';
const output = 'artifacts/phase7/usage';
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
  const open = async (story) => {
    await page.goto(`${base}/iframe.html?id=apps-usage-usageapp--${story}&viewMode=story`);
    await expect(page.getByRole('heading', { name: 'Usage Overview', exact: true })).toBeVisible();
  };
  const scan = async (name) => {
    const target = (await page.getByRole('dialog').count())
      ? '.configuration-dialog'
      : '.usage-shell';
    const result = await new AxeBuilder({ page })
      .include(target)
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
  await open('populated');
  await expect(page.getByRole('region', { name: 'Operations', exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const heights = await page
    .locator('.usage-actions button')
    .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
  assert.ok(
    heights.every((height) => height === 28),
    `Button heights ${heights}`
  );
  await scan('populated');
  await page.screenshot({ path: `${output}/overview.png`, fullPage: true });
  await page.getByRole('button', { name: 'License details' }).click();
  await expect(page.getByRole('dialog', { name: 'License overview' })).toBeVisible();
  await scan('license-overview');
  await page.screenshot({ path: `${output}/license-overview.png` });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'License details' })).toBeFocused();
  await page.getByRole('button', { name: 'Update license', exact: true }).click();
  const update = page.getByRole('dialog', { name: 'Update license' });
  await update.getByRole('button', { name: 'Apply license' }).click();
  await expect(update.getByLabel('License key')).toBeFocused();
  await scan('license-validation');
  await update.getByLabel('License key').fill('storybook-demo-key');
  await update.getByRole('button', { name: 'Apply license' }).click();
  await expect(update).toHaveCount(0);
  await expect(page.locator('.usage-plan')).toContainText('Pro');
  await scan('license-applied');
  report.checks.push(
    'Compact metrics, license details, validation, apply, Escape and focus return'
  );
  for (const story of [
    'near-limit',
    'zero-limit',
    'missing-metrics',
    'license-unavailable',
    'pro-workspace',
    'starting',
    'error',
    'loading'
  ]) {
    await open(story);
    if (story === 'loading') await expect(page.getByRole('status')).toContainText('Loading usage');
    else if (story === 'error') await expect(page.getByRole('alert')).toBeVisible();
    else await expect(page.getByRole('region', { name: 'Operations', exact: true })).toBeVisible();
    if (story === 'zero-limit')
      await expect(page.getByRole('region', { name: 'MCP usage' })).toContainText('0 of 0 uses');
    if (story === 'missing-metrics')
      await expect(page.locator('.usage-operation-total').first()).toHaveText('N/A');
    await scan(story);
  }
  await open('recoverable-error');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('region', { name: 'Operations', exact: true })).toBeVisible();
  await scan('recovered');
  await open('license-update-error');
  await page.getByRole('button', { name: 'Update license', exact: true }).click();
  await page.getByLabel('License key').fill('storybook-demo-key');
  await page.getByRole('button', { name: 'Apply license' }).click();
  await expect(page.getByRole('alert')).toBeFocused();
  await expect(page.getByLabel('License key')).toHaveValue('storybook-demo-key');
  await scan('license-error');
  report.checks.push('Limits, unavailable data, loading, errors, retry and failed license drafts');
  await page.goto(`${base}/iframe.html?id=apps-workspace-workspace--usage&viewMode=story`);
  await expect(page.getByRole('heading', { name: 'Usage Overview' })).toBeVisible();
  await expect(page.getByText('1,842', { exact: true })).toBeVisible();
  const padding = await page.locator('.usage-shell').evaluate((node) => ({
    outer: getComputedStyle(node.parentElement).padding,
    inner: getComputedStyle(node).padding
  }));
  assert.equal(padding.outer, '0px');
  assert.equal(padding.inner, '16px');
  await scan('workspace');
  await page.screenshot({ path: `${output}/workspace.png`, fullPage: true });
  await page.getByRole('button', { name: 'Request History', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Search requests' })).toBeVisible();
  report.checks.push('Workspace navigation, real metrics and a single 16px content inset');
  assert.deepEqual(report.errors, []);
  report.passed = true;
} finally {
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
console.log(JSON.stringify(report, null, 2));
