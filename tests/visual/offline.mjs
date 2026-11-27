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
