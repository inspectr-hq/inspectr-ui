import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { build } from 'esbuild';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './visual/browser.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const packageMetadata = JSON.parse(await readFile(path.join(repoRoot, 'package.json'), 'utf8'));
const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'inspectr-packaged-consumer-'));
const packageDir = path.join(tempRoot, 'package');
const packedDir = path.join(tempRoot, 'packed');
const outputDirectory = process.env.REGRESSION_OUTPUT
  ? path.resolve(process.env.REGRESSION_OUTPUT)
  : path.join(repoRoot, 'artifacts/regression');
const outputPath = path.join(outputDirectory, 'packaged-consumer.json');
const report = {
  package: packageMetadata.name,
  version: packageMetadata.version,
  passed: false,
  modes: {},
  assertions: []
};
let browser;
let server;
const esmEntryUrl = `/package/${packageMetadata.exports['.'].import.replace('./dist/', 'dist/')}`;
const umdEntryUrl = `/package/${packageMetadata.exports['.'].require.replace('./dist/', 'dist/')}`;
const cssEntryUrl = `/package/${packageMetadata.exports['./style.css'].replace('./dist/', 'dist/')}`;

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

const html = (mode) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Packaged Inspectr consumer, ${mode}</title>
    <script type="importmap">${JSON.stringify({
      imports: {
        react: '/react.mjs',
        'react-dom': '/react-dom.mjs',
        'react-dom/client': '/react-dom-client.mjs',
        ...(mode === 'esm' ? { '@inspectr/ui': esmEntryUrl } : {})
      }
    })}</script>
    <script src="/react-global.js"></script>
    <script src="/react-dom-global.js"></script>
    <script src="/react-dom-client-global.js"></script>
    ${mode === 'umd' ? `<script src="${umdEntryUrl}"></script>` : ''}
    <link rel="stylesheet" href="${cssEntryUrl}" />
    <link rel="stylesheet" href="/host.css" />
  </head>
  <body>
    <section class="consumer-host" aria-label="Host application sample">
      <h1 id="host-heading">Existing host heading</h1>
      <button id="host-button" type="button">Existing host action</button>
      <input id="host-input" value="Host field" aria-label="Host field" />
    </section>
    <main id="consumer"></main>
    <script>
      window.addEventListener('error', (event) => {
        window.__consumerError ||= event.error?.stack || event.message;
      });
      window.addEventListener('unhandledrejection', (event) => {
        window.__consumerError ||= String(event.reason?.stack || event.reason);
      });
    </script>
    <script type="module" src="/consumer.mjs?mode=${mode}"></script>
  </body>
</html>`;

const consumerModule = `import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';

const mode = new URL(import.meta.url).searchParams.get('mode');
const UI = mode === 'esm' ? await import('@inspectr/ui') : window.InspectrUI;
const h = React.createElement;
const themes = [
  { id: 'theme-a', tokens: { surfaceBackground: '#101820', surfaceMuted: '#243746', borderSubtle: '#456070', textPrimary: '#f0f4f8', textSecondary: '#d0dde6', accentPrimary: '#c026d3', accentPrimaryContrast: '#ffffff' } },
  { id: 'theme-b', tokens: { surfaceBackground: '#f6fafc', surfaceMuted: '#e1f3f7', borderSubtle: '#8ab8c4', textPrimary: '#18313a', textSecondary: '#24515c', accentPrimary: '#0891b2', accentPrimaryContrast: '#ffffff' } }
];

