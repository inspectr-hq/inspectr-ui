import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PNG } from 'pngjs';

const exec = promisify(execFile);
const manifest = JSON.parse(
  await readFile(new URL('../visual/baseline.json', import.meta.url), 'utf8')
);

test('redesign baseline preserves a separate historical reference and explicit dark workflows', async () => {
  const historical = JSON.parse(
    await readFile(new URL('../visual/historical-baseline.json', import.meta.url), 'utf8')
  );
  assert.equal(historical.sourceCommit, '98e1a420f7f189008b7fa898ada0f406bf810e8f');
  assert.notEqual(manifest.sourceCommit, historical.sourceCommit);
  for (const story of ['dark-history', 'dark-trace', 'dark-stream']) {
    assert.ok(manifest.stories.includes(`apps-workspace-workspace--${story}`));
  }
});

test('visual baseline identifies an explicit source revision and nonduplicate scenario matrix', () => {
  assert.match(manifest.sourceCommit, /^[a-f0-9]{40}$/);
  assert.equal(new Set(manifest.stories).size, manifest.stories.length);
  assert.ok(manifest.stories.length > 0);
  for (const story of manifest.jsonEditorStories) assert.ok(manifest.stories.includes(story));
  assert.deepEqual(manifest.themes, ['light', 'dark']);
  assert.ok(Number.isFinite(Date.parse(manifest.clock)));
  for (const viewport of manifest.viewports) {
    assert.ok(Number.isInteger(viewport.width) && viewport.width > 0);
    assert.ok(Number.isInteger(viewport.height) && viewport.height > 0);
  }
});

test('visual comparator rejects a changed screenshot and a missing candidate', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'inspectr-visual-test-'));
  try {
    for (const name of ['baseline', 'candidate']) await mkdir(path.join(folder, name));
    const image = new PNG({ width: 10, height: 10 });
    image.data.fill(255);
    await writeFile(path.join(folder, 'baseline/state.png'), PNG.sync.write(image));
    await writeFile(path.join(folder, 'candidate/state.png'), PNG.sync.write(image));
    const args = [
      'tests/visual/compare.mjs',
      path.join(folder, 'baseline'),
      path.join(folder, 'candidate'),
      path.join(folder, 'diffs')
    ];
    await exec(process.execPath, args);
    image.data.fill(0);
    for (let index = 3; index < image.data.length; index += 4) image.data[index] = 255;
    await writeFile(path.join(folder, 'candidate/state.png'), PNG.sync.write(image));
    await assert.rejects(
      exec(process.execPath, args),
      (error) => error.code === 1 && error.stderr.includes('pixels differ')
    );
    await rm(path.join(folder, 'candidate/state.png'));
    await assert.rejects(
      exec(process.execPath, args),
      (error) => error.code === 1 && error.stderr.includes('missing candidate')
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
