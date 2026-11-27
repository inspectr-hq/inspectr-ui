import { expect } from '@playwright/test';
import { launchBrowser } from './browser.mjs';
import { useOfflineAssets } from './offline.mjs';

const base = new URL(process.env.STORYBOOK_URL || 'http://127.0.0.1:6106');
const browser = await launchBrowser();
const errors = [];
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce'
});
await useOfflineAssets(context, base, errors);
const page = await context.newPage();
page.on('pageerror', (error) => errors.push(error.message));
try {
  await page.goto(
    new URL('/iframe.html?id=foundation-owned-ui--controls&viewMode=story', base).href
  );
  const request = page.getByRole('tab', { name: 'Request', exact: true });
  await expect(request).toBeVisible();
  await page.getByRole('textbox', { name: 'Request note' }).fill('Keep this state');
  await request.focus();
  await request.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Response', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await expect(page.getByRole('textbox', { name: 'Request note' })).toBeHidden();
  await page.getByRole('tab', { name: 'Response', exact: true }).press('ArrowLeft');
  await expect(page.getByRole('textbox', { name: 'Request note' })).toHaveValue('Keep this state');
  const interval = page.getByRole('combobox', { name: 'Statistics interval' });
  await interval.click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.getByRole('option', { name: 'Weekly' }).click();
  await expect(interval).toContainText('Weekly');
  await expect(interval).toBeFocused();
  await expect(page.getByLabel('Selected interval')).toHaveText('week');
  await interval.press('Enter');
  await page.getByRole('option', { name: 'Weekly' }).press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(interval).toBeFocused();
  console.log('PASS owned controls: keyboard, controlled state, retained panel state, menu focus');

  await page.goto(new URL('/iframe.html?id=foundation-owned-ui--charts&viewMode=story', base).href);
  const chart = page.locator('[data-slot="chart"]').first();
  const selection = page.getByRole('status', { name: 'Chart selection' });
  const firstBar = chart.locator('.recharts-bar-rectangle').first();
  await expect(firstBar).toBeVisible();
  await firstBar.hover();
  await expect(chart.locator('.recharts-tooltip-wrapper')).toContainText('20 requests');
  await firstBar.click();
  await expect(selection).toContainText('"eventType":"bar"');
  await expect(selection).toContainText('"categoryClicked":"2xx"');
  await expect(selection).toContainText('"startMs":1768176000000');
  await chart.getByRole('button', { name: '4xx', exact: true }).click();
  await expect(selection).toHaveText('{"eventType":"category","categoryClicked":"4xx"}');
  await chart.getByRole('button', { name: '4xx', exact: true }).click();
  await expect(selection).toHaveText('null');
  console.log('PASS owned charts: formatter, bar range callback, legend selection and reset');

  await page.goto(
    new URL('/iframe.html?id=foundation-owned-ui--empty-charts&viewMode=story', base).href
  );
  await expect(page.getByText('No data', { exact: true })).toHaveCount(2);
  await page.goto(
    new URL('/iframe.html?id=foundation-owned-ui--surfaces-and-tones&viewMode=story', base).href
  );
  await expect(page.getByRole('progressbar', { name: 'Quota used' })).toHaveAttribute(
    'aria-valuenow',
    '35'
  );
  await expect(page.getByRole('button', { name: 'Unavailable' })).toBeDisabled();
  console.log('PASS owned display states: empty charts, progress semantics and disabled action');
  if (errors.length) throw new Error(errors.join('\n'));
} finally {
  await context.close();
  await browser.close();
}
