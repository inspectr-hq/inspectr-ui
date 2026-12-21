import React, { useState } from 'react';
import AnalyticsPipelines from '../src/components/analytics/AnalyticsPipelines.jsx';

const pipeline = {
  id: 'monthly',
  name: 'Monthly API usage',
  revision: 1,
  parameters: { month: { type: 'month', default: 'last_calendar_month' } },
  steps: [
    { id: 'usage', type: 'dataset', dataset_id: 'usage', parameters: { month: '$params.month' } },
    { id: 'errors', type: 'dataset', dataset_id: 'errors', parameters: { month: '$params.month' } },
    {
      id: 'totals',
      type: 'sql',
      dialect: 'sqlite',
      inputs: { usage: 'usage', errors: 'errors' },
      query:
        'SELECT usage.requests, COALESCE(errors.errors, 0) AS errors FROM usage LEFT JOIN errors ON usage.path = errors.path'
    }
  ],
  outputs: [{ step: 'totals', name: 'totals' }]
};
const run = {
  id: 'run-1',
  status: 'succeeded',
  snapshot_id: 'snapshot-1',
  steps: [
    { id: 'usage', status: 'succeeded', preview: { fields: [{ name: 'requests' }], rows: [[42]] } }
  ]
};
export default { title: 'Analytics/Pipelines', component: AnalyticsPipelines };
export const Editor = {
  render: (args) => <InteractivePipeline {...args} />,
  args: {
    selectedId: pipeline.id,
    onSelect: () => {},
    client: {
      analytics: {
        listPipelines: async () => [pipeline],
        list: async () => [
          {
            id: 'usage',
            name: 'API usage',
            definition: { kind: 'sql' },
            fields: [
              { name: 'path', type: 'string' },
              { name: 'requests', type: 'number', unit: 'requests' }
            ]
          },
          {
            id: 'errors',
            name: 'HTTP errors',
            definition: { kind: 'sql' },
            fields: [
              { name: 'path', type: 'string' },
              { name: 'errors', type: 'number', unit: 'requests' }
            ]
          }
        ],
        previewSaved: async (id) => ({
          result: {
            fields: [
              { name: 'path', type: 'string' },
              { name: id === 'usage' ? 'requests' : 'errors', type: 'number' }
            ],
            rows: [
              ['/orders', id === 'usage' ? 420 : 8],
              ['/checkout', id === 'usage' ? 140 : 12]
            ]
          }
        }),
        getPipeline: async () => pipeline,
        listRuns: async () => [run],
        getRun: async () => run,
        validatePipeline: async () => ({ valid: true }),
        previewPipeline: async (_definition, stepId) => ({
          run_id: 'preview-42',
          status: 'succeeded',
          row_count: 2,
          step: {
            id: stepId,
            status: 'succeeded',
            preview: {
              fields: [{ name: 'requests', type: 'number' }],
              rows: [[42], [58]]
            }
          }
        }),
        runPipeline: async () => run
      }
    }
  }
};

function InteractivePipeline({ selectedId: initialId, ...args }) {
  const [selectedId, setSelectedId] = useState(initialId);
  return <AnalyticsPipelines {...args} selectedId={selectedId} onSelect={setSelectedId} />;
}

export const Library = {
  args: { ...Editor.args, selectedId: undefined },
  render: (args) => <InteractivePipeline {...args} />
};
