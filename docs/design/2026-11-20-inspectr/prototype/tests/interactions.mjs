import { chromium, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = process.env.PROTOTYPE_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1486, height: 1058 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
const results = [];
async function check(name, fn) {
  await fn();
  results.push(name);
  console.log('PASS', name);
}
try {
  await page.goto(base + '/?fixture=core');
  await check('V7 workbench and icon-only footer', async () => {
    expect(
      Number(
        await page
          .getByRole('separator', { name: 'Resize operations panel', exact: true })
          .getAttribute('aria-valuenow')
      )
    ).toBeCloseTo(33, 1);
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '/mcp/tools/call', exact: true })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Table view', exact: true })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    await expect(page.getByText('Page 1 of 1', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('radio', { name: 'Table view', exact: true })).toBeInViewport();
    await expect(
      page.getByRole('button', { name: 'Panel width options', exact: true })
    ).toHaveCount(0);
    await expect(
      page
        .locator('.pagination-footer')
        .getByRole('button', { name: 'Show query parameters', exact: true })
    ).toBeVisible();
  });
  await check('Connection configuration stays local and remains keyboard accessible', async () => {
    const trigger = page.getByRole('button', { name: 'Connected, connection settings' });
    await trigger.click();
    const panel = page.getByRole('dialog', { name: 'Connection settings' });
    await expect(panel).toBeVisible();
    await page
      .getByLabel('Inspectr API endpoint', { exact: true })
      .fill('https://demo.inspectr.test/');
    await page.getByRole('button', { name: 'Save endpoint', exact: true }).click();
    await expect(trigger).toBeVisible();
    await page.getByLabel('Channel', { exact: true }).fill('review');
    await page.getByLabel('Access code', { exact: true }).fill('sample-access-code');
    await expect(page.getByLabel('Access code', { exact: true })).toHaveAttribute(
      'type',
      'password'
    );
    await page.getByRole('button', { name: 'Register channel', exact: true }).click();
    await expect(trigger).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await trigger.press('Enter');
    await expect(page.getByLabel('Inspectr API endpoint', { exact: true })).toHaveValue(
      'https://demo.inspectr.test'
    );
    await expect(page.getByLabel('Channel', { exact: true })).toHaveValue('review');
    await page.getByRole('button', { name: 'Reconnect', exact: true }).click();
    await expect(trigger).toBeVisible();
    await page.keyboard.press('Escape');
    await page.reload();
    await trigger.click();
    await expect(page.getByLabel('Channel', { exact: true })).toHaveValue('staging');
    await expect(page.getByLabel('Access code', { exact: true })).toHaveValue('');
    await page.keyboard.press('Escape');
  });
  await check(
    'Request action menus have icons, readable labels and working copy actions',
    async () => {
      await expect(page.getByRole('button', { name: 'View trace', exact: true })).toHaveText(
        'Trace'
      );
      for (const name of ['Copy options', 'Replay targets']) {
        await page.getByRole('button', { name, exact: true }).click();
        const items = page.getByRole('menuitem');
        await expect(items).toHaveCount(2);
        expect(
          await items.evaluateAll((nodes) =>
            nodes.every(
              (node) =>
                node.querySelector('svg') &&
                getComputedStyle(node).whiteSpace === 'nowrap' &&
                node.scrollWidth <= node.clientWidth
            )
          )
        ).toBe(true);
        await page.keyboard.press('Escape');
      }
      await page.getByRole('button', { name: 'Copy options', exact: true }).click();
      await page.getByRole('menuitem', { name: 'Copy proxy cURL', exact: true }).click();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
        'https://proxy.inspectr.test/mcp/tools/call'
      );
      await page.getByRole('button', { name: 'Copy options', exact: true }).click();
      await page.getByRole('menuitem', { name: 'Copy operation JSON', exact: true }).click();
      expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText())).id).toBe(
        'op-mcp-inventory'
      );
      await page.getByRole('button', { name: 'Replay targets', exact: true }).click();
      await page.getByRole('menuitem', { name: 'Inspectr proxy', exact: true }).click();
      await expect(page.getByText('Replay simulated', { exact: true })).toBeVisible();
    }
  );
  await check('Date groups leave no blank table columns when timing columns hide', async () => {
    for (const width of [430, 1024, 1486]) {
      await page.setViewportSize({ width, height: 1058 });
      await expect
        .poll(() =>
          page.locator('.operations-table').evaluate((table) => {
            const visibleHeadings = Array.from(table.querySelectorAll('thead th')).filter(
              (cell) => getComputedStyle(cell).display !== 'none'
            );
            const occupiedWidth = visibleHeadings.reduce(
              (sum, cell) => sum + cell.getBoundingClientRect().width,
              0
            );
            return Math.abs(table.getBoundingClientRect().width - occupiedWidth);
          })
        )
        .toBeLessThan(1);
    }
  });
  await check('Day markers follow operation dates in both views and across pages', async () => {
    for (const view of ['Table', 'List']) {
      await page.getByRole('radio', { name: view + ' view', exact: true }).click();
      const markers = page.locator('.day-marker time');
      await expect(markers).toHaveText(['2026-11-20', '2026-11-19']);
      const sequence = await page
        .locator('.operations-scroll')
        .evaluate((el) =>
          Array.from(el.querySelectorAll('.day-marker time, .row-select, .list-row-select')).map(
            (item) => item.getAttribute('aria-label') || item.textContent
          )
        );
      expect(sequence).toEqual([
        '2026-11-20',
        'Inspect POST /mcp/tools/call',
        'Inspect POST /webhooks/payments',
        '2026-11-19',
        'Inspect GET /v2/stock',
        'Inspect POST /v1/checkouts'
      ]);
      await page.getByRole('button', { name: 'Next page', exact: true }).click();
      await expect(markers).toHaveText(['2026-11-19', '2026-11-18']);
      await page.getByRole('button', { name: 'Previous page', exact: true }).click();
      await page.getByPlaceholder('Search requests').fill('/v2/stock');
      await expect(markers).toHaveText(['2026-11-19']);
      await page.getByRole('button', { name: 'Inspect GET /v2/stock', exact: true }).click();
      await expect(page.getByText('Received 19 Nov 2026, 13:52:00', { exact: true })).toBeVisible();
      await page.getByPlaceholder('Search requests').fill('');
    }
    await page.getByRole('radio', { name: 'Table view', exact: true }).click();
    await page.getByRole('button', { name: 'Inspect POST /mcp/tools/call', exact: true }).click();
  });
  await check('Row deletion appears on hover and keyboard focus in both views', async () => {
    for (const view of ['Table', 'List']) {
      await page.getByRole('radio', { name: view + ' view', exact: true }).click();
      const row = page
        .locator(view === 'Table' ? '.operations-table tbody tr' : '.two-line-row')
        .filter({
          has: page.getByRole('button', { name: 'Inspect POST /webhooks/payments', exact: true })
        });
      const action = row.getByRole('button', {
        name: 'Delete POST /webhooks/payments',
        exact: true
      });
      await page.getByPlaceholder('Search requests').focus();
      await page.mouse.move(1000, 24);
      await expect(action).toHaveCSS('opacity', '0');
      const width = await row.evaluate((el) => el.getBoundingClientRect().width);
      await row.hover();
      await expect(action).toHaveCSS('opacity', '1');
      expect(await row.evaluate((el) => el.getBoundingClientRect().width)).toBe(width);
      await row
        .getByRole('button', { name: 'Inspect POST /webhooks/payments', exact: true })
        .click();
      await page.mouse.move(1000, 24);
      await expect(action).toHaveCSS('opacity', '0');
      await row
        .getByRole('button', { name: 'Inspect POST /webhooks/payments', exact: true })
        .focus();
      await page.keyboard.press('Tab');
      await expect(action).toBeFocused();
      await expect(action).toHaveCSS('opacity', '1');
    }
    await page.getByRole('radio', { name: 'Table view', exact: true }).click();
    await page.getByRole('button', { name: 'Inspect POST /mcp/tools/call', exact: true }).click();
    const touch = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 430, height: 932 }
    });
    try {
      const touchPage = await touch.newPage();
      await touchPage.goto(base + '/?fixture=core');
      await expect(
        touchPage.getByRole('button', { name: 'Delete POST /webhooks/payments', exact: true })
      ).toHaveCSS('opacity', '1');
    } finally {
      await touch.close();
    }
  });
  await check('Request and response sections expand independently', async () => {
    await page.getByRole('tab', { name: 'Request', exact: true }).click();
    const query = page.getByRole('button', { name: 'Query parameters (0)', exact: true });
    const headers = page.getByRole('button', { name: 'Headers (2)', exact: true });
    const body = page.getByRole('button', { name: 'Body', exact: true });
    await expect(body).toHaveAttribute('aria-expanded', 'true');
    await headers.click();
    await expect(headers).toHaveAttribute('aria-expanded', 'true');
    await expect(body).toHaveAttribute('aria-expanded', 'true');
    await query.click();
    await expect(query).toHaveAttribute('aria-expanded', 'true');
    await expect(headers).toHaveAttribute('aria-expanded', 'true');
    await expect(body).toHaveAttribute('aria-expanded', 'true');
    await headers.click();
    await expect(headers).toHaveAttribute('aria-expanded', 'false');
    await expect(query).toHaveAttribute('aria-expanded', 'true');
    await expect(body).toHaveAttribute('aria-expanded', 'true');
    await body.click();
    await expect(body).toHaveAttribute('aria-expanded', 'false');
    await expect(query).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('button', { name: 'Copy', exact: true })).toHaveCount(0);
    await query.click();
    await body.click();
    await page.getByRole('tab', { name: 'Response', exact: true }).click();
    await expect(body).toHaveAttribute('aria-expanded', 'true');
    await headers.click();
    await expect(headers).toHaveAttribute('aria-expanded', 'true');
    await expect(body).toHaveAttribute('aria-expanded', 'true');
    await body.click();
    await expect(headers).toHaveAttribute('aria-expanded', 'true');
    await expect(body).toHaveAttribute('aria-expanded', 'false');
    await headers.click();
    await body.click();
    await page.getByRole('tab', { name: 'Request', exact: true }).click();
    await page.getByRole('button', { name: 'Copy cURL', exact: true }).click();
    await expect(page.getByText('cURL copied', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      'https://mcp.acme.test/mcp/tools/call'
    );
  });
  await check('View preference survives reload without losing selection', async () => {
    await page.getByRole('radio', { name: 'List view', exact: true }).click();
    await expect(page.getByRole('heading', { name: '/mcp/tools/call', exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('radio', { name: 'List view', exact: true })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    await page.getByRole('radio', { name: 'Table view', exact: true }).click();
  });
  await check('HTTP has no MCP tab; selection resets inapplicable detail view', async () => {
    await page.getByRole('tab', { name: 'MCP', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'lookup_inventory', exact: true })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Inspect GET /v2/stock' }).click();
    await expect(page.getByRole('tab', { name: 'MCP', exact: true })).toHaveCount(0);
    await expect(page.getByRole('tab', { name: 'Request', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await page.getByRole('button', { name: 'Show query parameters' }).click();
    await expect(page.getByRole('button', { name: 'Inspect GET /v2/stock' })).toContainText(
      'sku=linen-shirt'
    );
  });
  await check('Filter, clear, empty state and sync fixture', async () => {
    await page.getByPlaceholder('Search requests').fill('no-such-request');
    await expect(page.getByText('No matching operations', { exact: true })).toBeVisible();
    await page.getByPlaceholder('Search requests').fill('');
    await page.getByRole('button', { name: 'Filter and sort', exact: true }).click();
    await page.getByLabel('Path', { exact: true }).fill('/events/checkouts');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Inspect GET /events/checkouts' })).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  });
  await check('SSE events, source and malformed payload', async () => {
    await page.getByRole('button', { name: 'Next page', exact: true }).click();
    await page.getByRole('button', { name: 'Inspect GET /events/checkouts' }).click();
    await page.getByRole('tab', { name: 'Response', exact: true }).click();
    await page.getByRole('button', { name: 'Body', exact: true }).click();
    // A new selection defaults to Body open, so reopen only if the prior click closed it.
    if (
      (await page
        .getByRole('button', { name: 'Body', exact: true })
        .getAttribute('aria-expanded')) === 'false'
    )
      await page.getByRole('button', { name: 'Body', exact: true }).click();
    await expect(page.getByText('checkout.started', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /operation.warning/ }).click();
    await expect(
      page.getByText('Invalid JSON. Original payload is preserved below.', { exact: true })
    ).toBeVisible();
    await page
      .getByTestId('details')
      .getByRole('radio', { name: 'List view', exact: true })
      .click();
    await expect(page.getByRole('table', { name: 'Captured event list' })).toBeVisible();
    await page.getByRole('button', { name: 'JSON', exact: true }).first().click();
    await expect(page.getByRole('button', { name: 'RAW', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Sort by ID', exact: true }).press('Enter');
    await expect(page.getByRole('columnheader', { name: 'Sort by ID' })).toHaveAttribute(
      'aria-sort',
      'ascending'
    );
    await page.getByRole('radio', { name: 'Source view', exact: true }).click();
    await expect(page.getByText('event: checkout.started', { exact: false })).toBeVisible();
  });
  await check('MCP over SSE exposes tool details and transport frames together', async () => {
    await page.getByRole('button', { name: 'Inspect POST /mcp/stream' }).click();
    await page.getByRole('tab', { name: 'MCP', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Structured content', exact: true })).toBeVisible();
    await page.getByRole('tab', { name: 'Response', exact: true }).click();
    await expect(page.getByText('1 captured event', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'View trace', exact: true })).toBeVisible();
  });
  await check('Trace workspace preserves history selection on return', async () => {
    await page.getByRole('button', { name: 'Previous page', exact: true }).click();
    await page.getByRole('button', { name: 'Inspect POST /mcp/tools/call' }).click();
    await page.getByRole('button', { name: 'View trace', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Trace timeline', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Trace step 1: initialize' }).click();
    await expect(page.getByRole('heading', { name: 'initialize', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Back to request history', exact: true }).click();
    await expect(page.getByRole('heading', { name: '/mcp/tools/call', exact: true })).toBeVisible();
  });
  await check('Summary collapse, size popover and keyboard resizing', async () => {
    await page.getByRole('button', { name: 'Size breakdown', exact: true }).click();
    await expect(page.getByText('Request headers', { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Collapse request details', exact: true }).click();
    await expect(page.getByText('Received 20 Nov 2026, 13:58:00', { exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Expand request details', exact: true }).click();
    const separator = page.getByRole('separator', { name: 'Resize operations panel' });
    await separator.focus();
    const old = await page
      .getByTestId('operations-pane')
      .evaluate((el) => el.getBoundingClientRect().width);
    await page.keyboard.press('ArrowRight');
    const next = await page
      .getByTestId('operations-pane')
      .evaluate((el) => el.getBoundingClientRect().width);
    expect(next).toBeGreaterThan(old);
    await separator.dblclick();
    expect(Number(await separator.getAttribute('aria-valuenow'))).toBeCloseTo(33, 1);
  });
  await check('Pointer drag and double-click reset resize the panel', async () => {
    const pane = page.getByTestId('operations-pane');
    const separator = page.getByRole('separator', { name: 'Resize operations panel' });
    const old = await pane.evaluate((el) => el.getBoundingClientRect().width);
    const box = await separator.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + 100);
    await page.mouse.down();
    await page.mouse.move(box.x + 72, box.y + 100, { steps: 6 });
    await page.mouse.up();
    expect(await pane.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(old);
    await separator.dblclick();
    expect(await pane.evaluate((el) => el.getBoundingClientRect().width)).toBeLessThan(old + 20);
    expect(Number(await separator.getAttribute('aria-valuenow'))).toBeCloseTo(33, 1);
  });
  await check('Local replay, per-row deletion and scoped confirmation', async () => {
    await page.getByRole('button', { name: 'Replay request', exact: true }).click();
    await expect(page.getByText('Replay simulated', { exact: true })).toBeVisible();
    await page
      .locator('.operations-table tbody tr')
      .filter({
        has: page.getByRole('button', { name: 'Inspect POST /webhooks/payments', exact: true })
      })
      .hover();
    await page.getByRole('button', { name: 'Delete POST /webhooks/payments', exact: true }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.getByRole('button', { name: 'Delete all operations', exact: true }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await page.getByRole('button', { name: 'Confirm deletion', exact: true }).click();
    await expect(page.getByText('No operations yet', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Sync operations', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Inspect POST /mcp/tools/call' })).toBeVisible();
  });
  await check('Filtered deletion preserves other operations', async () => {
    await page.getByPlaceholder('Search requests').fill('/v2/stock');
    await page.getByRole('button', { name: 'Delete filtered operations', exact: true }).click();
    await expect(page.getByText('Delete filtered operations?', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Confirm deletion', exact: true }).click();
    await expect(page.getByText('No matching operations', { exact: true })).toBeVisible();
    await page.getByPlaceholder('Search requests').fill('');
    await expect(page.getByRole('button', { name: 'Inspect POST /mcp/tools/call' })).toBeVisible();
    await page.getByRole('button', { name: 'Sync operations', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Inspect GET /v2/stock' })).toBeVisible();
  });
  await check('Capture export and import round trip locally', async () => {
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export capture', exact: true }).click();
    const download = await pending;
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const items = JSON.parse(Buffer.concat(chunks).toString());
    expect(items.length).toBe(8);
    await page.getByLabel('Import capture file').setInputFiles({
      name: 'capture.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(items.slice(0, 2)))
    });
    await expect(page.getByText('Capture imported', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Inspect GET /v2/stock' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Sync operations', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Inspect GET /v2/stock' })).toBeVisible();
  });
  await check('Responsive list/detail and theme switch', async () => {
    await page.setViewportSize({ width: 760, height: 900 });
    await page.getByRole('button', { name: 'Inspect POST /mcp/tools/call' }).click();
    await expect(
      page.getByRole('button', { name: 'Back to operations', exact: true })
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
    await page.getByRole('button', { name: 'Back to operations', exact: true }).click();
    await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
    await expect(page.locator('.inspectr-prototype[data-theme="dark"]')).toBeVisible();
    await page.setViewportSize({ width: 430, height: 932 });
    await page.getByRole('button', { name: 'Inspect POST /mcp/tools/call' }).click();
    for (const control of [
      page.getByRole('button', { name: 'Collapse request details', exact: true }),
      page.getByRole('link', { name: 'Settings', exact: true })
    ]) {
      const box = await control.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(430);
    }
  });
  expect(errors).toEqual([]);
  mkdirSync('qa', { recursive: true });
  writeFileSync(
    'qa/interaction-results.json',
    JSON.stringify({ passed: results, errors }, null, 2)
  );
} finally {
  await browser.close();
}
