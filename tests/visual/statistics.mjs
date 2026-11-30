import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { launchBrowser } from './browser.mjs';
import { useOfflineAssets } from './offline.mjs';

const base = process.env.STORYBOOK_URL || 'http://127.0.0.1:6106';
const output = 'artifacts/phase7/statistics';
await mkdir(output, { recursive: true });
const browser = await launchBrowser();
const report = { passed: false, accessibility: {}, checks: [], errors: [] };
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    colorScheme: 'light',
    reducedMotion: 'reduce',
    timezoneId: 'Europe/Brussels'
  });
  await useOfflineAssets(context, base, report.errors);
  const page = await context.newPage();
  page.on('pageerror', (error) => report.errors.push(error.message));
  const open = async (story) => {
    await page.goto(`${base}/iframe.html?id=apps-dashboard-dashboardapp--${story}&viewMode=story`);
    await expect(page.getByRole('heading', { name: 'Statistics', exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
  };
  const scan = async (name) => {
    const target = (await page.getByRole('dialog').count())
      ? '.configuration-dialog'
      : '.statistics-shell';
    const result = await new AxeBuilder({ page })
      .include(target)
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    report.accessibility[name] = result.violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map((node) => node.target)
    }));
    assert.equal(
      result.violations.length,
      0,
      `${name}: ${JSON.stringify(report.accessibility[name])}`
    );
  };
  const check = (name) => {
    report.checks.push(name);
    console.log('PASS', name);
  };
  const firstMetric = (region) => region.locator('.statistics-metrics dd').first().textContent();

  await open('populated');
  await expect(page.getByRole('region', { name: 'HTTP summary', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'MCP summary', exact: true })).toBeVisible();
  await expect(page.locator('.recharts-surface').first()).toBeVisible();
  assert.ok((await page.locator('.recharts-surface').count()) >= 10);
  const heights = await page
    .locator('.statistics-actions button')
    .evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().height));
  assert.ok(
    heights.every((height) => height === 28),
    `Compact control heights: ${heights}`
  );
  await page.screenshot({ path: `${output}/overview.png` });
  await scan('overview');
  await page.getByRole('button', { name: 'P99', exact: true }).click();
  await expect(page.getByRole('button', { name: 'P99', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false'
  );
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByRole('button', { name: 'P99', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false'
  );
  await page.getByRole('region', { name: 'MCP statistics', exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${output}/mcp.png` });
  check('Overview, MCP charts, compact controls and percentile retention');

  await page.getByRole('tab', { name: 'Compare', exact: true }).click();
  const left = page.getByRole('region', { name: 'Dataset A', exact: true });
  const right = page.getByRole('region', { name: 'Dataset B', exact: true });
  await expect(left.getByRole('region', { name: 'HTTP summary' })).toBeVisible();
  await expect(right.getByRole('region', { name: 'HTTP summary' })).toBeVisible();
  assert.notEqual(await firstMetric(left), await firstMetric(right));
  await page.getByRole('combobox', { name: /^Dataset A:/ }).click();
  await page.getByRole('option', { name: 'env:staging', exact: true }).click();
  await expect(left.getByRole('region', { name: 'HTTP summary' })).toBeVisible();
  const beforeInterval = await firstMetric(left);
  await page.getByRole('combobox', { name: 'Statistics interval' }).click();
  await page.getByRole('option', { name: 'Daily', exact: true }).click();
  await expect(left.getByRole('region', { name: 'HTTP summary' })).toBeVisible();
  assert.equal(await firstMetric(left), beforeInterval);
  await page.screenshot({ path: `${output}/compare.png` });
  await scan('compare');
  check('Labeled datasets, distinct tag comparisons and interval grouping without changing totals');

  await page.getByRole('button', { name: 'Custom', exact: true }).click();
  const range = page.getByRole('dialog', { name: 'Custom date range' });
  await range.getByLabel('Start date', { exact: true }).fill('2099-12-31');
  await range.getByRole('button', { name: 'Apply range' }).click();
  await expect(range.getByRole('alert')).toBeFocused();
  await scan('range-validation');
  await range.getByLabel('Start date', { exact: true }).fill('2026-11-28');
  await range.getByLabel('Start time', { exact: true }).fill('08:10');
  await range.getByLabel('End date', { exact: true }).fill('2026-11-29');
  await range.getByLabel('End time', { exact: true }).fill('09:20');
  await range.getByRole('button', { name: 'Apply range' }).click();
  await expect(range).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Custom', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await expect(page.locator('.statistics-range-label')).toContainText('28 Nov 2026, 08:10');
  check('Local custom range, validation focus and comparison range updates');

  for (const story of [
    'empty',
    'zero-metrics',
    'missing-metrics',
    'mcp-error',
    'error',
    'comparison-error'
  ]) {
    await open(story);
    if (story === 'error')
      await expect(
        page.getByRole('button', { name: 'Retry statistics', exact: true })
      ).toBeVisible();
    else if (story === 'comparison-error')
      await expect(
        page.getByRole('button', { name: 'Retry comparison', exact: true })
      ).toBeVisible();
    else
      await expect(page.getByRole('region', { name: 'HTTP summary', exact: true })).toBeVisible();
    if (story === 'zero-metrics')
      await expect(page.getByRole('region', { name: 'HTTP summary' })).toContainText('0.0%');
    if (story === 'missing-metrics')
      await expect(page.getByRole('region', { name: 'HTTP summary' })).toContainText('N/A');
    if (story === 'mcp-error')
      await expect(
        page.getByRole('button', { name: 'Retry MCP statistics', exact: true })
      ).toBeVisible();
    await scan(story);
  }
  await open('loading');
  await expect(page.getByText('Loading statistics…', { exact: true }).first()).toBeVisible();
  await scan('loading');
  check(
    'Empty, zero, unavailable latency, partial MCP error, HTTP error, comparison error and loading'
  );

  await open('recoverable-error');
  await page.getByRole('button', { name: 'Retry statistics', exact: true }).click();
  await expect(page.getByRole('region', { name: 'HTTP summary' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear all operation stats' }).click();
  const clear = page.getByRole('dialog', { name: 'Clear all operation stats?' });
  await clear.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('region', { name: 'HTTP summary' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear all operation stats' }).click();
  await clear.getByRole('button', { name: 'Clear statistics', exact: true }).click();
  await expect(clear).toHaveCount(0);
  await expect(
    page.getByText('No operations in this range. Try a different date range or tag.')
  ).toBeVisible();
  await scan('cleared');
  await open('clear-error');
  await page.getByRole('region', { name: 'HTTP summary' }).waitFor();
  await page.getByRole('button', { name: 'Clear all operation stats' }).click();
  await clear.getByRole('button', { name: 'Clear statistics', exact: true }).click();
  await expect(clear.getByRole('alert')).toBeFocused();
  await scan('clear-error');
  check('Retry, confirmed clearing, cancellation and failed-clear focus');

  await page.goto(`${base}/iframe.html?id=apps-workspace-workspace--statistics&viewMode=story`);
  await expect(page.getByRole('heading', { name: 'Statistics', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'MCP summary', exact: true })).toBeVisible();
  const modulePadding = await page.locator('.statistics-shell').evaluate((element) => ({
    outer: getComputedStyle(element.parentElement).padding,
    inner: getComputedStyle(element).padding
  }));
  assert.equal(modulePadding.outer, '0px');
  assert.equal(modulePadding.inner, '16px');
  await page.screenshot({ path: `${output}/workspace.png` });
  await scan('workspace-statistics');
  check('Statistics in the main Workspace uses the same data and a single content inset');

  assert.deepEqual(report.errors, []);
  report.passed = true;
} finally {
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
