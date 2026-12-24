import React from 'react';
import { within } from '@testing-library/dom';
import { AnalyticsDatasets } from '../src/components/analytics/AnalyticsApp.jsx';

const dataset = {
  id: 'api-usage',
  name: 'API usage',
  revision: 1,
  definition: { kind: 'statistics', provider: 'statistics.overview', source_parameters: {} },
  parameters: {},
  fields: [{ name: 'total_requests', type: 'number', unit: 'requests', nullable: true }]
};

// Storybook runs without a proxy. Mirror analytics_discover for the SQL editor.
const operationMetadata = [
  { name: 'operation_id', type: 'string' },
  { name: 'timestamp', type: 'string' },
  { name: 'method', type: 'string' },
  { name: 'path', type: 'string' },
  { name: 'status', type: 'number', nullable: true },
  { name: 'duration_ms', type: 'number', unit: 'ms', nullable: true },
  { name: 'mcp_method', type: 'string', nullable: true },
  { name: 'mcp_name', type: 'string', nullable: true },
  { name: 'mcp_tool_name', type: 'string', nullable: true },
  { name: 'operation_category', type: 'string', nullable: true },
  { name: 'protocol', type: 'string', nullable: true },
  { name: 'trace_id', type: 'string', nullable: true },
  { name: 'trace_source', type: 'string', nullable: true },
  { name: 'correlation_id', type: 'string', nullable: true },
  { name: 'request_size_bytes', type: 'number', unit: 'bytes', nullable: true },
  { name: 'response_size_bytes', type: 'number', unit: 'bytes', nullable: true },
  { name: 'request_tokens', type: 'number', unit: 'tokens', nullable: true },
  { name: 'response_tokens', type: 'number', unit: 'tokens', nullable: true },
  { name: 'total_tokens', type: 'number', unit: 'tokens', nullable: true },
  { name: 'capture_source', type: 'string', nullable: true }
];

const datasets = [
  dataset,
  {
    id: 'endpoint-performance',
    name: 'Endpoint performance',
    revision: 3,
    definition: {
      kind: 'sql',
      dialect: 'sqlite',
      sql: 'SELECT path,\n       COUNT(*) AS requests\nFROM operation_metadata\nGROUP BY path'
    },
    parameters: {},
    fields: [
      { name: 'path', type: 'string' },
      { name: 'requests', type: 'number' }
    ]
  },
  {
    id: 'request-trends',
    name: 'Request trends',
    revision: 2,
    definition: {
      kind: 'statistics',
      provider: 'statistics.buckets',
      source_parameters: { interval: 'day' }
    },
    parameters: {},
    fields: [
      { name: 'timestamp', type: 'string' },
      { name: 'requests', type: 'number' }
    ]
  }
];

export default {
  title: 'Analytics/Datasets',
  component: AnalyticsDatasets
};

export const Saved = {
  args: {
    client: {
      analytics: {
        discover: async () => ({
          sql_enabled: true,
          operation_metadata: operationMetadata
        }),
        list: async () => datasets,
        usage: async () => [{ dashboard_id: 'monthly', name: 'Monthly API Usage' }],
        preview: async (request) => ({
          result:
            request.definition.kind === 'sql'
              ? {
                  fields: datasets[1].fields,
                  rows: [
                    ['/api/orders', 76],
                    ['/api/users', 44]
                  ]
                }
              : { fields: dataset.fields, rows: [[120]] },
          truncated: false
        })
      }
    }
  }
};

export const DuplicateDataset = {
  args: Saved.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: 'Endpoint performance' }).click();
    (await canvas.findByRole('button', { name: 'Duplicate dataset' })).click();
    await canvas.findByText('Dataset copy · Save to create a new dataset');
  }
};

export const SourceSettings = {
  args: Saved.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: 'New dataset' }).click();
    (await canvas.findByRole('radio', { name: /Ranked requests/ })).click();
    await canvas.findByLabelText('Dimension');
  }
};

export const Detail = {
  args: Saved.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const datasetCard = await canvas.findByRole('button', { name: 'Endpoint performance' });
    datasetCard.click();
    (await canvas.findByRole('button', { name: 'Edit definition' })).click();
    const run = await canvas.findByRole('button', { name: 'Run preview' });
    run.click();
    await canvas.findByText('/api/orders');
  }
};

export const ResultView = {
  args: Saved.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', { name: 'Endpoint performance' })).click();
    await canvas.findByRole('table', { name: 'Result spreadsheet' });
  }
};

export const EditMode = {
  args: Saved.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', { name: 'Endpoint performance' })).click();
    (await canvas.findByRole('button', { name: 'Edit definition' })).click();
    await canvas.findByText('Query configuration');
    await canvas.findByRole('button', { name: 'Insert column name mcp_tool_name' });
    await canvas.findByRole('button', { name: 'Insert column name total_tokens' });
    const sidebar = within(canvas.getByRole('complementary', { name: 'Dataset settings' }));
    await sidebar.findByRole('link', { name: /Monthly API Usage/ });
  }
};

export const Messages = {
  args: Saved.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', { name: 'Endpoint performance' })).click();
    (await canvas.findByRole('button', { name: 'Edit definition' })).click();
    (await canvas.findByRole('button', { name: 'Run preview' })).click();
    await canvas.findByText('/api/orders');
    canvas.getByRole('tab', { name: 'Messages' }).click();
  }
};
