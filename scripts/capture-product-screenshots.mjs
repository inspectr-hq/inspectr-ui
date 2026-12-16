import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = path.join(projectRoot, 'tests/visual/product-screenshot-sets.json');
const captureScriptPath = path.join(projectRoot, 'tests/visual/capture.mjs');
const storybookDirectory = path.join(projectRoot, 'storybook-static');
const availableThemes = ['light', 'dark', 'both'];
const availableViewports = ['desktop', 'mobile', 'both'];
const defaultViewports = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 }
};
let activeChild = null;

process.on('SIGINT', () => activeChild?.kill('SIGINT'));
process.on('SIGTERM', () => activeChild?.kill('SIGTERM'));

const usage = `Usage:
  npm run screenshots:product -- --set <name> --out <directory> [options]

Options:
  --set       Curated set: workspace, http, mcp, fastmcp-details, dotnet-details, exposing-publicly, tracing, product, guide-examples, website-examples, website-guides
  --out       Required output directory for generated PNG files
  --theme     light, dark, or both. Defaults to light.
  --viewport  desktop, mobile, both, WIDTHxHEIGHT, or comma-separated sizes. Defaults to desktop.
  --help      Show this message`;

const parseArguments = (args) => {
  const options = { theme: 'light', viewport: 'desktop' };
  const accepted = new Set(['--set', '--out', '--theme', '--viewport']);

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--help' || argument === '-h') {
      console.log(usage);
      process.exit(0);
    }
    if (!accepted.has(argument)) {
      throw new Error(`Unknown option: ${argument}\n\n${usage}`);
    }
    const value = args[index + 1];
    if (!value || value.startsWith('--')) {
      throw new Error(`Expected a value after ${argument}.\n\n${usage}`);
    }
    options[argument.slice(2)] = value;
    index += 1;
  }

  if (!options.set) throw new Error(`Missing required --set option.\n\n${usage}`);
  if (!options.out) throw new Error(`Missing required --out option.\n\n${usage}`);
  if (!availableThemes.includes(options.theme)) {
    throw new Error(`Invalid theme "${options.theme}". Choose ${availableThemes.join(', ')}.`);
  }
  const viewportOptions = options.viewport.split(',').map((value) => value.trim());
  if (viewportOptions.some((value) => !value)) {
    throw new Error('Viewport lists cannot contain empty sizes.');
  }
  if (viewportOptions.length > 1 && viewportOptions.some((value) => !/^\d+x\d+$/.test(value))) {
    throw new Error('Comma-separated viewport lists must contain WIDTHxHEIGHT values only.');
  }
  for (const viewport of viewportOptions) {
    if (!availableViewports.includes(viewport) && !/^\d+x\d+$/.test(viewport)) {
      throw new Error(
        `Invalid viewport "${viewport}". Choose ${availableViewports.join(', ')}, WIDTHxHEIGHT, or a comma-separated size list.`
      );
    }
    if (/^\d+x\d+$/.test(viewport)) {
      const [width, height] = viewport.split('x').map(Number);
      if (width < 1 || height < 1) {
        throw new Error('Custom viewport width and height must be positive integers.');
      }
    }
  }

  return options;
};

const run = (command, args, options = {}) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: projectRoot,
      stdio: 'inherit',
      ...options
    });
    activeChild = child;
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (activeChild === child) activeChild = null;
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with ${signal || `code ${code}`}.`));
    });
  });

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

const createStaticServer = () => {
  const root = path.resolve(storybookDirectory);
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      let filePath = path.resolve(root, `.${pathname}`);
      if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
        response.writeHead(403).end('Forbidden');
        return;
      }

      let fileStat = await stat(filePath).catch(() => null);
      if (fileStat?.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        fileStat = await stat(filePath).catch(() => null);
      }
      if (!fileStat?.isFile()) {
        response.writeHead(404).end('Not found');
        return;
      }

      response.writeHead(200, {
        'Content-Length': fileStat.size,
        'Content-Type': mimeTypes[path.extname(filePath)] || 'application/octet-stream',
        'Cache-Control': 'no-store'
      });
      response.end(await readFile(filePath));
    } catch {
      response.writeHead(400).end('Bad request');
    }
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({ server, url: `http://127.0.0.1:${address.port}` });
    });
  });
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const main = async () => {
  const options = parseArguments(process.argv.slice(2));
  const viewportOptions = options.viewport.split(',').map((value) => value.trim());
  const sets = JSON.parse(await readFile(manifestPath, 'utf8'));
  const storyIds = sets[options.set];
  if (!storyIds) {
    throw new Error(
      `Unknown screenshot set "${options.set}". Available sets: ${Object.keys(sets).join(', ')}.`
    );
  }

  console.log('Building Storybook for screenshot export...');
  const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  await run(npmCommand, ['run', 'build-storybook']);

  const storybookIndex = JSON.parse(
    await readFile(path.join(storybookDirectory, 'index.json'), 'utf8')
  );
  const missingIds = storyIds.filter((id) => !storybookIndex.entries[id]);
  if (missingIds.length) {
    throw new Error(
      `Screenshot set "${options.set}" references unknown stories: ${missingIds.join(', ')}.`
    );
  }

  const { server, url } = await createStaticServer();
  const outputDirectory = path.resolve(options.out);
  const environment = {
    ...process.env,
    STORYBOOK_URL: url,
    DOCUMENTATION_THEME: '1',
    VIEWPORT_LABELS: 'always',
    STORY_FILTER: `^(?:${storyIds.map(escapeRegex).join('|')})$`
  };

  if (options.theme !== 'both') environment.THEME = options.theme;
  else delete environment.THEME;

  const viewports = viewportOptions.flatMap((viewport) => {
    if (/^\d+x\d+$/.test(viewport)) {
      const [width, height] = viewport.split('x').map(Number);
      return [{ width, height }];
    }
    if (viewport === 'both') return [defaultViewports.desktop, defaultViewports.mobile];
    return [defaultViewports[viewport]];
  });
  environment.VIEWPORTS = JSON.stringify(viewports);
  delete environment.VIEWPORT_WIDTH;
  delete environment.VIEWPORT_HEIGHT;

  try {
    console.log(`Capturing ${storyIds.length} stories to ${outputDirectory}`);
    await run(process.execPath, [captureScriptPath, outputDirectory], { env: environment });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