function Consumer() {
  const [page, setPage] = useState(1);
  return h(React.Fragment, null,
    h('section', { id: 'kpis', 'aria-label': 'Packaged KPI component' },
      h(UI.DashBoardKpi, { overall: { total_requests: 42, average_response_time: 14.3, success_rate: 0.987, error_rate: 0.013 } })
    ),
    h('section', { id: 'copy', 'aria-label': 'Packaged copy component' },
      h(UI.CopyButton, { textToCopy: 'consumer payload', copiedTimeout: 30000 })
    ),
    h('section', { id: 'pagination', 'aria-label': 'Packaged pagination component' },
      h('output', { id: 'page-value' }, String(page)),
      h(UI.RequestListPagination, { currentPage: page, totalPages: 3, onPageChange: setPage })
    ),
    h('section', { id: 'consumer-charts', 'aria-label': 'Packaged charts' },
      h(UI.DashBoardDonutChart, { title: 'Consumer status distribution', data: { Success: 38, Error: 4 }, valueFormatter: value => String(value) }),
      h(UI.DashBoardLineChart, { title: 'Consumer latency', data: [{ date: '10:00', duration: 14 }, { date: '10:05', duration: 20 }], metricKey: ['duration'], metricUnit: 'ms' })
    ),
    h('section', { id: 'themes', 'aria-label': 'Independent embedded themes' },
      themes.map((theme) => h('div', { id: theme.id, key: theme.id },
        h(UI.InspectrEmbeddedApp, {
          themeConfig: { tokens: theme.tokens },
          moduleOrder: ['detail', 'trace'],
          activeModule: 'detail',
          moduleProps: { detail: { operation: null } }
        })
      ))
    )
  );
}

