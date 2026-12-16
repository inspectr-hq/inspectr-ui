import { expect } from '@playwright/test';
import { launchBrowser } from './browser.mjs';
import { useOfflineAssets } from './offline.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const baseUrl = process.env.STORYBOOK_URL || 'http://127.0.0.1:6106';
const storyUrl = (id) => `${baseUrl}/iframe.html?id=${id}&viewMode=story`;
const browser = await launchBrowser();
const output = process.env.REGRESSION_OUTPUT || 'artifacts/regression';
let page;
try {
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const runtimeErrors = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  await useOfflineAssets(page.context(), baseUrl, runtimeErrors);
  const insightsHookErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && message.text().includes('Expected static flag was missing')) {
      insightsHookErrors.push(message.text());
    }
  });
  await page.goto(
    `${baseUrl}/iframe.html?id=apps-rules-rulesapp--populated-workspace&viewMode=story`
  );
  const addRule = page.getByRole('button', { name: 'Add rule', exact: true });
  await addRule.click();
  const ruleDialog = page.getByRole('dialog', { name: 'Create rule', exact: true });
  await expect(ruleDialog).toBeVisible();
  await ruleDialog.getByRole('button', { name: 'Save rule', exact: true }).click();
  await expect(ruleDialog.getByRole('alert')).toContainText('Rule name is required.');
  await expect(ruleDialog.getByRole('alert')).toBeFocused();
  await ruleDialog.getByRole('button', { name: 'Close builder dialog' }).press('Escape');
  await expect(ruleDialog).toHaveCount(0);
  await expect(addRule).toBeFocused();
  await page.getByRole('button', { name: /^Escalate high-value card payments/ }).click();
  await page.getByRole('button', { name: 'Edit rule', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit rule', exact: true });
  await expect(editor.getByRole('combobox', { name: 'Event trigger', exact: true })).toHaveCount(1);
  await editor
    .getByRole('textbox', { name: 'Rule name', exact: true })
    .fill('Reviewed payment threshold');
  await editor.getByRole('button', { name: 'Move condition 1 down' }).click();
  await expect(
    editor.getByRole('combobox', { name: 'JSON path for condition 1', exact: true })
  ).toHaveValue('operation.amount');
  await editor.getByRole('button', { name: 'Update rule', exact: true }).click();
  await expect(editor).toHaveCount(0);
  await expect(page.getByText('Reviewed payment threshold', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit rule', exact: true }).click();
  await expect(editor.getByRole('textbox', { name: 'Rule name', exact: true })).toHaveValue(
    'Reviewed payment threshold'
  );
  await expect(
    editor.getByRole('combobox', { name: 'JSON path for condition 1', exact: true })
  ).toHaveValue('operation.amount');
  await editor.getByRole('textbox', { name: 'Rule name', exact: true }).fill('Discard this draft');
  await editor.getByRole('button', { name: 'Cancel edit', exact: true }).click();
  await expect(page.getByText('Discard this draft', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Duplicate rule', exact: true }).click();
  await expect(ruleDialog.getByRole('textbox', { name: 'Rule name', exact: true })).toHaveValue(
    'Copy of Reviewed payment threshold'
  );
  await expect(
    ruleDialog.getByRole('switch', { name: 'Rule is active', exact: true })
  ).not.toBeChecked();
  await ruleDialog.getByRole('button', { name: 'Close builder dialog' }).click();
  await page.getByRole('button', { name: 'Start from template', exact: true }).click();
  const templates = page.getByRole('dialog', { name: 'Start from a template', exact: true });
  await expect(
    templates.getByRole('navigation', { name: 'Template groups' }).getByRole('button')
  ).toHaveCount(8);
  await expect(
    templates.getByRole('article', { name: 'Server errors', exact: true })
  ).toBeVisible();
  const serverTemplate = templates.getByRole('article', { name: 'Server errors', exact: true });
  const summary = serverTemplate.getByLabel('Template summary');
  await expect(summary).toContainText('operation.received');
  await expect(summary.getByText('1', { exact: true })).toBeVisible();
  const showDetails = serverTemplate.getByRole('button', { name: 'Show details' });
  await expect(showDetails).toHaveAttribute('aria-expanded', 'false');
  await showDetails.click();
  await expect(
    templates.getByRole('region', { name: 'Rule details: Server errors' })
  ).toBeVisible();
  await expect(
    templates
      .getByRole('article', { name: 'Unauthorized requests', exact: true })
      .getByRole('button', { name: 'Show details' })
  ).toHaveAttribute('aria-expanded', 'false');
  await serverTemplate.getByRole('button', { name: 'Hide details' }).click();

  const scrollState = () =>
    templates.evaluate((dialog) => ({
      groups: dialog.querySelector('.rule-template-groups').scrollTop,
      list: dialog.querySelector('.rule-template-scroll').scrollTop,
      body: dialog.querySelector('.configuration-dialog-content').scrollTop,
      search: dialog.querySelector('input[type="search"]').getBoundingClientRect().top
    }));
  const waitForScroll = async (axis) => {
    let previous = -1;
    // PageDown scrolls over several frames; compare the final positions of each pane.
    await expect
      .poll(
        async () => {
          const current = (await scrollState())[axis];
          const settled = current > 0 && current === previous;
          previous = current;
          return settled;
        },
        { intervals: [100, 100, 100] }
      )
      .toBe(true);
  };
  const beforeScroll = await scrollState();
  await templates.getByRole('region', { name: 'Template list', exact: true }).press('PageDown');
  await waitForScroll('list');
  const afterListScroll = await scrollState();
  expect(afterListScroll.groups).toBe(beforeScroll.groups);
  expect(afterListScroll.search).toBe(beforeScroll.search);
  expect(afterListScroll.body).toBe(0);
  await templates.getByRole('button', { name: /^Traffic monitoring/ }).press('PageDown');
  await waitForScroll('groups');
  const afterGroupScroll = await scrollState();
  expect(afterGroupScroll.list).toBe(afterListScroll.list);
  expect(afterGroupScroll.search).toBe(beforeScroll.search);
  expect(afterGroupScroll.body).toBe(0);
  await templates.getByRole('button', { name: /^Fraud detection/ }).click();
  await expect.poll(async () => (await scrollState()).list).toBe(0);
  await templates.getByRole('searchbox', { name: 'Search templates' }).fill('High value');
  await templates.getByRole('button', { name: 'Use template', exact: true }).click();
  await expect(ruleDialog.getByRole('textbox', { name: 'Rule name', exact: true })).toHaveValue(
    'High value payments'
  );
  await ruleDialog.getByRole('button', { name: 'Close builder dialog' }).click();
  await page.getByRole('button', { name: 'Import rule', exact: true }).click();
  const importDialog = page.getByRole('dialog', { name: 'Import rules', exact: true });
  await importDialog
    .getByRole('textbox', { name: 'Or paste YAML', exact: true })
    .fill('name: Imported rule\nevent: operation.received');
  await importDialog.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(ruleDialog.getByRole('textbox', { name: 'Rule name', exact: true })).toHaveValue(
    'Escalate high-value card payments'
  );
  await ruleDialog.getByRole('button', { name: 'Close builder dialog' }).click();
  const reviewedRule = page.getByRole('button', { name: /^Reviewed payment threshold/ });
  if ((await reviewedRule.getAttribute('aria-expanded')) === 'false') await reviewedRule.click();
  await page.getByRole('button', { name: 'Export rule', exact: true }).click();
  const exportDialog = page.getByRole('dialog', { name: 'Export rules', exact: true });
  const yamlDownload = page.waitForEvent('download');
  await exportDialog.getByRole('button', { name: 'Download rules.yaml', exact: true }).click();
  expect((await yamlDownload).suggestedFilename()).toBe('rules.yaml');
  await expect(exportDialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Apply to history', exact: true }).click();
  const historyDialog = page.getByRole('dialog', { name: /Apply.*to history/ });
  await historyDialog.getByRole('button', { name: 'Show filters', exact: true }).click();
  await historyDialog
    .getByRole('textbox', { name: 'Path contains', exact: true })
    .fill('/payments');
  await historyDialog.getByRole('button', { name: 'Preview matches', exact: true }).click();
  await expect(historyDialog.getByRole('region', { name: 'Preview summary' })).toContainText(
    'Matched42'
  );
  await expect(historyDialog.getByRole('region', { name: 'Preview summary' })).toContainText(
    'Updated0'
  );
  await historyDialog.getByRole('button', { name: 'Apply now', exact: true }).click();
  await expect(historyDialog.getByRole('region', { name: 'Apply results' })).toContainText(
    'Updated19'
  );
  await historyDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.goto(
    `${baseUrl}/iframe.html?id=apps-tracing-tracingapp--mcp-operations&viewMode=story`
  );
  await expect(page.getByText('Trace timeline', { exact: true })).toBeVisible();
  await expect(page.getByText('3 operations', { exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Tool call', exact: true })).toBeVisible();
  await expect(page.getByText('lookup_inventory').first()).toBeVisible();
  await expect(page.getByText('linen-shirt', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Raw', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Request', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true'
  );
  await page.getByRole('button', { name: 'Request', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Response', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true'
  );
  await expect(page.getByRole('region', { name: 'Response body', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /^POST \/mcp .* initialize / }).click();
  await expect(page.getByRole('tab', { name: 'Session', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await page.getByRole('button', { name: /^POST \/mcp .* tools\/list / }).click();
  await expect(page.getByRole('tab', { name: 'Tools list', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await expect(
    page.getByRole('table', { name: 'lookup_inventory input schema', exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: /^POST \/mcp .* lookup_inventory / }).click();
  await expect(page.getByRole('tab', { name: 'Tool call', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await expect(
    page.getByRole('button', { name: 'Copy Structured content', exact: true })
  ).toBeVisible();

  await page.goto(storyUrl('components-settings-settingsconnector--lifecycle-states'));
  await expect(page.getByText('Pending', { exact: true })).toBeVisible();
  await expect(page.getByText('Ready', { exact: true })).toBeVisible();
  await expect(page.getByText('Disconnected', { exact: true })).toBeVisible();
  await expect(page.getByText('Disabled', { exact: true })).toHaveCount(2);
  await page.goto(storyUrl('components-settings-settingsconnector--create-flow'));
  await page.getByRole('button', { name: 'Create connector', exact: true }).first().click();
  await page.getByLabel('Name').fill('Storybook alerts');
  await page.getByLabel('Server URL').fill('https://alerts.acme.test/events');
  await page.getByRole('button', { name: 'Create connector', exact: true }).last().click();
  await expect(page.getByText('Storybook alerts', { exact: true })).toBeVisible();
  await page.goto(storyUrl('components-settings-settingsconnector--edit-flow'));
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Server URL').fill('https://checkout-v2.acme.test/events');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(
    page.getByText('https://checkout-v2.acme.test/events', { exact: true })
  ).toBeVisible();
  await page.goto(storyUrl('components-operations-operationdatadialogs--import-ready'));
  await page.locator('input[type="file"]').setInputFiles({
    name: 'operations.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"operations":[]}')
  });
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Import completed');
  await page.goto(storyUrl('components-operations-operationdatadialogs--import-failure'));
  await page.locator('input[type="file"]').setInputFiles({
    name: 'invalid-operations.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{invalid')
  });
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  const failedImportDialog = page.getByRole('dialog', { name: 'Import Operations', exact: true });
  await expect(failedImportDialog).toBeVisible();
  // The fixture records toast callbacks outside the modal, where the modal
  // intentionally hides background content from assistive technology.
  await expect(page.getByRole('status', { includeHidden: true })).toContainText('Import failed');
  await failedImportDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Import failed');
  await page.goto(storyUrl('components-operations-operationdatadialogs--export-operations-ready'));
  const exportDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const exportDownload = await exportDownloadPromise;
  expect(exportDownload.suggestedFilename()).toContain('inspectr_operations_');
  await page.goto(
    storyUrl('components-operations-operationdatadialogs--export-operations-failure')
  );
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Export service unavailable');
  await page.goto(storyUrl('components-operations-operationdatadialogs--export-recording'));
  await expect(page.getByText(/4 operations recorded since/)).toBeVisible();
  await page.getByRole('button', { name: 'Continue recording', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Export recording', exact: true })).toHaveCount(0);
  await page.goto(storyUrl('components-operations-sseframesviewer--representative-stream'));
  await expect(page.getByRole('tab', { name: 'Events', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await page.getByRole('button', { name: /^Inspect event 2: checkout.item_added/ }).click();
  await expect(page.getByRole('region', { name: 'Selected event payload' })).toContainText(
    'evt_01JH_CHECKOUT_002'
  );
  await page.getByRole('tab', { name: 'List', exact: true }).click();
  await page.getByRole('button', { name: 'JSON', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'RAW', exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Sort by ID', exact: true }).press('Enter');
  await expect(page.getByRole('columnheader', { name: 'Sort by ID' })).toHaveAttribute(
    'aria-sort',
    'ascending'
  );
  await page.getByRole('tab', { name: 'Source', exact: true }).click();
  await expect(page.getByText('Reconstructed from captured frames', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Events', exact: true }).click();
  await expect(
    page.getByRole('button', { name: /^Inspect event 2: checkout.item_added/ })
  ).toHaveAttribute('aria-pressed', 'true');
  await page.goto(storyUrl('components-operations-responsecontent--sse-live-stream'));
  await page.getByRole('tab', { name: 'List', exact: true }).click();
  await page.getByRole('button', { name: 'Receive next event' }).click();
  await expect(page.getByRole('tab', { name: 'List', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await expect(page.getByText('2 captured events', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Source', exact: true }).click();
  await page.getByRole('button', { name: 'Receive next event' }).click();
  await expect(page.getByRole('tab', { name: 'Source', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await expect(page.getByText('3 captured events', { exact: true })).toBeVisible();
  await page.goto(storyUrl('components-tracing-tracetimelinefilterpanel--http-and-mcp-filters'));
  await expect(page.getByText('MCP tool', { exact: true })).toBeVisible();
  await expect(page.getByPlaceholder('e.g. /mcp', { exact: true })).toBeVisible();
  await page.goto(`${baseUrl}/iframe.html?id=apps-tracing-tracingapp--large-trace&viewMode=story`);
  await expect(page.getByText('Trace timeline', { exact: true })).toBeVisible();
  await expect(page.getByText('75 operations', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Filters for trace operations', exact: true }).click();
  await page.getByPlaceholder('e.g. /mcp', { exact: true }).fill('/missing-endpoint');
  await expect(page.getByRole('dialog', { name: 'Trace filters' })).toContainText(
    '0 matching operations'
  );
  await page
    .getByRole('dialog', { name: 'Trace filters' })
    .getByRole('button', { name: 'Close' })
    .click();
  await expect(page.getByText(/0 of 75 operations/)).toBeVisible();
  await expect(
    page.getByText('No operations match your search and filters.', { exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Filters 1 for trace operations', exact: true }).click();
  await page.getByRole('switch', { name: 'Keep trace filters on reload' }).click();
  await page.getByRole('button', { name: 'Reset all filters', exact: true }).click();
  await expect(page.getByText('75 operations', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('dialog').getByText('0 active filters', { exact: true })
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: 'Filters for trace operations', exact: true })
  ).toBeFocused();
  await page.goto(
    `${baseUrl}/iframe.html?id=apps-workspace-workspace--large-operations-with-trace&viewMode=story`
  );
  const workspaceOperations = page
    .getByRole('list')
    .filter({ has: page.getByRole('button', { name: /^Delete .*\/v1\/checkouts/ }) });
  await expect(workspaceOperations.locator(':scope > li')).toHaveCount(101);
  await workspaceOperations.locator('li').filter({ hasText: '/v1/checkouts' }).first().click();
  const workspaceTraceLink = page.getByRole('link', { name: /View trace/ });
  await expect(workspaceTraceLink).toHaveAttribute(
    'href',
    '#traces/trace-checkout-batch-01/op-volume-001'
  );
  await workspaceTraceLink.click();
  await expect(page.getByText('Trace timeline', { exact: true })).toBeVisible();
  await expect(page.getByText('Trace trace-checkout-batch-01', { exact: true })).toBeVisible();
  await expect(page.getByText('1 operation', { exact: true })).toBeVisible();
  await page.goto(
    `${baseUrl}/iframe.html?id=apps-inspectr-inspectrembeddedapp--fully-themed&viewMode=story`
  );
  await expect(page.getByRole('tab', { name: 'History', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Settings', exact: true })).toBeVisible();
  const embeddedTheme = await page.locator('.inspectr-embedded-root').evaluate((root) => {
    const style = getComputedStyle(root);
    return {
      background: style.getPropertyValue('--inspectr-surface-background').trim(),
      muted: style.getPropertyValue('--inspectr-surface-muted').trim(),
      border: style.getPropertyValue('--inspectr-border-subtle').trim(),
      primaryText: style.getPropertyValue('--inspectr-text-primary').trim(),
      secondaryText: style.getPropertyValue('--inspectr-text-secondary').trim(),
      accent: style.getPropertyValue('--inspectr-accent-primary').trim(),
      accentContrast: style.getPropertyValue('--inspectr-accent-primary-contrast').trim()
    };
  });
  expect(embeddedTheme).toEqual({
    background: '#111827',
    muted: '#1f2937',
    border: '#374151',
    primaryText: '#f9fafb',
    secondaryText: '#cbd5e1',
    accent: '#7c3aed',
    accentContrast: '#ffffff'
  });
  await page.goto(
    `${baseUrl}/iframe.html?id=components-operations-requestdetailspanel--default-panel&viewMode=story`
  );
  await page.getByRole('button', { name: 'Query Parameters (1)' }).click();
  await expect(page.getByText('search', { exact: true })).toBeVisible();
  await page.goto(
    `${baseUrl}/iframe.html?id=components-mcp-toolcard--tools-list-with-output-schema&viewMode=story`
  );
  const badgePixel = await page
    .getByText('Read-only', { exact: true })
    .first()
    .evaluate((label) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, 1, 1);
      ctx.fillStyle = getComputedStyle(label.parentElement).backgroundColor;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data);
    });
  expect(badgePixel).toEqual([235, 242, 254, 255]);

  await page.goto(storyUrl('apps-workspace-workspace--default'));
  await page.getByRole('tab', { name: 'Metadata', exact: true }).click();
  const guardSection = page.getByRole('button', { name: 'Guard (1)', exact: true });
  await guardSection.click();
  await expect(page.getByRole('table', { name: 'Guard fields' })).toBeHidden();
  await expect(page.getByRole('table', { name: 'Inspectr directives' })).toBeVisible();
  await page.getByRole('button', { name: 'Inspect Guard Token', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(guardSection).toHaveAttribute('aria-expanded', 'true');
  await expect(
    page
      .getByRole('table', { name: 'Guard fields' })
      .getByRole('row')
      .filter({ hasText: 'inspectr-auth-token' })
  ).toHaveAttribute('data-highlighted', 'true');
  await page.getByRole('button', { name: 'Capture context', exact: true }).click();
  await expect(
    page
      .getByRole('region', { name: 'Capture context' })
      .getByText('op-mcp-inventory', { exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Capture context' }).getByText('MCP', { exact: true })
  ).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseUrl}/iframe.html?id=apps-workspace-workspace--default&viewMode=story`);
  await expect(page.getByRole('button', { name: 'Insights' })).toBeVisible();
  const workspaceWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(workspaceWidth).toBeLessThanOrEqual(390);
  await page.getByRole('button', { name: 'connected, connection settings', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Reconnect', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.goto(`${baseUrl}/iframe.html?id=apps-workspace-workspace--empty&viewMode=story`);
  await expect(page.getByText('No operations', { exact: true })).toBeVisible();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/iframe.html?id=apps-workspace-workspace--default&viewMode=story`);
  await page.getByRole('button', { name: 'Insights', exact: true }).click();
  await expect(page.getByText('Insights Explorer', { exact: true })).toBeVisible();
  await expect(page.getByText(/1[,.]?842 operations/, { exact: true })).toBeVisible();
  await expect(page.getByText('/v1/checkouts', { exact: true }).first()).toBeVisible();
  expect(insightsHookErrors).toHaveLength(0);
  await page.getByRole('button', { name: 'Statistics', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Slowest endpoints (P95)', exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Usage', exact: true }).click();
  await expect(page.getByText('Usage Overview', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Error loading metrics: client.service.getMetrics is not a function')
  ).toHaveCount(0);
  await expect(page.getByText('1,842', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Rules', exact: true }).click();
  await expect(page.getByText('Escalate high-value card payments', { exact: true })).toBeVisible();
  await expect(page.getByText('Loading rules…', { exact: true })).toHaveCount(0);
  await expect(page.getByText(/env:\s*production/i)).toBeVisible();

  await page.goto(`${baseUrl}/iframe.html?id=apps-workspace-workspace--default&viewMode=story`);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Mock', exact: true }).click();
  await expect(page.getByText('https://api.acme.test/openapi.json', { exact: true })).toBeVisible();
  await expect(page.getByText('Loading mock info…', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'MCP Server', exact: true }).click();
  await expect(page.getByText('http://localhost:4005/mcp', { exact: true })).toBeVisible();
  await expect(page.getByText('MCP server settings are unavailable.', { exact: true })).toHaveCount(
    0
  );
  await page.getByRole('button', { name: 'Authentication Guard', exact: true }).click();
  await expect(page.getByText('Enabled', { exact: true })).toBeVisible();

  await page.goto(
    `${baseUrl}/iframe.html?id=apps-settings-authenticationguard--enabled&viewMode=story`
  );
  await expect(page.getByText('Enabled', { exact: true })).toBeVisible();
  await page.goto(
    `${baseUrl}/iframe.html?id=apps-settings-authenticationguard--disabled&viewMode=story`
  );
  await expect(page.getByText('Disabled', { exact: true })).toBeVisible();
  await page.goto(
    `${baseUrl}/iframe.html?id=apps-settings-authenticationguard--fetch-error&viewMode=story`
  );
  await expect(page.getByText('Authentication service unavailable', { exact: true })).toBeVisible();
  await page.goto(storyUrl('apps-settings-settingsapp--default'));
  await expect(page.getByRole('navigation', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'General', exact: true })).toHaveAttribute(
    'aria-current',
    'page'
  );
  await page
    .getByRole('textbox', { name: 'API endpoint', exact: true })
    .fill('http://localhost:4567/api///');
  await page.getByRole('button', { name: 'Save API Endpoint', exact: true }).click();
  await expect(
    page.getByRole('region', { name: 'API Endpoint', exact: true }).getByRole('status')
  ).toContainText('Endpoint saved and reachable.');
  await expect(page.getByText('7d', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'MCP Server', exact: true }).click();
  const publicMcpToggle = page.getByRole('switch', {
    name: 'Toggle public MCP access',
    exact: true
  });
  await publicMcpToggle.click();
  await expect(publicMcpToggle).toBeChecked();
  await expect(publicMcpToggle).toBeEnabled();
  await expect(page.getByText('http://localhost:4005/mcp', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Feature Previews', exact: true }).click();
  const postmanPreview = page.getByRole('switch', {
    name: 'Export as Postman Collection',
    exact: true
  });
  const previewWasEnabled = await postmanPreview.isChecked();
  await postmanPreview.focus();
  await page.keyboard.press('Space');
  await expect(postmanPreview).toBeChecked({ checked: !previewWasEnabled });
  await page.reload();
  await page.getByRole('button', { name: 'Feature Previews', exact: true }).click();
  await expect(postmanPreview).toBeChecked({ checked: !previewWasEnabled });
  await postmanPreview.setChecked(previewWasEnabled);
  await page.goto(storyUrl('apps-settings-settingsapp--mock-error'));
  await expect(page.getByRole('alert')).toContainText('Inspectr service unavailable');
  await expect(page.getByText('Loading mock info…')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
  await page.goto(storyUrl('apps-settings-settingsapp--guard-save-error'));
  const guardToggle = page.getByRole('switch', {
    name: 'Toggle Authentication Guard',
    exact: true
  });
  await expect(guardToggle).toBeChecked();
  await guardToggle.click();
  await expect(page.getByRole('alert')).toContainText('Authentication update failed');
  await expect(guardToggle).toBeChecked();
  await page.getByRole('button', { name: 'Configure Authentication', exact: true }).click();
  const authDialog = page.getByRole('dialog', {
    name: 'Authentication Guard Settings',
    exact: true
  });
  await authDialog.getByRole('textbox', { name: 'Secret', exact: true }).fill('draft-secret');
  await authDialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(authDialog.getByRole('alert')).toContainText('Authentication update failed');
  await expect(authDialog.getByRole('textbox', { name: 'Secret', exact: true })).toHaveValue(
    'draft-secret'
  );
  await authDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Configure Authentication', exact: true })
  ).toBeFocused();
  await page.goto(storyUrl('apps-settings-settingsapp--expose'));
  const exposeChannel = page.getByRole('textbox', { name: 'Channel', exact: true });
  await exposeChannel.fill('review-channel');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Save changes', exact: true })).toBeDisabled();
  await page.getByRole('switch', { name: 'Toggle expose', exact: true }).click();
  await page.getByRole('button', { name: 'Enable expose', exact: true }).click();
  await expect(page.getByText('Enabled', { exact: true })).toBeVisible();
  await expect(page.getByText('https://acme-staging.inspectr.test', { exact: true })).toBeVisible();
  await page.goto(storyUrl('components-settings-settingsconnector--lifecycle-states'));
  const checkout = page.getByRole('article', { name: 'Checkout events', exact: true });
  await checkout.getByRole('button', { name: 'Details', exact: true }).click();
  await checkout.getByRole('button', { name: 'Actions', exact: true }).click();
  await expect(
    checkout.getByRole('table', { name: 'Send event notification parameters' })
  ).toContainText('operation_id');
  await checkout.getByRole('button', { name: 'Delete connector', exact: true }).click();
  const deleteConnector = page.getByRole('dialog', { name: 'Delete connector?', exact: true });
  await deleteConnector.getByRole('button', { name: 'Cancel', exact: true }).press('Escape');
  await expect(deleteConnector).toHaveCount(0);
  await expect(
    checkout.getByRole('button', { name: 'Delete connector', exact: true })
  ).toBeFocused();
  await page.goto(storyUrl('components-dialogs-dialogmocklaunch--proxy-mode'));
  await expect(page.getByRole('dialog', { name: 'Configure Inspectr Mock' })).toBeVisible();
  await expect(page.getByText(/currently running in proxy mode/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm', exact: true })).toHaveCount(0);
  expect(runtimeErrors).toEqual([]);
  console.log(
    'Connector, import/export, SSE, trace filters, tracing, MCP, Workspace, theme, and settings checks passed'
  );
  await mkdir(output, { recursive: true });
  await writeFile(
    `${output}/existing-interactions.json`,
    JSON.stringify({ passed: true, runtimeErrors }, null, 2)
  );
} catch (error) {
  await mkdir(output, { recursive: true });
  if (page)
    await page.screenshot({ path: `${output}/existing-interactions-failed.png`, fullPage: true });
  await writeFile(
    `${output}/existing-interactions.json`,
    JSON.stringify({ passed: false, error: error.message }, null, 2)
  );
  throw error;
} finally {
  await browser.close();
}
