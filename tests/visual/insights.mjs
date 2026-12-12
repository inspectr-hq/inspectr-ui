import { mkdir, writeFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { launchBrowser } from './browser.mjs';
import { useOfflineAssets } from './offline.mjs';

const base = process.env.STORYBOOK_URL || 'http://127.0.0.1:6106';
const output = process.env.REGRESSION_OUTPUT || 'artifacts/phase7/insights';
await mkdir(output, { recursive: true });
const report = { passed: false, checks: [], accessibility: {}, errors: [] };
const browser = await launchBrowser();
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    timezoneId: 'Europe/Brussels',
    reducedMotion: 'reduce'
  });
  await useOfflineAssets(context, base, report.errors);
  const page = await context.newPage();
  page.on('pageerror', (error) => report.errors.push(error.message));
  const open = async (story) => {
    await page.goto(`${base}/iframe.html?id=apps-insights-insightsapp--${story}&viewMode=story`);
    await expect(
      page.getByRole('heading', { name: 'Insights Explorer', exact: true })
    ).toBeVisible();
  };
  const capture = async (name) => {
    await page.screenshot({
      path: `${output}/${name}.png`,
      fullPage: true,
      animations: 'disabled'
    });
    const scan = await new AxeBuilder({ page }).include('.insights-shell').analyze();
    report.accessibility[name] = scan.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map(({ target }) => target)
    }));
    expect(scan.violations).toEqual([]);
  };
  const check = (label) => {
    report.checks.push(label);
    console.log('PASS', label);
  };
  await open('populated');
  await expect(page.locator('.recharts-line-curve')).toHaveCount(8);
  await capture('endpoints');
  check('Endpoint charts, semantic metrics and comparison labels render');

  await page.getByRole('tab', { name: 'Table', exact: true }).click();
  await expect(page.getByText('50 results • 72 total', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('22 results • 72 total', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /^Filter Status code: 504 / }).press('Enter');
  await expect(page.getByRole('button', { name: /^Filter Status code: 504 / })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await expect(page.getByText('5 results • 5 total', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Clear all (1)', exact: true }).click();
  await expect(page.getByText('50 results • 72 total', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '504', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Filter Status code: 504 / })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await page.getByRole('button', { name: 'Clear all (1)', exact: true }).click();
  await expect(page.getByText('50 results • 72 total', { exact: true })).toBeVisible();
  await capture('table');
  check('Pagination, keyboard facet selection, chart legend filters and reset preserve queries');

  const custom = page.getByRole('button', { name: 'Custom', exact: true });
  await custom.click();
  const dialog = page.getByRole('dialog', { name: 'Custom date range', exact: true });
  await expect(dialog.getByLabel('Start time', { exact: true })).toHaveValue('00:00');
  await expect(dialog.getByLabel('End time', { exact: true })).toHaveValue('23:59');
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Brussels' }).format(
    new Date()
  );
  await dialog.getByLabel('Start date', { exact: true }).fill('2099-01-01');
  await dialog.getByLabel('End date', { exact: true }).fill(today);
  await dialog.getByRole('button', { name: 'Apply range', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('Start must be before end');
  await page.screenshot({ path: `${output}/range-validation.png`, animations: 'disabled' });
  const rangeScan = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
  report.accessibility['custom-range'] = rangeScan.violations;
  expect(rangeScan.violations).toEqual([]);
  await dialog.getByLabel('Start date', { exact: true }).fill(today);
  await dialog.getByRole('button', { name: 'Apply range', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(custom).toBeFocused();
  await expect(page.getByText('24 results • 24 total', { exact: true })).toBeVisible();
  check('Local dates, invalid-range feedback, valid application and dialog focus return work');

  await page.getByRole('tab', { name: 'Timeline', exact: true }).click();
  await expect(page.getByText('24 operations', { exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Filter timeline by tag' }).click();
  await page.getByRole('option', { name: 'source:webhook', exact: true }).click();
  await expect(page.getByText('6 operations', { exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Group by tags', exact: true }).check();
  await expect(page.getByRole('checkbox', { name: 'Group by tags', exact: true })).toBeChecked();
  await page.getByRole('combobox', { name: 'Filter timeline by tag' }).click();
  await page.getByRole('option', { name: 'All tags', exact: true }).click();
  await expect(page.getByText('24 operations', { exact: true })).toBeVisible();
  await capture('timeline-grouped');
  await page.getByRole('checkbox', { name: 'Group by tags', exact: true }).uncheck();
  await capture('timeline');
  check('Timeline date range, tag filtering and tag grouping retain all captured operations');

  await page.getByRole('tab', { name: 'Trace explorer', exact: true }).click();
  await page.getByRole('button', { name: /^Inspect trace step: GET \/v2\/stock/ }).click();
  await expect(page).toHaveURL(/traceOp=insight-002/);
  await expect(page.getByText('insight-002', { exact: true })).toBeVisible();
  await capture('trace-explorer');
  await page.getByRole('tab', { name: 'Trace timeline', exact: true }).click();
  await expect(page).toHaveURL(/view=trace-timeline/);
  await expect(page).toHaveURL(/traceOp=insight-002/);
  await capture('trace-timeline');
  check('Both trace views preserve operation selection and deep links');

  await page.getByRole('tab', { name: 'List', exact: true }).click();
  await expect(page.locator('.insights-operation')).toHaveCount(72);
  await capture('list');
  await open('empty');
  await expect(
    page.getByText('No endpoint activity to display yet.', { exact: true })
  ).toBeVisible();
  await expect(page.getByRole('region', { name: 'Traffic summary' })).toContainText('0 ms');
  await capture('empty');
  await open('error');
  await expect(page.getByRole('alert')).toContainText('Analytics service unavailable');
  await page.getByRole('button', { name: 'Retry summary' }).click();
  await expect(page.getByRole('alert')).toContainText('Analytics service unavailable');
  await capture('error');
  await open('series-error');
  await expect(page.getByText('Series unavailable', { exact: true })).toHaveCount(4);
  await capture('series-error');
  await open('loading');
  await expect(page.getByText('Loading endpoint summary…', { exact: true })).toBeVisible();
  await capture('loading');
  await open('long-paths');
  await expect(page.locator('.recharts-line-curve')).toHaveCount(8);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440);
  await capture('long-paths');
  check('Populated, empty, failed, loading and long-path states stay readable');
  expect(report.errors).toEqual([]);
  report.passed = true;
} finally {
  await writeFile(`${output}/results.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