if (!UI || !UI.DashBoardKpi || !UI.CopyButton || !UI.RequestListPagination || !UI.InspectrEmbeddedApp) {
  throw new Error(
    'Expected public UI exports are missing: global=' +
      typeof window.InspectrUI +
      ', keys=' +
      Object.keys(UI || {}).join(',')
  );
}
createRoot(document.getElementById('consumer')).render(h(Consumer));
window.__consumerReady = true;
`;

const hostCss = `.consumer-host { color: #152d43; font-family: Georgia, serif; }
.consumer-host h1 { color: #152d43; font-family: Georgia, serif; font-size: 31px; font-weight: 700; }
.consumer-host button { background: #0c2238; border: 2px solid #0c2238; border-radius: 9px; color: white; padding: 12px 18px; }
.consumer-host input { background: #fff7dd; border: 2px solid #795400; border-radius: 7px; color: #372600; padding: 9px; }`;

async function packageDirectory() {
  await mkdir(packedDir, { recursive: true });
  const packed = JSON.parse(
    execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', packedDir], {
      cwd: repoRoot,
      encoding: 'utf8',
      env: { ...process.env, npm_config_cache: path.join(tempRoot, 'npm-cache') },
      stdio: ['ignore', 'pipe', 'pipe']
    })
  )[0];
  const archivePath = path.join(packedDir, packed.filename);
  await mkdir(packageDir, { recursive: true });
  execFileSync('tar', ['-xzf', archivePath, '-C', packageDir]);
  return path.join(packageDir, 'package');
}

async function startServer(extractedPackage) {
  const reactPath = path.join(tempRoot, 'react.mjs');
  const reactDomPath = path.join(tempRoot, 'react-dom.mjs');
  const reactDomClientPath = path.join(tempRoot, 'react-dom-client.mjs');
  const reactRoot = path.dirname(require.resolve('react'));
  const reactDomRoot = path.dirname(require.resolve('react-dom'));
  const reactShim = path.join(tempRoot, 'react-global-shim.cjs');
  await writeFile(reactShim, 'module.exports = window.React;\n');
  const bundleGlobal = (entry, outfile, globalName) =>
    build({
      entryPoints: [entry],
      bundle: true,
      format: 'iife',
      globalName,
      platform: 'browser',
      alias: { react: reactShim },
      define: { 'process.env.NODE_ENV': '"production"' },
      outfile
    });
  const reactGlobalPath = path.join(tempRoot, 'react-global.js');
  const reactDomGlobalPath = path.join(tempRoot, 'react-dom-global.js');
  const reactDomClientGlobalPath = path.join(tempRoot, 'react-dom-client-global.js');
  await bundleGlobal(path.join(reactRoot, 'cjs/react.production.js'), reactGlobalPath, 'React');
  await bundleGlobal(
    path.join(reactDomRoot, 'cjs/react-dom.production.js'),
    reactDomGlobalPath,
    'ReactDOM'
  );
  await bundleGlobal(
    path.join(reactDomRoot, 'cjs/react-dom-client.production.js'),
    reactDomClientGlobalPath,
    'ReactDOMClient'
  );
  const exportBridge = (globalName) => {
    const exports =
      globalName === 'React'
        ? require('react')
        : globalName === 'ReactDOMClient'
          ? require('react-dom/client')
          : require('react-dom');
    const names = Object.keys(exports).filter(
      (name) => name !== 'default' && /^[A-Za-z_$][\w$]*$/.test(name)
    );
    const target = globalName === 'ReactDOMClient' ? 'ReactDOMClient' : globalName;
    return `${names.map((name) => `export const ${name} = window.${target}.${name};`).join('\n')}\nexport default window.${target};\n`;
  };
  const bridges = {
    '/react.mjs': exportBridge('React'),
    '/react-dom.mjs': exportBridge('ReactDOM'),
    '/react-dom-client.mjs': exportBridge('ReactDOMClient')
  };
  const serverPackageRoot = extractedPackage;

  server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://127.0.0.1');
      if (url.pathname === '/esm.html' || url.pathname === '/umd.html') {
        const body = html(url.pathname === '/esm.html' ? 'esm' : 'umd');
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        return response.end(body);
      }
      if (url.pathname === '/consumer.mjs') {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
        return response.end(consumerModule);
      }
      if (url.pathname === '/host.css') {
        response.writeHead(200, { 'content-type': 'text/css; charset=utf-8' });
        return response.end(hostCss);
      }
      if (bridges[url.pathname]) {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
        return response.end(bridges[url.pathname]);
      }
      let filePath;
      if (url.pathname === '/react-global.js') filePath = reactGlobalPath;
      else if (url.pathname === '/react-dom-global.js') filePath = reactDomGlobalPath;
      else if (url.pathname === '/react-dom-client-global.js') filePath = reactDomClientGlobalPath;
      else if (url.pathname.startsWith('/package/')) {
        filePath = path.resolve(
          serverPackageRoot,
          decodeURIComponent(url.pathname.slice('/package/'.length))
        );
        if (!filePath.startsWith(serverPackageRoot + path.sep)) {
          response.writeHead(403);
          return response.end('Forbidden');
        }
      } else {
        response.writeHead(404);
        return response.end('Not found');
      }
      const body = await readFile(filePath);
      response.writeHead(200, {
        'content-type': mimeTypes[path.extname(filePath)] || 'application/octet-stream'
      });
      return response.end(body);
    } catch (error) {
      response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      response.end(error.message);
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return `http://127.0.0.1:${server.address().port}`;
}

function assertHostStyles(styles) {
  assert.equal(styles.heading.fontFamily, 'Georgia, serif');
  assert.equal(styles.heading.fontSize, '31px');
  assert.equal(styles.heading.color, 'rgb(21, 45, 67)');
  assert.equal(styles.button.backgroundColor, 'rgb(12, 34, 56)');
  assert.equal(styles.button.padding, '12px 18px');
  assert.equal(styles.input.backgroundColor, 'rgb(255, 247, 221)');
  assert.equal(styles.input.borderRadius, '7px');
}

async function verifyMode(base, mode) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    colorScheme: 'light'
  });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
  const page = await context.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  const externalRequests = [];
  page.on('pageerror', (error) => pageErrors.push(error.stack || error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === base || ['data:', 'blob:'].includes(url.protocol)) return route.continue();
    externalRequests.push(`${url.origin}${url.pathname}`);
    return route.abort();
  });

  try {
    await page.goto(`${base}/${mode}.html`, { waitUntil: 'networkidle' });
    await page.waitForFunction(
      () => window.__consumerReady === true || Boolean(window.__consumerError),
      null,
      { timeout: 15000 }
    );
    const startupState = await page.evaluate(() => ({
      error: window.__consumerError || null,
      globalType: typeof window.InspectrUI,
      globalKeys: Object.keys(window.InspectrUI || {})
    }));
    assert.ok(
      startupState.error === null,
      `${mode}: consumer startup=${JSON.stringify(startupState)}; page errors=${pageErrors.join(' | ')}; console errors=${consoleErrors.join(' | ')}`
    );
    await page.locator('#kpis').getByText('42', { exact: true }).waitFor();
    assert.equal(
      await page.locator('#kpis dt').count(),
      4,
      `${mode}: all four summary metrics render`
    );
    await page.locator('#consumer-charts .recharts-pie-sector').first().waitFor();
    await page.locator('#consumer-charts .recharts-area-curve').first().waitFor();
    assert.ok(
      (await page.locator('#consumer-charts .recharts-sector').count()) >= 2,
      `${mode}: real packaged pie sectors render`
    );
    assert.ok(
      (await page.locator('#consumer-charts svg.recharts-surface').count()) >= 1,
      `${mode}: chart surface renders using external React 18`
    );
    assert.equal(await page.locator('#page-value').textContent(), '1');
    const hostStyles = await page.evaluate(() => {
      const read = (selector) => getComputedStyle(document.querySelector(selector));
      const heading = read('#host-heading');
      const button = read('#host-button');
      const input = read('#host-input');
      return {
        heading: {
          fontFamily: heading.fontFamily,
          fontSize: heading.fontSize,
          color: heading.color
        },
        button: { backgroundColor: button.backgroundColor, padding: button.padding },
        input: { backgroundColor: input.backgroundColor, borderRadius: input.borderRadius }
      };
    });
    assertHostStyles(hostStyles);

    const dashboardColumns = await page
      .locator('#kpis dl')
      .evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length);
    assert.equal(dashboardColumns, 4, `${mode}: summary metrics form four desktop columns`);
    await page.getByRole('button', { name: '2', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#page-value')?.textContent === '2');
    assert.equal(
      await page.locator('#page-value').textContent(),
      '2',
      `${mode}: pagination changes the controlled page`
    );
    await page.locator('#copy').getByRole('button', { name: 'Copy', exact: true }).click();
    await page.locator('#copy button').filter({ hasText: 'Copied' }).waitFor();
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      'consumer payload',
      `${mode}: clipboard receives the requested text`
    );

    const themeColors = await page.evaluate(() =>
      ['theme-a', 'theme-b'].map((id) => {
        const host = document.querySelector(`#${id} > .inspectr-embedded-root`);
        const tab = host.querySelector('.inspectr-embedded-tab[data-active="true"]');
        return {
          background: getComputedStyle(host).backgroundColor,
          text: getComputedStyle(host).color,
          activeTab: getComputedStyle(tab).backgroundColor
        };
      })
    );
    assert.deepEqual(
      themeColors,
      [
        {
          background: 'rgb(16, 24, 32)',
          text: 'rgb(240, 244, 248)',
          activeTab: 'rgb(192, 38, 211)'
        },
        { background: 'rgb(246, 250, 252)', text: 'rgb(24, 49, 58)', activeTab: 'rgb(8, 145, 178)' }
      ],
      `${mode}: both embedded instances keep their own shell and active-tab colors`
    );

    const lightCardColor = await page
      .locator('#kpis .statistics-metric-card')
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    await page.emulateMedia({ colorScheme: 'dark' });
    const darkCardColor = await page
      .locator('#kpis .statistics-metric-card')
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    assert.notEqual(
      darkCardColor,
      lightCardColor,
      `${mode}: package CSS responds to dark color scheme`
    );
    await page.setViewportSize({ width: 375, height: 812 });
    // Recharts observes the resized container asynchronously before updating its SVG.
    report.resize ||= {};
    report.resize[mode] = {
      initialWidth: await page.evaluate(() => document.documentElement.scrollWidth)
    };
    try {
      await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth, null, {
        timeout: 5000
      });
    } catch (error) {
      report.resize[mode].overflow = await page.locator('body *').evaluateAll((nodes) =>
        nodes
          .filter((node) => node.getBoundingClientRect().right > innerWidth + 1)
          .slice(0, 20)
          .map((node) => ({
            tag: node.tagName,
            class: node.getAttribute('class'),
            right: node.getBoundingClientRect().right
          }))
      );
      throw error;
    }
    const narrowLayout = await page.evaluate(() => ({
      columns: getComputedStyle(document.querySelector('#kpis dl')).gridTemplateColumns.split(' ')
        .length,
      pageWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth
    }));
    assert.equal(narrowLayout.columns, 1, `${mode}: summary metrics stack in a narrow viewport`);
    report.resize[mode].settledWidth = narrowLayout.pageWidth;
    assert.ok(
      narrowLayout.pageWidth <= narrowLayout.viewportWidth,
      `${mode}: no horizontal page overflow at 375px`
    );

    assert.deepEqual(pageErrors, [], `${mode}: no uncaught runtime errors`);
    assert.deepEqual(consoleErrors, [], `${mode}: no browser console errors`);
    assert.deepEqual(externalRequests, [], `${mode}: no external requests`);
    report.modes[mode] = {
      exports: [
        'DashBoardKpi',
        'CopyButton',
        'RequestListPagination',
        'InspectrEmbeddedApp',
        'DashBoardDonutChart',
        'DashBoardLineChart'
      ],
      desktopKpiColumns: dashboardColumns,
      narrowKpiColumns: narrowLayout.columns,
      hostStyles,
      themeColors,
      lightCardColor,
      darkCardColor,
      copiedText: 'consumer payload',
      selectedPage: '2',
      pageErrors,
      consoleErrors,
      externalRequests
    };
    report.assertions.push(
      `${mode}: exports, rendering, styles, clipboard, pagination, themes, dark mode, responsive layout, and clean runtime`
    );
  } finally {
    await context.close();
  }
}

