import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
try {
  for (const [theme, width] of [
    ['light', 1486],
    ['dark', 1487],
    ['light', 430]
  ]) {
    const context = await browser.newContext({
      viewport: { width, height: width < 600 ? 932 : 1058 }
    });
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/?theme=' + theme);
    await page.getByRole('button', { name: 'Inspect POST /mcp/tools/call' }).waitFor();
    if (width < 600)
      await page.getByRole('button', { name: 'Inspect POST /mcp/tools/call' }).click();
    await page.getByRole('button', { name: 'Query parameters (0)', exact: true }).click();
    await page.getByRole('button', { name: 'Headers (2)', exact: true }).click();
    if (theme === 'light' && width === 1486) {
      await page.screenshot({ animations: 'disabled', path: 'qa/independent-sections-light.png' });
    }
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    results.push({
      theme,
      width,
      state: 'Query, Headers and Body expanded',
      violations: result.violations
    });
    console.log(
      theme,
      width,
      JSON.stringify(
        result.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map((n) => n.target)
        }))
      )
    );
    await context.close();
  }
  mkdirSync('qa', { recursive: true });
  writeFileSync('qa/accessibility-results.json', JSON.stringify(results, null, 2));
  expect(results.flatMap((r) => r.violations)).toEqual([]);
} finally {
  await browser.close();
}
