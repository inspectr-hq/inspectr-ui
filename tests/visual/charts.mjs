import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { launchBrowser } from './browser.mjs';
import { useOfflineAssets } from './offline.mjs';
const base = process.env.STORYBOOK_URL || 'http://127.0.0.1:6106';
const output = process.env.REGRESSION_OUTPUT || 'artifacts/phase6';
await mkdir(output, { recursive: true });
const browser = await launchBrowser();
const report = { passed: false, checks: [], accessibility: {}, errors: [] };
const check = (name) => {
  report.checks.push(name);
  console.log('PASS', name);
};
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
    await page.goto(`${base}/iframe.html?id=foundation-charts--${story}&viewMode=story`, {
      waitUntil: 'networkidle'
    });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('#storybook-error-message')).toHaveCount(0);
    await expect(page.locator('.recharts-surface').first()).toBeVisible();
  };
  const axe = async (name) => {
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    report.accessibility[name] = result.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.target)
    }));
    assert.deepEqual(report.accessibility[name], [], `${name}: accessibility scan`);
  };
  await open('light');
  const volume = page.locator('[data-slot="chart"][aria-label="Request volume"]');
  const bar = volume.locator('.recharts-bar-rectangle').first();
  await bar.hover();
  await expect(volume.locator('.recharts-tooltip-wrapper')).toContainText('120 requests');
  await bar.click();
  await expect(page.getByLabel('Bar selection')).toContainText('"startMs":1768471200000');
  await expect(page.getByLabel('Bar selection')).toContainText('"categoryClicked":"Requests"');
  await bar.click();
  await expect(page.getByLabel('Bar selection')).toHaveText('null');
  assert.deepEqual(await volume.getByRole('button').allTextContents(), ['Requests', 'Errors']);
  await volume.getByRole('button', { name: 'Errors', exact: true }).click();
  await expect(page.getByLabel('Bar selection')).toContainText('"eventType":"category"');
  await volume.getByRole('button', { name: 'Errors', exact: true }).click();
  await expect(page.getByLabel('Bar selection')).toHaveText('null');
  check(
    'Bar payload retains original time range; legend order, category selection and reset are preserved'
  );
  const plot = volume.getByRole('application', { name: 'Request volume', exact: true });
  await plot.focus();
  await plot.press('ArrowRight');
  await expect(volume.locator('.recharts-tooltip-wrapper')).toBeVisible();
  await plot.press('Enter');
  await expect(page.getByLabel('Bar selection')).toContainText('"eventType":"bar"');
  await plot.press('Escape');
  await expect(page.getByLabel('Bar selection')).toHaveText('null');
  const focus = await plot.evaluate((e) => ({
    outline: getComputedStyle(e).outlineStyle,
    width: getComputedStyle(e).outlineWidth
  }));
  assert.equal(focus.outline, 'solid');
  assert.equal(focus.width, '2px');
  check('Arrow keys inspect chart data; Enter selects and Escape resets with visible chart focus');
  const duration = page.locator('[data-slot="chart"][aria-label="Response duration"]');
  const durationStroke = await duration
    .locator('.recharts-area-curve')
    .evaluate((e) => getComputedStyle(e).stroke);
  assert.notEqual(durationStroke, 'none');
  assert.notEqual(durationStroke, 'rgb(0, 0, 0)');
  const curve = await duration.locator('.recharts-area-curve').getAttribute('d');
  assert.ok(curve && !curve.includes('NaN'));
  await duration.getByRole('application').focus();
  await duration.getByRole('application').press('ArrowRight');
  await expect(duration.locator('.recharts-tooltip-wrapper')).toContainText('ms');
  await expect(duration.locator('.recharts-tooltip-wrapper')).toContainText('Response time (p95)');
  check('Metric names with spaces/punctuation retain scoped colors and duration formatting');
  const donut = page.locator('[data-slot="chart"][aria-label="Status distribution"]');
  const slice = donut.locator('.recharts-sector').first();
  const arcBox = await slice.boundingBox();
  const arcPosition = { x: arcBox.width / 2 + 16, y: 12 };
  await slice.click({ position: arcPosition });
  await expect(page.getByLabel('Slice selection')).toContainText('"name":"Success"');
  await page.mouse.move(1, 1);
  const opacity = await donut
    .locator('.recharts-sector')
    .evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).opacity));
  assert.equal(opacity[0], '1');
  assert.ok(opacity.slice(1).every((value) => Number(value) === 0.3));
  await slice.click({ position: arcPosition });
  await expect(page.getByLabel('Slice selection')).toHaveText('null');
  check('Donut selection persists without hover and resets on a repeated slice click');
  const trend = page.locator('[data-slot="chart"][aria-label="Request trend"]');
  const trendPlot = trend.getByRole('application');
  await trendPlot.focus();
  await trendPlot.press('ArrowRight');
  await expect(trend.locator('.recharts-tooltip-wrapper')).toBeVisible();
  await trendPlot.press('Enter');
  await expect(page.getByLabel('Point selection')).toContainText('"eventType":"dot"');
  await trendPlot.press('Escape');
  await expect(page.getByLabel('Point selection')).toHaveText('null');
  const piePlot = donut.getByRole('application');
  await piePlot.focus();
  await piePlot.press('ArrowRight');
  await expect(donut.locator('[data-slot="chart-keyboard-tooltip"]')).toBeVisible();
  await piePlot.press('Enter');
  await expect(page.getByLabel('Slice selection')).toContainText('"eventType":"slice"');
  await piePlot.press('Escape');
  await expect(page.getByLabel('Slice selection')).toHaveText('null');
  check('Line-point and donut selections also work from the keyboard without mouse events');
  await page.screenshot({ path: path.join(output, 'charts-light.png'), fullPage: true });
  await axe('light');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await axe('narrow');
  await page.screenshot({ path: path.join(output, 'charts-narrow.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await open('dark-compatibility');
  await axe('dark');
  await page.screenshot({ path: path.join(output, 'charts-dark.png'), fullPage: true });
  check(
    'Light, dark and narrow charts render without page overflow or automated accessibility violations'
  );
  await open('empty-and-sparse');
  await expect(page.getByText('No requests in this interval', { exact: true })).toBeVisible();
  await expect(page.getByText('No data', { exact: true })).toHaveCount(1);
  assert.ok((await page.locator('[aria-label="Single observation"] .recharts-dot').count()) >= 1);
  assert.ok((await page.locator('[aria-label="Missing buckets"] .recharts-dot').count()) >= 2);
  const paths = await page
    .locator('svg path[d]')
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('d')));
  assert.ok(paths.every((d) => !d.includes('NaN')));
  await axe('empty-and-sparse');
  await page.screenshot({ path: path.join(output, 'charts-sparse.png'), fullPage: true });
  check('Empty, zero, single-point and null-gap data remain visible without invalid SVG geometry');
  await open('embedded-themes');
  const colors = await page.locator('.chart-embedded').evaluateAll((roots) =>
    roots.map((root) => ({
      id: root.querySelector('[data-chart]').dataset.chart,
      fill: getComputedStyle(
        root.querySelector('.recharts-bar-rectangle path, .recharts-bar-rectangle rect')
      ).fill
    }))
  );
  assert.notEqual(colors[0].id, colors[1].id);
  assert.equal(colors[0].fill, 'rgb(37, 99, 235)');
  assert.equal(colors[1].fill, 'rgb(147, 180, 255)');
  report.embeddedColors = colors;
  await axe('embedded');
  await page.screenshot({ path: path.join(output, 'charts-embedded.png'), fullPage: true });
  check(
    'Official chart config has isolated IDs and independent light/dark colors on the same page'
  );
  await context.close();
  assert.deepEqual(report.errors, []);
  report.passed = true;
} finally {
  await browser.close();
  await writeFile(path.join(output, 'charts.json'), JSON.stringify(report, null, 2));
}
