import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { launchBrowser } from './browser.mjs';
import { useOfflineAssets } from './offline.mjs';

const base = process.env.STORYBOOK_URL || 'http://127.0.0.1:6106';
const output = process.env.REGRESSION_OUTPUT || 'artifacts/radix-migration/overlays';
await mkdir(output, { recursive: true });
const browser = await launchBrowser();
const report = { passed: false, checks: [], accessibility: {}, errors: [] };
const story = (id) => `${base}/iframe.html?id=${id}&viewMode=story`;
try {
  for (const [name, id, viewport] of [
    ['transformed', 'foundation-overlays--transformed-host', { width: 1440, height: 900 }],
    ['custom-theme', 'foundation-overlays--custom-theme', { width: 1440, height: 900 }],
    ['mobile', 'foundation-overlays--default', { width: 390, height: 844 }]
  ]) {
    const context = await browser.newContext({
      viewport,
      reducedMotion: 'reduce',
      colorScheme: 'dark'
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => report.errors.push(error.message));
    await page.goto(story(id), { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Open dialog', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Configuration', exact: true });
    assert.equal(
      await page
        .getByLabel('Replay target', { exact: true })
        .evaluate((element) => !!element.closest('[aria-hidden="true"]')),
      true,
      `${name}: modal hides the host from assistive technology`
    );
    const bounds = await dialog.boundingBox();
    assert.ok(
      Math.abs(bounds.x + bounds.width / 2 - viewport.width / 2) < 1,
      `${name}: modal centers in the viewport`
    );
    assert.ok(
      Math.abs(bounds.y + bounds.height / 2 - viewport.height / 2) < 1,
      `${name}: modal is not clipped by the host`
    );
    const close = await dialog.getByRole('button', { name: 'Close', exact: true }).boundingBox();
    assert.ok(
      close.x >= bounds.x && close.x + close.width <= bounds.x + bounds.width,
      `${name}: close control stays inside the panel`
    );
    await dialog.getByRole('button', { name: 'Choose value', exact: true }).click();
    const input = page.getByRole('textbox', { name: 'Search values', exact: true });
    await expect(input).toBeFocused();
    assert.equal(
      await input.evaluate((element) => !!element.closest('[aria-hidden="true"]')),
      false
    );
    if (name === 'custom-theme') {
      assert.equal(
        await input.evaluate((element) =>
          getComputedStyle(element).getPropertyValue('--inspectr-accent-primary').trim()
        ),
        '#cc88ff'
      );
    }
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    report.accessibility[name] = axe.violations.map(({ id, impact, nodes }) => ({
      id,
      impact,
      targets: nodes.map((node) => node.target)
    }));
    assert.deepEqual(report.accessibility[name], [], `${name}: nested modal accessibility`);
    await page.screenshot({ path: `${output}/${name}-nested-popover.png` });
    await input.press('Escape');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Choose value', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Open dialog', exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Open sheet', exact: true }).click();
    const sheet = page.getByRole('dialog', { name: 'Filters', exact: true });
    const sheetBounds = await sheet.boundingBox();
    assert.equal(sheetBounds.x, 0, `${name}: sheet starts at the viewport edge`);
    assert.equal(sheetBounds.y, 0, `${name}: sheet fills the viewport height`);
    assert.equal(sheetBounds.height, viewport.height);
    assert.ok(sheetBounds.width <= viewport.width);
    await sheet.getByRole('button', { name: 'Close', exact: true }).press('Escape');
    await expect(page.getByRole('button', { name: 'Open sheet', exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Replay targets', exact: true }).press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Replay to host', exact: true })).toBeFocused();
    await expect(
      page.getByRole('menuitem', { name: 'Unavailable target', exact: true })
    ).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('End');
    await expect(
      page.getByRole('menuitem', { name: 'Replay via proxy', exact: true })
    ).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('Replay target', { exact: true })).toHaveText('proxy');
    await expect(page.getByRole('button', { name: 'Replay targets', exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Open dialog', exact: true }).click();
    await page.locator('[data-slot="dialog-overlay"]').click({ position: { x: 2, y: 2 } });
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Open dialog', exact: true })).toBeFocused();
    report.checks.push(
      `${name}: viewport layout, themed nested focus, Escape, disabled menu targets, outside click and accessibility`
    );
    console.log('PASS', name);
    await context.close();
  }
  {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce'
    });
    await useOfflineAssets(context, base, report.errors);
    const page = await context.newPage();
    page.on('pageerror', (error) => report.errors.push(error.message));
    await page.goto(story('apps-workspace-workspace--reference-request-history'), {
      waitUntil: 'networkidle'
    });
    await page.getByRole('button', { name: 'Filters', exact: true }).click();
    const sheet = page.getByRole('dialog', { name: 'Filter & Sort', exact: true });
    const scrollY = await page.evaluate(() => window.scrollY);
    const trigger = page.getByRole('combobox', { name: 'Add HTTP status', exact: true });
    await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
    await trigger.click();
    const search = page.getByRole('combobox', { name: 'HTTP status search', exact: true });
    await expect(search).toBeFocused();
    assert.equal(
      await page.evaluate(() => window.scrollY),
      scrollY,
      'filter focus does not scroll the host document'
    );
    const picker = page.getByRole('dialog', { name: 'HTTP status picker', exact: true });
    const bounds = await picker.boundingBox();
    assert.equal(bounds.height, 236, 'the nested portal adds no empty flex gap to the picker');
    await search.press('ArrowDown');
    await search.press('Enter');
    await expect(
      sheet.getByRole('button', { name: 'Remove HTTP status 201', exact: true })
    ).toBeVisible();
    await search.press('Escape');
    await expect(picker).toHaveCount(0);
    await expect(sheet).toBeVisible();
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Filters\b/ })).toBeFocused();
    report.checks.push(
      'Production filter: keyboard selection, stable document scroll, unchanged picker dimensions and layered Escape'
    );
    await context.close();
  }
  if (process.env.REFERENCE_STORYBOOK_URL) {
    // Compare the actual production overlays with this task's untouched build.
    // Keep this optional: the reviewed release baseline is managed separately.
    for (const [label, url] of [
      ['before', process.env.REFERENCE_STORYBOOK_URL],
      ['after', base]
    ]) {
      await mkdir(`${output}/${label}`, { recursive: true });
      for (const theme of ['light', 'dark']) {
        for (const [name, id, action] of [
          [
            'rule-dialog',
            'apps-rules-rulesapp--populated-workspace',
            async (page, capture) => {
              await page.getByRole('button', { name: 'Add rule', exact: true }).click();
              await capture('rule-dialog');
            }
          ],
          [
            'filters',
            'apps-workspace-workspace--reference-request-history',
            async (page, capture) => {
              await page.getByRole('button', { name: 'Filters', exact: true }).click();
              await capture('filter-sheet');
              await page.getByRole('combobox', { name: 'Add HTTP status', exact: true }).click();
              await capture('filter-picker');
            }
          ],
          [
            'operation',
            'components-operations-requestdetailspanel--default-panel',
            async (page, capture) => {
              const size = page.getByRole('button', {
                name: 'Show request and response size breakdown',
                exact: true
              });
              await size.click();
              await page.getByText('Captured size', { exact: true }).click();
              await capture('size-breakdown');
              await page.keyboard.press('Escape');
              await page.getByRole('button', { name: 'Select replay target', exact: true }).click();
              await capture('replay-menu');
            }
          ],
          [
            'version',
            'components-dialogs-dialogversionupdate--update-available',
            async (page, capture) => {
              await page.getByRole('button', { name: 'Update available', exact: true }).click();
              await capture('version-dialog');
            }
          ]
        ]) {
          const context = await browser.newContext({
            viewport: { width: 1440, height: 900 },
            colorScheme: theme,
            reducedMotion: 'reduce',
            timezoneId: 'UTC'
          });
          await useOfflineAssets(context, url, report.errors);
          const page = await context.newPage();
          page.on('pageerror', (error) => report.errors.push(error.message));
          await page.clock.setFixedTime(new Date('2026-01-15T12:00:00Z'));
          await page.goto(`${url}/iframe.html?id=${id}&viewMode=story`, {
            waitUntil: 'networkidle'
          });
          await page.evaluate(() => document.fonts.ready);
          await action(page, async (state) => {
            await page.mouse.move(1400, 880);
            await page.waitForTimeout(500);
            report.geometry ||= {};
            report.geometry[`${label}/${state}/${theme}`] = await page.evaluate(() => ({
              scrollY: window.scrollY,
              panels: [
                ...document.querySelectorAll(
                  '.operation-filter-sheet,.filter-values-popover,[data-slot="dropdown-menu-content"],[data-slot="popover-content"]'
                )
              ].map((element) => {
                const css = getComputedStyle(element);
                const rect = element.getBoundingClientRect();
                return {
                  className: element.className,
                  x: rect.x,
                  y: rect.y,
                  width: rect.width,
                  height: rect.height,
                  fontSize: css.fontSize,
                  lineHeight: css.lineHeight,
                  boxShadow: css.boxShadow
                };
              })
            }));
            // Headless focus can scroll the outer story document. Keep both
            // screenshots at the same viewport; the new behavior is asserted above.
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.evaluate(
              () =>
                new Promise((resolve) =>
                  requestAnimationFrame(() => requestAnimationFrame(resolve))
                )
            );
            await page.screenshot({
              path: `${output}/${label}/${state}-${theme}.png`,
              animations: 'disabled'
            });
          });
          await context.close();
          console.log('CAPTURE', label, theme, name);
        }
      }
    }
  }
  assert.deepEqual(report.errors, []);
  report.passed = true;
} finally {
  await browser.close();
  await writeFile(`${output}/radix-overlays.json`, JSON.stringify(report, null, 2));
}
