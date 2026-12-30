import React, { useState } from 'react';
import { within } from '@testing-library/dom';
import AnalyticsSnapshots from '../src/components/analytics/AnalyticsSnapshots.jsx';

const snapshot = {
  id: 'monthly-usage',
  name: 'Monthly API usage',
  created_at: '2026-12-01T10:00:00Z',
  run_id: 'run-1',
  pinned: true,
  tables: {
    usage: {
      fields: [
        { name: 'path', type: 'string' },
        { name: 'requests', type: 'number', unit: 'requests' }
      ],
      row_count: 2,
      coverage: 'unknown'
    },
    errors: {
      fields: [
        { name: 'path', type: 'string' },
        { name: 'errors', type: 'number' }
      ],
      row_count: 1,
      coverage: 'partial'
    }
  },
  provenance: { source_kind: 'pipeline', source_revision: 1 }
};
const snapshots = [
  snapshot,
  {
    ...snapshot,
    id: 'previous-usage',
    name: 'Previous month usage',
    created_at: '2026-11-01T10:00:00Z'
  }
];

let pinned = true;
const client = {
  analytics: {
    listSnapshots: async () => snapshots,
    getSnapshot: async (id) => ({ ...snapshots.find((item) => item.id === id), pinned: id === snapshot.id && pinned }),
    setSnapshotPinned: async (_, value) => { pinned = value; },
    snapshotUsage: async () => [{ dashboard_id: 'monthly', name: 'Monthly API overview' }],
    querySnapshot: async (_, { table }) => ({
      result: {
        fields: snapshot.tables[table].fields,
        rows:
          table === 'usage'
            ? [
                ['/orders', 42],
                ['/users', 18]
              ]
            : [['/orders', 3]]
      },
      truncated: false
    })
  }
};

function InteractiveSnapshots({ selectedId: initialId, storyClient = client }) {
  const [selectedId, setSelectedId] = useState(initialId);
  return (
    <AnalyticsSnapshots client={storyClient} selectedId={selectedId} onSelect={setSelectedId} />
  );
}

export default { title: 'Analytics/Snapshots', component: AnalyticsSnapshots };
export const Detail = {
  render: () => <InteractiveSnapshots selectedId={snapshot.id} />
};
export const SingleTable = {
  render: () => (
    <InteractiveSnapshots
      selectedId={snapshot.id}
      storyClient={{
        analytics: {
          ...client.analytics,
          getSnapshot: async () => ({ ...snapshot, tables: { usage: snapshot.tables.usage } })
        }
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('heading', { name: 'Output tables' });
    await canvas.findByRole('heading', { name: 'Table schema' });
  }
};
export const ViewMode = {
  render: Detail.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('table', { name: 'Result spreadsheet' });
  }
};
export const QueryMode = {
  render: Detail.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', { name: 'Query', exact: true })).click();
    await canvas.findByRole('region', { name: 'Query snapshot' });
  }
};
export const Library = {
  render: () => <InteractiveSnapshots />
};

export const PinnedSnapshot = { render: Detail.render };
