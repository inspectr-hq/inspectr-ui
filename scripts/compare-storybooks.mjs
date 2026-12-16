import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { compatibleStory, pairCatalog } from './storybook-comparison/model.mjs';

const root = process.cwd();
const args = process.argv.slice(2);
const value = (flag, fallback) => {
  const index = args.indexOf(flag);
  if (index < 0) return fallback;
  if (!args[index + 1] || args[index + 1].startsWith('--'))
    throw new Error(`Missing value for ${flag}`);
  return args[index + 1];
};
const ref = value('--ref', 'main');
const native = args.includes('--native');
const offline = args.includes('--offline');
const prepareOnly = args.includes('--prepare-only');
const oldPort = Number(value('--old-port', '6207'));
const newPort = Number(value('--new-port', '6206'));
const comparePort = Number(value('--port', '6208'));
for (const port of [oldPort, newPort, comparePort]) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port');
}
if (new Set([oldPort, newPort, comparePort]).size !== 3) throw new Error('Ports must differ');
const output = path.join(root, 'artifacts/storybook-comparison');
const children = new Set();
let stopping = false;
let temporaryArchive;
async function run(command, argv, cwd = root, capture = false) {
  const child = spawn(command, argv, {
    cwd,
    env: process.env,
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit'
  });
  children.add(child);
  let text = '';
  if (capture)
    child.stdout.on('data', (chunk) => {
      text += chunk;
    });
  const code = await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', resolve);
  });
  children.delete(child);
  if (stopping) throw new Error('Comparison stopped');
  if (code !== 0) throw new Error(`${command} ${argv.join(' ')} failed (${code})`);
  return text.trim();
}
const shutdown = () => {
  stopping = true;
  for (const child of children) child.kill('SIGTERM');
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
async function serve(directory, port) {
  const child = spawn(process.execPath, ['scripts/serve-storybook.mjs', directory, String(port)], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'inherit']
  });
  children.add(child);
  await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code) =>
      reject(new Error(`Could not serve port ${port} (${code}). Choose another port.`))
    );
    child.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('Storybook ready')) resolve();
    });
  });
  return child;
}

try {
  await mkdir(output, { recursive: true });
  const commit = await run('git', ['rev-parse', '--verify', `${ref}^{commit}`], root, true);
  const currentCommit = await run('git', ['rev-parse', 'HEAD'], root, true);
  const dirty = Boolean(await run('git', ['status', '--porcelain'], root, true));
  const archive = await mkdtemp(path.join(output, 'source-'));
  temporaryArchive = archive;
  const tar = path.join(archive, 'source.tar');
  // Extract committed old code without checking out or changing the active branch.
  await run('git', ['archive', '--format=tar', `--output=${tar}`, commit]);
  await run('tar', ['-xf', tar, '-C', archive]);
  await rm(tar);
  const oldPackage = JSON.parse(await readFile(path.join(archive, 'package.json'), 'utf8'));
  const packages = new Set(
    Object.keys({
      ...oldPackage.dependencies,
      ...oldPackage.devDependencies,
      ...oldPackage.peerDependencies
    })
  );
  const candidates = (await readdir(path.join(root, 'stories'))).filter((name) =>
    name.endsWith('.stories.jsx')
  );
  const compatible = [];
  const skipped = [];
  if (!native) {
    for (const name of candidates) {
      const result = await compatibleStory(root, archive, `stories/${name}`, packages);
      if (result.reason) skipped.push({ story: result.entry, reason: result.reason });
      else compatible.push(result);
    }
  }
  const files = [...new Set(compatible.flatMap((story) => story.files))].sort();
  const hash = createHash('sha256')
    .update(commit)
    .update(native ? 'native' : 'shared-v1');
  hash.update(await readFile(new URL('./storybook-comparison/model.mjs', import.meta.url)));
  for (const file of files) hash.update(file).update(await readFile(path.join(root, file)));
  const fingerprint = hash.digest('hex').slice(0, 16);
  const oldBuild = path.join(output, `old-${fingerprint}`);
  try {
    await readFile(path.join(oldBuild, '.comparison-complete'));
    await readFile(path.join(oldBuild, 'index.json'));
    console.log(
      `[compare] Reusing old Storybook ${commit.slice(0, 8)} (${native ? 'native stories' : 'compatible current fixtures'}).`
    );
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    for (const file of files) {
      const target = path.join(archive, file);
      await mkdir(path.dirname(target), { recursive: true });
      await copyFile(path.join(root, file), target);
    }
    // Keep old node_modules isolated from the current Recharts/Tailwind/shadcn versions.
    await run(
      'npm',
      ['ci', '--no-audit', '--no-fund', offline ? '--offline' : '--prefer-offline'],
      archive
    );
    await run('npm', ['run', 'build-storybook', '--', '--output-dir', oldBuild], archive);
    await writeFile(path.join(oldBuild, '.comparison-complete'), fingerprint);
  }
  const newBuild = path.join(output, 'new');
  await run('npm', ['run', 'build-storybook', '--', '--output-dir', newBuild]);
  const catalog = pairCatalog(
    JSON.parse(await readFile(path.join(oldBuild, 'index.json'), 'utf8')),
    JSON.parse(await readFile(path.join(newBuild, 'index.json'), 'utf8')),
    compatible.map((story) => story.entry)
  );
  const manifest = {
    generatedAt: new Date().toISOString(),
    old: { ref, commit, native, url: `http://127.0.0.1:${oldPort}` },
    current: { commit: currentCommit, dirty, url: `http://127.0.0.1:${newPort}` },
    ...catalog,
    skipped
  };
  const hub = path.join(output, 'compare');
  await mkdir(hub, { recursive: true });
  for (const file of ['index.html', 'app.js', 'style.css']) {
    await copyFile(path.join(root, 'scripts/storybook-comparison', file), path.join(hub, file));
  }
  await writeFile(path.join(hub, 'catalog.json'), JSON.stringify(manifest, null, 2));
  console.log(
    `\n[compare] ${catalog.counts.matched}/${catalog.counts.current} current stories matched, ${catalog.counts.shared} with shared story fixtures; ${catalog.counts.newOnly} new-only.`
  );
  console.log(`[compare] Catalog: ${path.relative(root, hub)}/catalog.json`);
  await rm(temporaryArchive, { recursive: true, force: true });
  temporaryArchive = null;
  if (!prepareOnly) {
    const servers = [];
    for (const [directory, port] of [
      [oldBuild, oldPort],
      [newBuild, newPort],
      [hub, comparePort]
    ]) {
      servers.push(await serve(directory, port));
    }
    console.log(
      `\nCompare: http://127.0.0.1:${comparePort}\nOld: ${manifest.old.url}\nNew: ${manifest.current.url}\nCtrl+C stops all three comparison servers. Port 6106 is unchanged.`
    );
    await Promise.race(
      servers.map(
        (server) =>
          new Promise((resolve, reject) => {
            server.once('exit', (code) =>
              stopping ? resolve() : reject(new Error(`Comparison server stopped (${code})`))
            );
          })
      )
    );
  }
} catch (error) {
  if (!stopping) {
    console.error(`[compare] ${error.message}`);
    process.exitCode = 1;
  }
} finally {
  shutdown();
  if (temporaryArchive) await rm(temporaryArchive, { recursive: true, force: true });
}
