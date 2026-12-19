import React from 'react';
import AnalyticsPipelines from '../src/components/analytics/AnalyticsPipelines.jsx';

const pipeline = {
  id: 'monthly',
  name: 'Monthly API usage',
  revision: 1,
  parameters: { month: { type: 'month', default: 'last_calendar_month' } },
  steps: [
    { id: 'usage', type: 'dataset', dataset_id: 'usage', parameters: { month: '$params.month' } },
    {
      id: 'totals',
      type: 'sql',
      dialect: 'sqlite',
      inputs: { usage: 'usage' },
      query: 'SELECT sum(requests) AS requests FROM usage'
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
  args: {
    selectedId: pipeline.id,
    onSelect: () => {},
    client: {
      analytics: {
        listPipelines: async () => [pipeline],
        list: async () => [{ id: 'usage', name: 'API usage' }],
        getPipeline: async () => pipeline,
        listRuns: async () => [run],
        getRun: async () => run,
        validatePipeline: async () => ({ valid: true }),
        runPipeline: async () => run
      }
    }
  }
};
