import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { launchBrowser } from './browser.mjs';
import { useOfflineAssets } from './offline.mjs';

const base = process.env.STORYBOOK_URL || 'http://127.0.0.1:6106';
const output = process.env.REGRESSION_OUTPUT || 'artifacts/phase5';
await mkdir(output, { recursive: true });
const browser = await launchBrowser();
const report = { passed: false, checks: [], contrast: {}, accessibility: {}, errors: [] };
const check = (name) => {
  report.checks.push(name);
  console.log('PASS', name);
};
const url = (story) => `${base}/iframe.html?id=foundation-design-system--${story}&viewMode=story`;
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    colorScheme: 'light',
    reducedMotion: 'reduce',
    permissions: ['clipboard-read', 'clipboard-write']
  });
  await useOfflineAssets(context, base, report.errors);
  const page = await context.newPage();
  page.on('pageerror', (error) => report.errors.push(error.message));
  async function open(story) {
    await page.goto(url(story), { waitUntil: 'networkidle' });
    await expect(page.locator('#storybook-error-message')).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
  }
  async function axe(name) {
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    report.accessibility[name] = result.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      description: v.description,
      nodes: v.nodes.map((n) => n.target)
    }));
    assert.deepEqual(report.accessibility[name], [], `${name}: accessibility violations`);
  }
  await open('light');
  report.fonts = await page.evaluate(async () => {
    for (const weight of [400, 500, 600, 700])
      await document.fonts.load(`${weight} 13px "IBM Plex Sans"`);
    await document.fonts.load('400 13px "JetBrains Mono"');
    return [...document.fonts]
      .filter((f) => ['IBM Plex Sans', 'JetBrains Mono'].includes(f.family.replaceAll('"', '')))
      .map((f) => ({ family: f.family, weight: f.weight, status: f.status }));
  });
  assert.equal(report.fonts.length, 5);
  assert.ok(report.fonts.every((f) => f.status === 'loaded'));
  const controls = page.locator('#controls');
  assert.equal(
    await controls
      .getByRole('button', { name: 'Replay', exact: true })
      .evaluate((e) => e.getBoundingClientRect().height),
    32
  );
  assert.equal(
    await controls
      .getByRole('button', { name: 'Next page', exact: true })
      .evaluate((e) => e.getBoundingClientRect().height),
    28
  );
  check(
    'Packaged IBM Plex Sans and JetBrains Mono load; standard/compact controls measure 32/28px'
  );
  await page.getByRole('link', { name: 'Inspection pattern' }).click();
  await page.getByRole('button', { name: 'Headers 2', exact: true }).click();
  await page.getByRole('button', { name: 'Query 1', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Body', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true'
  );
  await expect(page.getByRole('region', { name: 'Headers 2', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Headers 2', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Query 1', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Copy request payload', exact: true }).click();
  assert.equal(
    JSON.parse(await page.evaluate(() => navigator.clipboard.readText())).order_id,
    'ord_1042'
  );
  await expect(page.getByRole('button', { name: 'Body', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true'
  );
  await page.getByRole('tab', { name: 'Response', exact: true }).click();
  await page.getByRole('tab', { name: 'Request', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Headers 2', exact: true })).toHaveAttribute(
    'aria-expanded',
    'false'
  );
  check(
    'Sections expand independently, copy preserves payload, switching tabs retains section state'
  );
  await page.getByRole('combobox', { name: 'Request method', exact: true }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option', { name: 'POST', exact: true })).toBeVisible();
  assert.equal(
    await page
      .getByRole('option', { name: 'POST', exact: true })
      .evaluate((e) => e.closest('[data-theme]')?.getAttribute('data-theme')),
    'light'
  );
  await page.keyboard.press('Escape');
  await expect(page.getByRole('combobox', { name: 'Request method', exact: true })).toBeFocused();
  check('Keyboard opens select, Escape restores focus, portal inherits the owning theme');
  const palette = await page
    .locator('.inspectr-theme')
    .first()
    .evaluate((e) => {
      const s = getComputedStyle(e);
      const keys = [
        'background',
        'foreground',
        'muted-foreground',
        'primary',
        'primary-foreground',
        'input',
        'selection',
        'request-path',
        'method-get',
        'method-post',
        'method-patch',
        'method-delete',
        'mcp-tool',
        'mcp-tool-foreground',
        'mcp-resource',
        'mcp-resource-foreground',
        'mcp-prompt',
        'mcp-prompt-foreground',
        'protocol',
        'protocol-foreground',
        'authentication',
        'authentication-foreground',
        'stream',
        'stream-foreground',
        'success',
        'success-foreground',
        'warning',
        'warning-foreground',
        'error',
        'error-foreground'
      ];
      return Object.fromEntries(keys.map((key) => [key, s.getPropertyValue(`--ui-${key}`).trim()]));
    });
  const luminance = (hex) => {
    if (/^#[0-9a-f]{3}$/i.test(hex)) {
      hex = `#${hex
        .slice(1)
        .split('')
        .map((value) => value + value)
        .join('')}`;
    }
    assert.match(hex, /^#[0-9a-f]{6}$/i, `Expected resolved palette color: ${hex}`);
    const values = hex
      .replace('#', '')
      .match(/../g)
      .map((v) => parseInt(v, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
  };
  const pairs = [
    ['foreground', 'background', 4.5],
    ['muted-foreground', 'background', 4.5],
    ['primary-foreground', 'primary', 4.5],
    ['input', 'background', 3],
    ['primary', 'background', 3],
    ['request-path', 'selection', 4.5],
    ...['get', 'post', 'patch', 'delete'].map((k) => [`method-${k}`, 'selection', 4.5]),
    ...[
      'mcp-tool',
      'mcp-resource',
      'mcp-prompt',
      'protocol',
      'authentication',
      'stream',
      'success',
      'warning',
      'error'
    ].map((k) => [`${k}-foreground`, k, 4.5])
  ];
  for (const [foreground, background, min] of pairs) {
    const a = luminance(palette[foreground]),
      b = luminance(palette[background]);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    report.contrast[`${foreground}/${background}`] = Number(ratio.toFixed(2));
    assert.ok(ratio >= min, `${foreground}/${background}: ${ratio} below ${min}`);
  }
  check('Light-mode text pairs meet 4.5:1; field border and focus accent meet 3:1');
  await axe('light-desktop');
  await page.screenshot({ path: path.join(output, 'foundation-light.png'), fullPage: true });
  await page.setViewportSize({ width: 720, height: 900 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({
    path: path.join(output, 'foundation-zoom-equivalent.png'),
    fullPage: true
  });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await axe('light-narrow');
  await page.screenshot({ path: path.join(output, 'foundation-narrow.png'), fullPage: true });
  check(
    'Light desktop/narrow accessibility scans pass; 720px zoom equivalent and 390px layouts have no page overflow'
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await open('light');
  assert.equal(
    await page
      .locator('.inspectr-theme')
      .first()
      .evaluate((e) => getComputedStyle(e).backgroundColor),
    'rgb(255, 255, 255)'
  );
  await open('dark-compatibility');
  await axe('dark-compatibility');
  await page.screenshot({
    path: path.join(output, 'foundation-dark-compatibility.png'),
    fullPage: true
  });
  await open('embedded-themes');
  const instances = page.locator('.ds-embed');
  for (const [index, expected] of [
    [0, 'rgb(225, 243, 247)'],
    [1, 'rgb(36, 55, 70)']
  ]) {
    const trigger = instances.nth(index).getByRole('combobox');
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    const option = page.getByRole('option', { name: 'POST', exact: true });
    await expect(option).toBeVisible();
    assert.equal(
      await option.evaluate(
        (e) => getComputedStyle(e.closest('.ui-select-content')).backgroundColor
      ),
      expected
    );
    assert.equal(
      await option.evaluate((e) => e.closest('.inspectr-theme')?.querySelector('h2')?.textContent),
      index ? 'Operations workspace' : 'Customer workspace'
    );
    await page.screenshot({
      path: path.join(output, `embedded-menu-${index + 1}.png`),
      fullPage: true
    });
    await page.keyboard.press('Escape');
  }
  assert.match(
    await page.locator('.ds-host > header h1').evaluate((e) => getComputedStyle(e).fontFamily),
    /Georgia/
  );
  await axe('embedded-themes');
  check(
    'Two embedded instances and their portaled menus keep independent legacy token overrides; host typography remains intact'
  );
  const touch = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce'
  });
  await useOfflineAssets(touch, base, report.errors);
  const touchPage = await touch.newPage();
  await touchPage.goto(url('light'), { waitUntil: 'networkidle' });
  assert.ok(
    (await touchPage
      .locator('#controls')
      .getByRole('button', { name: 'Replay', exact: true })
      .evaluate((e) => e.getBoundingClientRect().height)) >= 36
  );
  await touchPage.getByRole('button', { name: 'Try pending state', exact: true }).click();
  const motion = await touchPage
    .locator('.ds-spin')
    .evaluate((e) => getComputedStyle(e).animationName);
  assert.equal(motion, 'none');
  await touch.close();
  check(
    'Coarse-pointer controls expand to 36px; reduced motion disables pending spinner animation'
  );
  await context.close();
  assert.deepEqual(report.errors, []);
  report.passed = true;
} finally {
  await browser.close();
  await writeFile(path.join(output, 'design-system.json'), JSON.stringify(report, null, 2));
}
