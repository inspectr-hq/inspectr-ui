import { launchBrowser } from './browser.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const output = process.argv[2];
if (!output) throw new Error('Provide an output directory');
const baseUrl = process.env.STORYBOOK_URL || 'http://127.0.0.1:6106';
const viewports = process.env.VIEWPORTS
  ? JSON.parse(process.env.VIEWPORTS)
  : process.env.VIEWPORT_WIDTH || process.env.VIEWPORT_HEIGHT
    ? [
        {
          width: Number(process.env.VIEWPORT_WIDTH || 1440),
          height: Number(process.env.VIEWPORT_HEIGHT || 900)
        }
      ]
    : [
        { width: 1440, height: 900 },
        { width: 390, height: 844 }
      ];
for (const viewport of viewports) {
  if (
    !Number.isInteger(viewport.width) ||
    !Number.isInteger(viewport.height) ||
    viewport.width < 1 ||
    viewport.height < 1
  ) {
    throw new Error('Viewport dimensions must be positive integers');
  }
}
const index = JSON.parse(await readFile('storybook-static/index.json', 'utf8'));
const ids = Object.values(index.entries)
  .filter(
    (entry) =>
      entry.type === 'story' &&
      (!process.env.STORY_FILTER || new RegExp(process.env.STORY_FILTER).test(entry.id))
  )
  .map((entry) => entry.id);
const browser = await launchBrowser();
await mkdir(output, { recursive: true });
const errors = [];
for (const theme of process.env.THEME ? [process.env.THEME] : ['light', 'dark']) {
  for (const viewport of viewports) {
    const context = await browser.newContext({
      viewport,
      colorScheme: theme,
      reducedMotion: 'reduce',
      timezoneId: 'UTC'
    });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2026-01-15T12:00:00Z'));
    for (const id of ids) {
      await page
        .goto(`${baseUrl}/iframe.html?id=${id}&viewMode=story${process.env.DOCUMENTATION_THEME ? `&captureTheme=${theme}` : ''}`, {
          waitUntil: 'networkidle',
          timeout: 20000
        })
        .catch((error) => errors.push(`${id}: ${error.message}`));
      if (process.env.DOCUMENTATION_THEME) {
        await page.addStyleTag({
          content: 'html, body { margin: 0 !important; padding: 0 !important; } #storybook-root { padding: 0 !important; }'
        });
        if (id.startsWith('apps-framed-analytics--') || id === 'apps-framed--dashboard-editor') {
          await page.locator('[data-documentation-ready="true"]').waitFor({ timeout: 15000 });
        }
      }
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      if (process.env.DOCUMENTATION_THEME) {
        await page.evaluate(() => {
          const themeRoot = document.querySelector('.inspectr-theme');
          if (!themeRoot) throw new Error('Documentation theme wrapper was not rendered');
          const background = getComputedStyle(themeRoot).backgroundColor;
          document.documentElement.style.backgroundColor = background;
          document.body.style.backgroundColor = background;
        });
      }
      const bodyText = await page.locator('body').innerText();
      const error = bodyText.includes('The component failed to render properly')
        ? bodyText.slice(bodyText.indexOf('The component failed to render properly'))
        : (await page.locator('#storybook-error-message').allTextContents()).join('');
      if (error) errors.push(`${id}: ${error}`);
      const includeViewportLabel = process.env.VIEWPORT_LABELS === 'always' || viewports.length > 1;
      const viewportLabel = includeViewportLabel ? `-${viewport.width}x${viewport.height}` : '';
      await page.screenshot({
        path: path.join(output, `${id}${viewportLabel}-${theme}.png`),
        animations: 'disabled',
        fullPage: true
      });
      console.log(`${theme} ${viewport.width}x${viewport.height} ${id}`);
    }
    await context.close();
  }
}
await browser.close();
await writeFile(
  path.join(output, `errors-${process.env.THEME || 'all'}.json`),
  JSON.stringify(errors, null, 2)
);
console.log(`${ids.length} stories, ${errors.length} errors`);
if (errors.length) process.exitCode = 1;
