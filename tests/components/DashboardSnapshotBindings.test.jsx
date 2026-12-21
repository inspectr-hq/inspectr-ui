import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import InspectrDashboardRenderer from '../../src/components/dashboards/builder/InspectrDashboardRenderer.jsx';

describe('Dashboard snapshot bindings', () => {
  it('marks only snapshot tiles in view mode', () => {
    const definition = {
      schema_version: 1,
      datasets: {
        frozen: {
          source: { type: 'snapshot', parameters: { snapshot_id: 's1', output: 'usage' } }
        },
        live: { source: { type: 'dataset', parameters: { dataset_id: 'd1' } } }
      },
      sections: [
        {
          id: 's',
          title: 'Usage',
          columns: 2,
          tiles: [
            {
              id: 'a',
              title: 'Frozen usage',
              type: 'metric',
              dataset: 'frozen',
              bindings: { value: 'requests' }
            },
            {
              id: 'b',
              title: 'Live usage',
              type: 'metric',
              dataset: 'live',
              bindings: { value: 'requests' }
            }
          ]
        }
      ]
    };
    const snapshots = {
      s1: {
        tables: { usage: { window: { from: '2026-11-01T00:00:00Z', to: '2026-12-01T00:00:00Z' } } }
      }
    };
    const result = { rows: [{ requests: 42 }], columns: {} };
    const { container } = render(
      <InspectrDashboardRenderer
        definition={definition}
        datasets={{ frozen: result, live: result }}
        snapshots={snapshots}
      />
    );
    const tiles = container.querySelectorAll('.dashboard-rendered-tile');
    expect(within(tiles[0]).getByText('Nov 2026')).toBeVisible();
    expect(within(tiles[1]).queryByText(/Nov 2026/)).toBeNull();
    expect(screen.getAllByText(/Nov 2026/)).toHaveLength(1);
  });
});
