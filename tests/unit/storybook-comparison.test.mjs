import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { compatibleStory, pairCatalog } from '../../scripts/storybook-comparison/model.mjs';

const story = (id, importPath = './stories/Example.stories.jsx') => ({
  id,
  importPath,
  title: 'Components/Example',
  name: id,
  type: 'story'
});

test('comparison pairs exact IDs and distinguishes shared, native and new-only fixtures', () => {
  const old = {
    entries: {
      a: story('a'),
      b: story('b', './stories/Native.stories.jsx'),
      legacy: story('legacy')
    }
  };
  const current = {
    entries: { a: story('a'), b: story('b'), c: story('c'), docs: { type: 'docs' } }
  };
  const catalog = pairCatalog(old, current, ['stories/Example.stories.jsx']);
  assert.deepEqual(catalog.counts, { old: 3, current: 3, matched: 2, shared: 1, newOnly: 1 });
  assert.deepEqual(
    catalog.entries.map(({ id, oldId, fixture }) => ({ id, oldId, fixture })),
    [
      { id: 'a', oldId: 'a', fixture: 'shared' },
      { id: 'b', oldId: 'b', fixture: 'native' },
      { id: 'c', oldId: null, fixture: 'new-only' }
    ]
  );
  assert.ok(catalog.oldStories.some(({ id }) => id === 'legacy'));
});

async function fixture(run) {
  const directory = await mkdtemp(path.join(tmpdir(), 'inspectr-story-compatibility-'));
  const root = path.join(directory, 'current');
  const old = path.join(directory, 'old');
  const put = async (base, file, text = '') => {
    await mkdir(path.dirname(path.join(base, file)), { recursive: true });
    await writeFile(path.join(base, file), text);
  };
  try {
    await run({ root, old, put });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test('sharing copies the story/data closure but never production code', async () => {
  await fixture(async ({ root, old, put }) => {
    await put(old, 'src/Example.jsx', 'export default function Example() {}');
    await put(
      root,
      'stories/Example.stories.jsx',
      "import Example from '../src/Example'; import { value } from './fixtures/data.js'; export const A = () => <Example value={value}/>;"
    );
    await put(root, 'stories/fixtures/data.js', "export { value } from './nested.js';");
    await put(root, 'stories/fixtures/nested.js', 'export const value = 42;');
    const result = await compatibleStory(root, old, 'stories/Example.stories.jsx', new Set());
    assert.equal(result.reason, null);
    assert.deepEqual(result.files, [
      'stories/Example.stories.jsx',
      'stories/fixtures/data.js',
      'stories/fixtures/nested.js'
    ]);
  });
});

test('a new production module makes the current story ineligible', async () => {
  await fixture(async ({ root, old, put }) => {
    await put(
      root,
      'stories/New.stories.jsx',
      "import Viewer from '../src/payload/Viewer'; export const A = () => <Viewer/>;"
    );
    const result = await compatibleStory(root, old, 'stories/New.stories.jsx', new Set());
    assert.match(result.reason, /Old component\/module absent/);
    assert.deepEqual(result.files, []);
  });
});

test('sharing rejects styles or dependencies outside the allowed harness paths', async () => {
  await fixture(async ({ root, old, put }) => {
    await put(
      root,
      'stories/New.stories.jsx',
      "import '../other/style.css'; export const A = () => null;"
    );
    await put(root, 'other/style.css');
    const result = await compatibleStory(root, old, 'stories/New.stories.jsx', new Set());
    assert.match(result.reason, /Not a story\/data dependency/);
    assert.deepEqual(result.files, []);
  });
});
