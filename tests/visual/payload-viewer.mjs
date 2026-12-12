import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { launchBrowser } from './browser.mjs';
import { useOfflineAssets } from './offline.mjs';

// Bundle only the local, public fixture module so Node resolves the prototype's extensionless imports.
const compiled = await build({
  entryPoints: ['stories/fixtures/payloadFixtures.js'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false
});
const fixtureBundle = path.resolve('artifacts/phase8/payload-viewer/fixture-bundle.mjs');
await mkdir(path.dirname(fixtureBundle), { recursive: true });
await writeFile(fixtureBundle, compiled.outputFiles[0].text);
// The prototype chooses optional fixture variants from location.search in a browser.
globalThis.location = { search: '' };
const { payloadFixtures, formatFixture } = await import(pathToFileURL(fixtureBundle).href);
delete globalThis.location;

const base = process.env.STORYBOOK_URL || 'http://127.0.0.1:6106',
  output = 'artifacts/phase8/payload-viewer';
await mkdir(output, { recursive: true });
const browser = await launchBrowser();
const report = { passed: false, matrix: [], accessibility: {}, checks: [], errors: [] };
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
  const open = (story) =>
    page.goto(
      `${base}/iframe.html?id=components-payloads-viewercomparison--${story}&viewMode=story`
    );
  const code = () => page.getByRole('region', { name: 'Payload code', exact: true });
  const engine = async (name) => {
    await page.getByRole('tab', { name, exact: true }).click();
  };
  const choose = async (label, name) => {
    await page.getByRole('combobox', { name: label, exact: true }).click();
    await page.getByRole('option', { name, exact: true }).click();
  };
  const copy = async (expected) => {
    await page.getByRole('button', { name: 'Copy payload', exact: true }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
  };
  const scan = async (name) => {
    const result = await new AxeBuilder({ page })
      .include('#storybook-root')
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
  await open('checkout-request');
  await expect(page.getByRole('tab', { name: 'Monaco', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await copy(formatFixture(payloadFixtures[0]));
  await engine('Code Block');
  await scan('json');
  await page.screenshot({ path: `${output}/json.png` });
  for (const fixture of payloadFixtures) {
    await choose('Payload example', fixture.name);
    for (const representation of ['Formatted', 'Raw']) {
      await choose('Representation', representation);
      const expected = representation === 'Raw' ? fixture.raw : formatFixture(fixture),
        start = Date.now();
      await expect(code()).toBeVisible();
      await copy(expected);
      const size = await page.locator('.payload-document-size').textContent();
      const row = {
        fixture: fixture.id,
        representation: representation.toLowerCase(),
        bytes: new TextEncoder().encode(expected).length,
        lines: expected.split('\n').length,
        interactionMs: Date.now() - start
      };
      assert.ok(size.includes(`${row.bytes.toLocaleString('en-US')} bytes`));
      const fold = page.getByRole('button', { name: 'Fold all', exact: true });
      if (await fold.isEnabled()) {
        const expandedRows = await code().locator('[data-source-line]').count();
        await fold.click();
        assert.ok((await code().locator('[data-source-line]').count()) < expandedRows);
        await copy(expected);
        await page.getByRole('button', { name: 'Unfold all', exact: true }).click();
      }
      await page.getByRole('button', { name: 'Find in payload', exact: true }).click();
      await page.getByRole('searchbox', { name: 'Find in payload' }).fill('needle');
      const count = [...expected.matchAll(/needle/giu)].length;
      await expect(page.getByRole('status', { name: 'Find results' })).toHaveText(
        `${count ? 1 : 0} of ${count.toLocaleString('en-US')}`
      );
      if (count) {
        await expect(code().locator('mark[data-active="true"]').first()).toBeVisible();
        if (count > 1) {
          await page.getByRole('button', { name: 'Next match' }).click();
          await expect(page.getByRole('status', { name: 'Find results' })).toHaveText(
            `2 of ${count.toLocaleString('en-US')}`
          );
        }
      }
      await page.getByRole('button', { name: 'Close find' }).click();
      await expect(code()).toBeFocused();
      report.matrix.push(row);
    }
    console.log('PASS', fixture.id);
  }
  report.checks.push(
    `Raw/formatted full copy, folding and literal find across ${payloadFixtures.length} fixtures`
  );
  await open('deeply-nested');
  await engine('Code Block');
  await page.getByRole('button', { name: 'Fold all', exact: true }).click();
  await code().focus();
  await page.keyboard.press('Control+f');
  await page.getByRole('searchbox').fill('hidden search needle');
  await expect(code().locator('mark[data-active="true"]').first()).toBeVisible();
  await scan('deep-find');
  await page.screenshot({ path: `${output}/deep-find.png` });
  await page.keyboard.press('Escape');
  await expect(code()).toBeFocused();
  await engine('Monaco');
  await engine('Code Block');
  await expect(code()).toContainText('hidden search needle');
  await choose('Payload example', 'SOAP response');
  await page.getByRole('button', { name: 'Fold all', exact: true }).click();
  await scan('xml-folded');
  await page.screenshot({ path: `${output}/xml-folded.png` });
  await page.getByRole('button', { name: 'Unfold all', exact: true }).click();
  await scan('xml-expanded');
  await page.screenshot({ path: `${output}/xml.png` });
  await choose('Payload example', 'Truncated XML');
  await expect(page.getByText(/Invalid XML/)).toBeVisible();
  await scan('invalid-xml');
  await open('request-panel');
  await engine('Code Block');
  await page.getByRole('button', { name: 'Fold all', exact: true }).click();
  await page.getByRole('button', { name: 'Query Parameters (1)' }).click();
  await page.getByRole('button', { name: 'Headers', exact: true }).click();
  assert.equal(await code().locator('[data-source-line]').count(), 1);
  await scan('request-panel');
  await page.screenshot({ path: `${output}/request-panel.png` });
  await open('xml-response-panel');
  await engine('Code Block');
  await scan('response-panel');
  await open('independent-themes');
  await expect(page.getByRole('tab', { name: 'Code Block', exact: true })).toHaveCount(2);
  for (const tab of await page.getByRole('tab', { name: 'Code Block', exact: true }).all())
    await tab.click();
  await scan('embedded-themes');
  await expect(page.locator('.payload-token-key').first()).toBeVisible();
  const colors = await page
    .locator('.payload-token-key')
    .evaluateAll((nodes) => [
      getComputedStyle(nodes[0]).color,
      getComputedStyle(nodes[nodes.length - 1]).color
    ]);
  assert.notEqual(colors[0], colors[1]);
  await page.screenshot({ path: `${output}/themes.png` });
  await open('narrow-container');
  await engine('Code Block');
  await page.getByRole('button', { name: 'Find in payload', exact: true }).click();
  await scan('narrow');
  const width = await page
    .locator('.payload-comparison')
    .evaluate((node) => ({ scroll: node.scrollWidth, client: node.clientWidth }));
  assert.ok(width.scroll <= width.client);
  await choose('Payload example', 'Long unbroken line');
  await page.getByRole('button', { name: 'Wrap lines' }).click();
  const scroll = await code().evaluate((node) => ({
    scroll: node.scrollWidth,
    client: node.clientWidth
  }));
  assert.ok(scroll.scroll <= scroll.client + 1, JSON.stringify(scroll));
  await page.goto(
    `${base}/iframe.html?id=components-operations-requestcontent--default&viewMode=story&inspectr_payload_viewer=compare`
  );
  await expect(page.locator('.monaco-editor')).toBeVisible();
  assert.equal(await page.getByRole('tab', { name: 'Code Block', exact: true }).count(), 0);
  await page.goto(
    `${base}/iframe.html?id=apps-workspace-workspace--payload-viewer-comparison&viewMode=story`
  );
  await expect(
    page.getByRole('heading', { name: '/webhooks/payments', exact: true })
  ).toBeVisible();
  await engine('Code Block');
  await scan('workspace');
  await page.screenshot({ path: `${output}/workspace.png` });
  report.checks.push(
    'Scoped shortcuts, state retention, JSON/XML, integrated panels, independent themes, narrow/wrapped lines, production URL gate and Workspace'
  );
  assert.deepEqual(report.errors, []);
  report.passed = true;
} finally {
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
console.log(
  JSON.stringify(
    {
      passed: report.passed,
      representations: report.matrix.length,
      accessibility: report.accessibility,
      checks: report.checks
    },
    null,
    2
  )
);
