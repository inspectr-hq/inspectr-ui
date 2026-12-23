import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(
  new URL('../../src/components/dashboards/builder/dashboard-builder.css', import.meta.url),
  'utf8'
);

test('dashboard styles resolve theme roles at the component scope', () => {
  // Tailwind color aliases can resolve at the document root before an embedded
  // theme overrides the underlying UI tokens.
  assert.doesNotMatch(css, /var\(--color-(?:foreground|background|muted|border|primary|ring)/);
  assert.match(css, /\.dashboard-renderer,[\s\S]*?color: var\(--ui-foreground/);
  for (const selector of ['dashboard-filter-bar', 'dashboard-canvas-section']) {
    const rules = [...css.matchAll(new RegExp(`\\.${selector} \\{([^}]+)\\}`, 'g'))];
    assert.ok(
      rules.some(([, rule]) => rule.includes('background: var(--ui-muted')),
      `Missing scoped background for ${selector}`
    );
  }
});
