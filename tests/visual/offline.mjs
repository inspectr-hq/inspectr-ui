import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const monacoRoot = path.resolve(
  fileURLToPath(new URL('../../node_modules/monaco-editor/min/', import.meta.url))
);
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.ttf': 'font/ttf',
  '.json': 'application/json'
};

export async function useOfflineAssets(context, base, errors) {
  const origin = new URL(base).origin;
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin || ['data:', 'blob:'].includes(url.protocol)) return route.continue();
    // Static documentation thumbnails are optional illustrations, not workflow data.
    // Fixture only these existing assets; keep all API requests under the guard below.
    const thumbnail =
      url.origin === 'https://inspectr.dev' &&
      url.pathname.match(/^\/preview\/export-(openapi|postman)\.png$/);
    if (thumbnail) {
      return route.fulfill({
        status: 200,
        contentType: 'image/svg+xml',
        body: `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="48" viewBox="0 0 96 48"><rect width="96" height="48" fill="#f1f4f8"/><rect x="8" y="8" width="80" height="5" rx="2" fill="#d8dde5"/><rect x="8" y="19" width="56" height="3" rx="1" fill="#d8dde5"/><text x="8" y="37" font-family="sans-serif" font-size="9" fill="#334155">${thumbnail[1] === 'openapi' ? 'OpenAPI' : 'Postman'}</text></svg>`
      });
    }
    // Use the real, lockfile-installed editor for both builds, even when the React
    // loader defaults to its CDN. Do not replace Monaco with a screenshot mock.
    const asset =
      url.hostname === 'cdn.jsdelivr.net' &&
      url.pathname.match(/^\/npm\/monaco-editor@[^/]+\/min\/(vs\/.+)$/);
    if (asset) {
      const target = path.resolve(monacoRoot, decodeURIComponent(asset[1]));
      if (target.startsWith(monacoRoot + path.sep)) {
        try {
          return await route.fulfill({
            status: 200,
            contentType: types[path.extname(target)] || 'application/octet-stream',
            headers: { 'Access-Control-Allow-Origin': '*' },
            body: await readFile(target)
          });
        } catch (error) {
          errors.push(`Missing local Monaco asset: ${asset[1]} (${error.code})`);
        }
      }
    }
    errors.push(`Unexpected external request: ${url.origin}${url.pathname}`);
    return route.abort();
  });
}
