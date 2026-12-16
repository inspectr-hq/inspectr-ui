import { spawn } from 'node:child_process';
import { copyFile, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = process.cwd();
const output = path.resolve(process.env.REGRESSION_OUTPUT || 'artifacts/regression');
const baselinePath = path.resolve(
  process.env.VISUAL_BASELINE_MANIFEST || 'tests/visual/baseline.json'
);
const baseline = JSON.parse(await readFile(baselinePath, 'utf8'));
const temporary = await mkdtemp(path.join(tmpdir(), 'inspectr-regression-'));
const servers = [];
const results = [];
let completed = false;
const externalReference = process.argv.indexOf('--reference-dir');
const referenceBuild =
  externalReference < 0
    ? path.join(temporary, 'reference/storybook-static')
    : path.resolve(process.argv[externalReference + 1]);

async function run(label, command, args, options = {}) {
  console.log(`\n[regression] ${label}`);
  const started = Date.now();
  const code = await new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env: process.env,
      stdio: 'inherit',
      ...options
    });
    child.once('error', reject);
    child.once('exit', resolve);
  });
  results.push({ label, passed: code === 0, elapsedMs: Date.now() - started });
  if (code !== 0) throw new Error(`${label} failed (${code})`);
}

async function serve(directory) {
  const child = spawn(process.execPath, ['scripts/serve-storybook.mjs', directory, '0'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'inherit']
  });
  servers.push(child);
  return new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code) => reject(new Error(`Static server exited (${code})`)));
    child.stdout.on('data', (chunk) => {
      const match = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/);
      if (match) resolve(match[0]);
    });
  });
}

await mkdir(output, { recursive: true });
try {
  await run('Node and production component contracts', 'npm', ['run', 'test:all']);
  await run('Packaged library', 'npm', ['run', 'build']);
  await run(
    'Packed ESM, UMD and CSS consumers',
    process.execPath,
    ['tests/packaged-consumer.mjs'],
    {
      env: { ...process.env, REGRESSION_OUTPUT: output }
    }
  );
  await run('Candidate Storybook', 'npm', ['run', 'build-storybook']);
  if (externalReference < 0) {
    const archive = path.join(temporary, 'reference.tar');
    const checkout = path.join(temporary, 'reference');
    await mkdir(checkout);
    await run('Extract frozen reference', 'git', [
      'archive',
      '--format=tar',
      `--output=${archive}`,
      baseline.sourceCommit
    ]);
    await run('Unpack frozen reference', 'tar', ['-xf', archive, '-C', checkout]);
    // Corrected fixture response envelopes must be identical on both sides.
    // Only the explicitly reviewed story adapters are shared, never production UI.
    for (const fixture of baseline.fixtureOverrides || []) {
      if (!fixture.startsWith('stories/') || fixture.includes('..'))
        throw new Error('Invalid fixture override');
      await copyFile(path.join(root, fixture), path.join(checkout, fixture));
    }
    await run('Install frozen dependencies', 'npm', ['ci', '--no-audit', '--no-fund'], {
      cwd: checkout
    });
    await run('Frozen Storybook', 'npm', ['run', 'build-storybook'], { cwd: checkout });
  }
  const referenceUrl = await serve(referenceBuild);
  const candidateUrl = await serve(path.join(root, 'storybook-static'));
  await run(
    'Pinned visual reference',
    process.execPath,
    ['tests/visual/capture-baseline.mjs', path.join(output, 'baseline')],
    { env: { ...process.env, STORYBOOK_URL: referenceUrl } }
  );
  await run(
    'Candidate production visuals',
    process.execPath,
    ['tests/visual/capture-baseline.mjs', path.join(output, 'candidate')],
    { env: { ...process.env, STORYBOOK_URL: candidateUrl } }
  );
  await run('Reviewed visual comparison', process.execPath, [
    'tests/visual/compare.mjs',
    path.join(output, 'baseline'),
    path.join(output, 'candidate'),
    path.join(output, 'diffs')
  ]);
  const env = { ...process.env, STORYBOOK_URL: candidateUrl, REGRESSION_OUTPUT: output };
  await run('Existing production workflows', process.execPath, ['tests/visual/interactions.mjs'], {
    env
  });
  await run(
    'Migration interaction contracts',
    process.execPath,
    ['tests/visual/migration-interactions.mjs'],
    { env }
  );
  await run(
    'Owned UI keyboard and chart workflows',
    process.execPath,
    ['tests/visual/owned-ui-interactions.mjs'],
    { env }
  );
  await run(
    'Radix overlay interaction contracts',
    process.execPath,
    ['tests/visual/radix-overlays.mjs'],
    {
      env
    }
  );
  completed = true;
} finally {
  for (const server of servers) server.kill('SIGTERM');
  await writeFile(
    path.join(output, 'results.json'),
    JSON.stringify(
      {
        sourceCommit: baseline.sourceCommit,
        baselineManifest: baselinePath,
        externalReference: externalReference >= 0 ? referenceBuild : null,
        checks: results,
        passed: completed && results.every((result) => result.passed)
      },
      null,
      2
    )
  );
  await rm(temporary, { recursive: true, force: true });
}
