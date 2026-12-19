import React from 'react';
import AnalyticsSnapshots from '../src/components/analytics/AnalyticsSnapshots.jsx';

const snapshot = {
  id: 'monthly-usage',
  name: 'Monthly API usage',
  created_at: '2026-12-01T10:00:00Z',
  run_id: 'run-1',
  tables: {
    usage: {
      fields: [
        { name: 'path', type: 'string' },
        { name: 'requests', type: 'number', unit: 'requests' }
      ],
      row_count: 2,
      coverage: 'unknown'
    }
  },
  provenance: { source_kind: 'dataset', source_revision: 1 }
};

export default { title: 'Analytics/Snapshots', component: AnalyticsSnapshots };
export const Detail = {
  args: {
    selectedId: snapshot.id,
    onSelect: () => {},
    client: {
      analytics: {
        listSnapshots: async () => [snapshot],
        getSnapshot: async () => snapshot,
        snapshotUsage: async () => [],
        querySnapshot: async () => ({
          result: {
            fields: snapshot.tables.usage.fields,
            rows: [
              ['/orders', 42],
              ['/users', 18]
            ]
          },
          truncated: false
        })
      }
    }
  }
};
