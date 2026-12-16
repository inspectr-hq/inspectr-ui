import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderThemePalettes } from '../../scripts/generate-theme-palettes.mjs';

test('checked-in palette CSS matches its single authored light/dark source', async () => {
  const palettes = JSON.parse(
    await readFile(new URL('../../src/styles/theme-palettes.json', import.meta.url), 'utf8')
  );
  const css = await readFile(
    new URL('../../src/styles/theme-palettes.css', import.meta.url),
    'utf8'
  );
  assert.equal(css, renderThemePalettes(palettes));
  assert.match(css, /prefers-color-scheme: dark/);
  assert.match(css, /data-theme='light'/);
  assert.match(css, /data-theme='dark'/);
  assert.match(css, /data-theme='system'/);
});

test('palette generation rejects dark-only roles and malformed declarations', () => {
  assert.throws(
    () => renderThemePalettes({ light: {}, dark: { '--ui-unknown': '#fff' } }),
    /light default/
  );
  assert.throws(
    () => renderThemePalettes({ light: { '--ui-background': '#fff; }' }, dark: {} }),
    /Invalid theme role/
  );
});
