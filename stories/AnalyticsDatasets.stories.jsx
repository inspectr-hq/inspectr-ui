import React from 'react';
import { AnalyticsDatasets } from '../src/components/analytics/AnalyticsApp.jsx';

const dataset = {
  id: 'api-usage',
  name: 'API usage',
  revision: 1,
  definition: { kind: 'statistics', provider: 'statistics.overview', source_parameters: {} },
  parameters: {},
  fields: [{ name: 'total_requests', type: 'number', unit: 'requests', nullable: true }]
};

export default {
  title: 'Analytics/Datasets',
  component: AnalyticsDatasets
};

export const Saved = {
  args: {
    client: {
      analytics: {
        list: async () => [dataset],
        usage: async () => [{ dashboard_id: 'monthly', name: 'Monthly API Usage' }],
        preview: async () => ({
          result: { fields: dataset.fields, rows: [[120]] },
          truncated: false
        })
      }
    }
  }
};
