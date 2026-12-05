import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';

const extensions = ['', '.js', '.jsx', '.mjs', '.ts', '.tsx', '/index.js', '/index.jsx'];
async function resolveFile(base) {
  for (const suffix of extensions) {
    const file = base + suffix;
    try {
      await access(file);
      if (path.extname(file)) return file;
    } catch (error) {
      if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
    }
  }
  return null;
}

export const isHarnessPath = (file) =>
  file.startsWith('stories/') ||
  (file.startsWith('docs/design/2026-11-20-inspectr/prototype/src/') && file.endsWith('.js'));

// Analyze only current story/data code. Production imports resolve against the old archive.
// A newer production dependency is grounds to retain the native old story, never to copy src.
export async function compatibleStory(root, archive, entry, packages) {
  const files = new Set();
  async function visit(file) {
    const relative = path.relative(root, file).split(path.sep).join('/');
    if (!isHarnessPath(relative)) throw new Error(`Not a story/data dependency: ${relative}`);
    if (files.has(relative)) return;
    files.add(relative);
    const result = await build({
      stdin: { contents: await readFile(file, 'utf8'), loader: 'jsx', sourcefile: file },
      bundle: true,
      write: false,
      metafile: true,
      logLevel: 'silent',
      plugins: [
        {
          name: 'imports-only',
          setup(builder) {
            builder.onResolve({ filter: /.*/ }, ({ path: specifier }) => ({
              path: specifier,
              external: true
            }));
          }
        }
      ]
    });
    for (const input of Object.values(result.metafile.inputs)) {
      for (const dependency of input.imports) {
        if (!dependency.path.startsWith('.')) {
          const name = dependency.path.startsWith('@')
            ? dependency.path.split('/').slice(0, 2).join('/')
            : dependency.path.split('/')[0];
          if (!packages.has(name)) throw new Error(`Dependency absent from old package: ${name}`);
          continue;
        }
        const target = path.resolve(path.dirname(file), dependency.path);
        const targetRelative = path.relative(root, target).split(path.sep).join('/');
        if (targetRelative.startsWith('src/')) {
          if (!(await resolveFile(path.join(archive, targetRelative)))) {
            throw new Error(`Old component/module absent: ${targetRelative}`);
          }
        } else {
          const resolved = await resolveFile(target);
          if (!resolved) throw new Error(`Story dependency absent: ${targetRelative}`);
          await visit(resolved);
        }
      }
    }
  }
  try {
    await visit(path.join(root, entry));
    return { entry, files: [...files].sort(), reason: null };
  } catch (error) {
    return { entry, files: [], reason: error.message };
  }
}

export function pairCatalog(oldIndex, newIndex, sharedFiles = []) {
  const shared = new Set(sharedFiles.map((file) => `./${file}`));
  const stories = (index) => Object.values(index.entries).filter((entry) => entry.type === 'story');
  const oldStories = stories(oldIndex);
  const oldById = new Map(oldStories.map((entry) => [entry.id, entry]));
  const newStories = stories(newIndex);
  const entries = newStories
    .map(({ id, title, name }) => ({
      id,
      title,
      name,
      oldId: oldById.has(id) ? id : null,
      fixture: oldById.has(id)
        ? shared.has(oldById.get(id).importPath)
          ? 'shared'
          : 'native'
        : 'new-only'
    }))
    .sort((a, b) => `${a.title}/${a.name}`.localeCompare(`${b.title}/${b.name}`));
  return {
    entries,
    oldStories: oldStories.map(({ id, title, name }) => ({ id, title, name })),
    counts: {
      old: oldStories.length,
      current: entries.length,
      matched: entries.filter((entry) => entry.oldId).length,
      shared: entries.filter((entry) => entry.fixture === 'shared').length,
      newOnly: entries.filter((entry) => !entry.oldId).length
    }
  };
}
