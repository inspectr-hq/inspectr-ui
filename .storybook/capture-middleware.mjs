import { launchBrowser } from '../tests/visual/browser.mjs';

const endpoint = '/__inspectr_story_capture';
let capturing = false;

function respond(res, status, message) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(message);
}

async function readOptions(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 8192) throw new Error('Request is too large');
  }
  return JSON.parse(body);
}

function validOptions(options) {
  return (
    options &&
    typeof options.id === 'string' &&
    /^[a-z0-9][a-z0-9-]{0,199}$/.test(options.id) &&
    ['light', 'dark'].includes(options.theme) &&
    ['full', 'viewport'].includes(options.scope) &&
    Number.isInteger(options.width) && options.width >= 320 && options.width <= 3840 &&
    Number.isInteger(options.height) && options.height >= 200 && options.height <= 2160 &&
    (options.hash == null || (typeof options.hash === 'string' &&
      options.hash.startsWith('#') && options.hash.length <= 3000)) &&
    ['args', 'globals'].every((key) => options[key] == null ||
      (typeof options[key] === 'string' && options[key].length <= 3000))
  );
}

export function storyCapturePlugin() {
  return {
    name: 'inspectr-story-capture',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(endpoint, async (req, res) => {
        const host = req.headers.host;
        // Never allow the caller to choose a remote capture target.
        if (!host || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
          req.headers.origin !== `http://${host}` ||
          req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) {
          respond(res, 403, 'Local Storybook requests only.');
          return;
        }
        let options;
        try {
          options = await readOptions(req);
        } catch {
          respond(res, 400, 'Invalid capture options.');
          return;
        }
        if (!validOptions(options)) {
          respond(res, 400, 'Invalid capture options.');
          return;
        }
        if (capturing) {
          respond(res, 429, 'A capture is already running. Please try again.');
          return;
        }
        capturing = true;
        let browser;
        try {
          browser = await launchBrowser();
          const context = await browser.newContext({
            viewport: { width: options.width, height: options.height },
            colorScheme: options.theme,
            reducedMotion: 'reduce',
            timezoneId: 'UTC'
          });
          const page = await context.newPage();
          const url = new URL(`http://${host}/iframe.html`);
          url.searchParams.set('id', options.id);
          url.searchParams.set('viewMode', 'story');
          url.searchParams.set('captureTheme', options.theme);
          for (const key of ['args', 'globals']) {
            if (options[key]) url.searchParams.set(key, options[key]);
          }
          if (options.hash) url.hash = options.hash;
          await page.goto(url.href, { waitUntil: 'networkidle', timeout: 30000 });
          if (options.id.startsWith('apps-framed-analytics--') || options.id === 'apps-framed--dashboard-editor') {
            await page.locator('[data-documentation-ready="true"]').waitFor({ timeout: 15000 });
          }
          await page.evaluate(() => document.fonts.ready);
          if (await page.locator('#storybook-error-message, .sb-errordisplay').filter({ visible: true }).count()) {
            throw new Error('The story failed to render.');
          }
          if (options.scope === 'full') {
            // Expand workspace panes only, leaving editors and other scrollable widgets intact.
            await page.addStyleTag({ content: `
              html, body, #storybook-root { height: auto !important; min-height: 0 !important; }
              .inspectr-workspace-header + div, .settings-shell, .settings-content,
              .trace-overview-panel, .trace-details-panel {
                height: auto !important; max-height: none !important; overflow: visible !important;
              }
              .inspectr-workspace-header + div { flex: none !important; }
              .inspectr-theme:has(> .inspectr-workspace-header) {
                height: auto !important; min-height: 100vh !important;
              }
            ` });
          }
          await page.evaluate(() => {
            const theme = document.querySelector('.inspectr-theme');
            if (!theme) return;
            const background = getComputedStyle(theme).backgroundColor;
            document.documentElement.style.backgroundColor = background;
            document.body.style.backgroundColor = background;
          });
          const png = await page.screenshot({ type: 'png', fullPage: options.scope === 'full', animations: 'disabled', timeout: 30000 });
          await browser.close();
          browser = undefined;
          capturing = false;
          res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
          res.end(png);
        } catch (error) {
          console.error('[story capture]', error);
          respond(res, 500, 'Capture failed. Check the Storybook terminal and Playwright Chromium installation.');
        } finally {
          await browser?.close();
          capturing = false;
        }
      });
    }
  };
}
