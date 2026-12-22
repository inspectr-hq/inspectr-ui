import React from 'react';
import InspectrDashboardRenderer, {
  TileContent
} from '../src/components/dashboards/builder/InspectrDashboardRenderer.jsx';
import definition from '../tests/fixtures/dashboard/monthly.json';
import catalog from '../tests/fixtures/dashboard/catalog.json';

export default { title: 'Dashboards/Builder/Renderer', component: InspectrDashboardRenderer };

const columns = catalog.fields;
const datasets = {
  overview: {
    columns,
    coverage: 'unknown',
    baseline_coverage: 'unknown',
    rows: [{ total_requests: 124582, success_rate: 0.987, average_response_time: 142 }],
    baseline_rows: [{ total_requests: 105000, success_rate: 0.983, average_response_time: 135 }]
  },
  traffic: {
    columns,
    coverage: 'unknown',
    rows: [1, 2, 3, 4, 5].map((day) => ({
      timestamp: `2026-11-0${day}T00:00:00.000Z`,
      requests: day * 1000,
      success: day * 950,
      errors: day * 50,
      p50_ms: day * 20,
      p90_ms: day * 30,
      p95_ms: day * 40,
      p99_ms: day * 50
    }))
  },
  endpoints: {
    columns,
    coverage: 'unknown',
    rows: [
      { path: '/orders', count: 4200, avg_ms: 140 },
      { path: '/customers', count: 2800, avg_ms: 95 }
    ]
  }
};

export const MonthlyUsage = { args: { definition, datasets, filters: definition.filters } };

export const TileFilters = {
  args: {
    definition: {
      ...definition,
      sections: [
        {
          id: 'tile-filters',
          title: 'What gets called',
          columns: 2,
          tiles: definition.sections
            .flatMap((section) => section.tiles)
            .filter((tile) => ['bar_list', 'donut'].includes(tile.type))
            .map((tile) => ({ ...tile, display: { ...tile.display, show_tile_filter: true } }))
        }
      ]
    },
    datasets: {
      ...datasets,
      endpoints: {
        ...datasets.endpoints,
        window: { from: '2026-11-01T00:00:00Z', to: '2026-12-01T00:00:00Z' }
      }
    },
    filters: definition.filters
  }
};

const snapshotDefinition = {
  ...definition,
  datasets: {
    ...definition.datasets,
    overview: {
      source: { type: 'snapshot', parameters: { snapshot_id: 'monthly-close', output: 'overview' } }
    }
  }
};

export const SnapshotBindings = {
  args: {
    definition: snapshotDefinition,
    datasets,
    filters: definition.filters,
    snapshots: {
      'monthly-close': {
        name: 'Monthly close',
        tables: {
          overview: { window: { from: '2026-11-01T00:00:00Z', to: '2026-12-01T00:00:00Z' } }
        }
      }
    }
  }
};

export const RankedListTracks = {
  render: () => (
    <div style={{ maxWidth: 560 }}>
      <TileContent
        tile={{
          type: 'bar_list',
          bindings: { category: 'method', value: 'tokens', detail: 'calls' },
          display: { bar_list_style: 'track', series_color: 'purple' }
        }}
        result={{
          rows: [
            { method: 'tools/list', tokens: 136315, calls: 5 },
            { method: 'tools/call', tokens: 66873, calls: 38 },
            { method: 'initialize', tokens: 65554, calls: 10 },
            { method: 'prompts/list', tokens: 4880, calls: 5 },
            { method: 'resources/list', tokens: 2239, calls: 5 }
          ]
        }}
      />
    </div>
  )
};

export const AdvancedVisualizations = {
  args: {
    definition: {
      schema_version: 1,
      name: 'Traffic visualizations',
      filters: { range: 'last_7_days' },
      datasets: {
        events: { source: { type: 'dataset', parameters: { dataset_id: 'traffic-events' } } }
      },
      sections: [
        {
          id: 'advanced',
          title: 'Traffic visualizations',
          columns: 2,
          tiles: [
            {
              id: 'stack',
              type: 'stacked_bar',
              title: 'Outcomes',
              dataset: 'events',
              bindings: { x: 'path', series: ['success', 'errors'] }
            },
            {
              id: 'heat',
              type: 'heatmap',
              title: 'Traffic heatmap',
              dataset: 'events',
              bindings: { x: 'path', y: 'method', value: 'count' }
            },
            {
              id: 'hist',
              type: 'histogram',
              title: 'Duration distribution',
              dataset: 'events',
              bindings: { value: 'duration' }
            },
            {
              id: 'time',
              type: 'timeline',
              title: 'Events',
              dataset: 'events',
              bindings: { time: 'timestamp', label: 'path' }
            },
            {
              id: 'matrix',
              type: 'matrix',
              title: 'Traffic matrix',
              dataset: 'events',
              bindings: { x: 'path', y: 'method', value: 'count' }
            }
          ]
        }
      ]
    },
    datasets: {
      events: {
        coverage: 'complete',
        columns: {},
        rows: [
          {
            timestamp: '2026-11-01T10:00:00Z',
            path: '/orders',
            method: 'GET',
            count: 42,
            success: 40,
            errors: 2,
            duration: 120
          },
          {
            timestamp: '2026-11-02T10:00:00Z',
            path: '/users',
            method: 'POST',
            count: 18,
            success: 17,
            errors: 1,
            duration: 210
          },
          {
            timestamp: '2026-11-03T10:00:00Z',
            path: '/orders',
            method: 'POST',
            count: 12,
            success: 10,
            errors: 2,
            duration: 340
          }
        ]
      }
    },
    filters: { range: 'last_7_days' }
  }
};
