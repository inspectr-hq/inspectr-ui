import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { expect } from '@playwright/test';
import { launchBrowser } from './browser.mjs';
import { useOfflineAssets } from './offline.mjs';

const output = process.argv[2];
if (!output) throw new Error('Provide a capture output directory');
const manifestPath = process.env.VISUAL_BASELINE_MANIFEST
  ? path.resolve(process.env.VISUAL_BASELINE_MANIFEST)
  : fileURLToPath(new URL('./baseline.json', import.meta.url));
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const base = new URL(process.env.STORYBOOK_URL || 'http://127.0.0.1:6106');
const index = await fetch(new URL('/index.json', base)).then((response) => {
  if (!response.ok) throw new Error('Storybook index is unavailable');
  return response.json();
});
const cases = [
  ...manifest.stories.flatMap((story) =>
    manifest.viewports.map((viewport) => ({ story, ...viewport }))
  ),
  ...manifest.additionalCases
];
for (const { story } of cases) {
  if (index.entries?.[story]?.type !== 'story') throw new Error('Missing baseline story: ' + story);
}
await mkdir(output, { recursive: true });
const browser = await launchBrowser();
const errors = [];
const captures = [];
try {
  for (const theme of manifest.themes) {
    for (const { story, width, height, scrollY = 0 } of cases) {
      // A fresh context prevents IndexedDB, persisted filters and routing leaking between stories.
      const context = await browser.newContext({
        viewport: { width, height },
        colorScheme: theme,
        reducedMotion: 'reduce',
        timezoneId: 'UTC',
        locale: 'en-US',
        serviceWorkers: 'block'
      });
      await useOfflineAssets(context, base, errors);
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(`${story}: ${error.message}`));
      await page.clock.setFixedTime(new Date(manifest.clock));
      try {
        await page.goto(new URL(`/iframe.html?id=${story}&viewMode=story`, base).href, {
          waitUntil: 'networkidle'
        });
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator('#storybook-root')).not.toBeEmpty();
        await expect(page.locator('#storybook-error-message')).toHaveCount(0);
        // Allow fixture-backed IndexedDB/effects to settle; the clock itself stays fixed.
        await page.waitForTimeout(500);
        // Inactive panels intentionally retain mounted editors and their state.
        const editors = page.locator('.monaco-editor:visible');
        const expectsJson = manifest.jsonEditorStories.includes(story);
        if (expectsJson && width >= 901) await expect(editors.first()).toBeVisible();
        if (expectsJson && (await editors.count())) {
          // Wait for highlighted JSON in the visible pane, not hidden sibling tabs.
          await expect
            .poll(() =>
              editors.evaluateAll((nodes) =>
                nodes.every((node) => node.querySelector('.view-line [class*="mtk"]:not(.mtk1)'))
              )
            )
            .toBe(true);
        }
        if (scrollY) {
          await page.mouse.wheel(0, scrollY);
          await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
        }
        const name = `${story}-${width}x${height}-${theme}${scrollY ? '-scroll-' + scrollY : ''}.png`;
        await page.screenshot({
          path: path.join(output, name),
          animations: 'disabled',
          // Full-page capture temporarily resizes Chromium and can race chart
          // legend measurement. Explicit scroll cases cover content below the fold.
          fullPage: false
        });
        captures.push(name);
        console.log('CAPTURE', name);
      } catch (error) {
        const message = `${story} ${width} ${theme}: ${error.message}`;
        errors.push(message);
        console.error('CAPTURE FAILED', message);
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  await writeFile(
    path.join(output, 'manifest.json'),
    JSON.stringify(
      {
        sourceCommit: manifest.sourceCommit,
        browser: browser.version(),
        platform: os.platform(),
        arch: os.arch(),
        node: process.version,
        clock: manifest.clock,
        config: manifestPath,
        captures,
        errors
      },
      null,
      2
    )
  );
}
if (errors.length) throw new Error(errors.join('\n'));
console.log(`Captured ${captures.length} deterministic production states`);