try {
  const entrypoints = {
    esm: packageMetadata.exports?.['.']?.import,
    umd: packageMetadata.exports?.['.']?.require,
    css: packageMetadata.exports?.['./style.css']
  };
  assert.ok(
    entrypoints.esm && entrypoints.umd && entrypoints.css,
    'package.json declares ESM, UMD, and CSS exports'
  );
  report.entrypoints = entrypoints;
  const extractedPackage = await packageDirectory();
  for (const entry of Object.values(entrypoints)) {
    const archiveRelative = path.join(extractedPackage, entry.replace(/^\.\//, ''));
    await readFile(archiveRelative);
  }
  report.assertions.push('npm pack contains every declared ESM, UMD, and CSS export');

  const base = await startServer(extractedPackage);
  browser = await launchBrowser();
  const modeErrors = [];
  for (const mode of ['esm', 'umd']) {
    try {
      await verifyMode(base, mode);
    } catch (error) {
      report.modes[mode] = { error: error.stack || String(error) };
      modeErrors.push(`${mode}: ${error.message}`);
    }
  }
  assert.deepEqual(modeErrors, [], `consumer mode failures: ${modeErrors.join('; ')}`);
  report.passed = true;
} catch (error) {
  report.error = error.stack || String(error);
  throw error;
} finally {
  if (browser) await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
  await rm(tempRoot, { recursive: true, force: true });
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(
    report.passed
      ? `Packaged consumer checks passed: ${outputPath}\n`
      : `Packaged consumer checks failed; evidence saved: ${outputPath}\n`
  );
}
