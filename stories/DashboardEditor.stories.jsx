import React, { useState } from 'react';
import DashboardEditor from '../src/components/dashboards/builder/DashboardEditor.jsx';
import { InspectrTheme } from '../src/components/ui/theme.jsx';
import InspectrDashboardRenderer from '../src/components/dashboards/builder/InspectrDashboardRenderer.jsx';
import { useDashboardData } from '../src/components/dashboards/builder/useDashboardData.js';
import { createDashboardClient } from './fixtures/dashboardFixtures.js';
import definition from '../tests/fixtures/dashboard/monthly.json';
import catalog from '../tests/fixtures/dashboard/catalog.json';
import '../src/components/dashboards/builder/dashboard-builder.css';

export default { title: 'Dashboards/Builder/Editor', component: DashboardEditor };

export const RetainedRankingCoverage = () => (
  <InspectrDashboardRenderer
    definition={{
      ...definition,
      sections: [
        {
          id: 'rankings',
          title: 'Retained rankings',
          columns: 1,
          tiles: [
            {
              id: 'rank',
              type: 'bar_list',
              title: 'Top paths',
              dataset: 'endpoints',
              bindings: { category: 'path', value: 'count' }
            }
          ]
        }
      ]
    }}
    datasets={{
      endpoints: {
        columns: catalog.fields,
        rows: [{ path: '/orders', count: 10, avg_ms: null, p95_ms: null }],
        coverage: 'partial',
        coverage_details: {
          reason: 'ranking_metrics_sampled',
          latency_samples: { '/orders': { count: 7, average_ms: 128, p95_ms: 230 } }
        }
      }
    }}
  />
);

function StoryPreview({ definition: draft, client }) {
  const datasets = useDashboardData(client, draft, draft.filters);
  return (
    <InspectrDashboardRenderer definition={draft} datasets={datasets} filters={draft.filters} />
  );
}

export const MonthlyUsage = {
  render: () => {
    const [draft, setDraft] = useState(structuredClone(definition));
    const [message, setMessage] = useState('');
    const client = React.useMemo(() => createDashboardClient(), []);
    return (
      <DashboardEditor
        definition={draft}
        client={client}
        catalog={catalog}
        onChange={setDraft}
        preview={<StoryPreview definition={draft} client={client} />}
        onSave={() => setMessage('Draft saved in this story.')}
        onCancel={() => {
          setDraft(structuredClone(definition));
          setMessage('');
        }}
        error={message}
      />
    );
  }
};

export const DarkMode = {
  render: () => (
    <InspectrTheme theme="dark" className="min-h-screen bg-background">
      <MonthlyUsage.render />
    </InspectrTheme>
  )
};

const eventFields = [
  { name: 'timestamp', type: 'time' },
  { name: 'path', type: 'category' },
  { name: 'method', type: 'category' },
  { name: 'count', type: 'number', unit: 'requests' },
  { name: 'success', type: 'number', unit: 'requests' },
  { name: 'errors', type: 'number', unit: 'requests' },
  { name: 'duration', type: 'number', unit: 'ms' }
];
const eventRows = [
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
  },
  {
    timestamp: '2026-11-04T10:00:00Z',
    path: '/checkout',
    method: 'GET',
    count: 25,
    success: 24,
    errors: 1,
    duration: 180
  }
];
const advancedExamples = {
  stacked_bar: {
    title: 'Request outcomes',
    bindings: { x: 'timestamp', series: ['success', 'errors'] }
  },
  heatmap: { title: 'Traffic heatmap', bindings: { x: 'path', y: 'method', value: 'count' } }
};

function createTileStoryClient() {
  const base = createDashboardClient();
  const dataset = { id: 'story-events', name: 'Request events', fields: eventFields };
  return {
    ...base,
    analytics: {
      ...base.analytics,
      list: async () => [dataset]
    },
    dashboards: {
      ...base.dashboards,
      query: (source, ...args) =>
        source.type === 'dataset' && source.parameters?.dataset_id === dataset.id
          ? Promise.resolve({
              rows: eventRows,
              columns: Object.fromEntries(eventFields.map((field) => [field.name, field])),
              coverage: 'complete'
            })
          : base.dashboards.query(source, ...args)
    }
  };
}

// Each example opens the editor with one tile selected.
function tileExampleDefinition(type, id) {
  const next = structuredClone(definition);
  const example = !id && advancedExamples[type];
  const tile = example
    ? { id: 'tile', type, ...structuredClone(example), dataset: 'events' }
    : next.sections
        .flatMap((section) => section.tiles)
        .find((item) => (id ? item.id === id : item.type === type));
  if (example) {
    next.datasets = {
      events: { source: { type: 'dataset', parameters: { dataset_id: 'story-events' } } }
    };
  }
  next.name = `${tile.title} example`;
  next.sections = [{ id: 'example', title: 'Tile example', columns: 1, tiles: [tile] }];
  return next;
}

function TileExample({ type, id }) {
  const [draft, setDraft] = useState(() => tileExampleDefinition(type, id));
  const [message, setMessage] = useState('');
  const client = React.useMemo(() => createTileStoryClient(), []);
  return (
    <DashboardEditor
      definition={draft}
      client={client}
      catalog={catalog}
      onChange={setDraft}
      preview={<StoryPreview definition={draft} client={client} />}
      onSave={() => setMessage('Draft saved in this story.')}
      onCancel={() => {
        setDraft(tileExampleDefinition(type, id));
        setMessage('');
      }}
      error={message}
    />
  );
}

export const MetricTile = () => <TileExample type="metric" />;
export const MetricGroupTile = () => <TileExample type="metric_group" />;
export const LineTile = () => <TileExample type="line" />;
export const AreaTile = () => <TileExample type="area" />;
export const ComboTile = () => <TileExample type="combo" />;
export const BarTile = () => <TileExample type="bar" />;
export const StackedBarTile = () => <TileExample type="stacked_bar" />;
export const HeatmapTile = () => <TileExample type="heatmap" />;
export const WeeklyHeatmapTile = () => <TileExample type="heatmap" id="weekly" />;
export const ScatterTile = () => <TileExample type="scatter" />;
export const SparklineTile = () => <TileExample type="metric" id="trend" />;

export const DatasetParameters = {
  render: () => {
    const [draft, setDraft] = useState(() => {
      const next = structuredClone(definition);
      next.datasets.overview.source = {
        type: 'dataset',
        parameters: { dataset_id: 'usage-by-endpoint', values: {} }
      };
      next.sections = [
        { id: 'usage', title: 'Usage', columns: 1, tiles: [next.sections[0].tiles[0]] }
      ];
      return next;
    });
    const client = React.useMemo(() => {
      const base = createDashboardClient();
      return {
        ...base,
        analytics: {
          ...base.analytics,
          list: async () => [
            {
              id: 'usage-by-endpoint',
              name: 'Endpoint usage',
              fields: [{ name: 'total_requests', type: 'number', unit: 'requests' }],
              parameters: {
                endpoint: { type: 'string', required: true },
                month: { type: 'month' }
              }
            }
          ]
        },
        dashboards: {
          ...base.dashboards,
          query: async (source, ...args) =>
            source.type === 'dataset' && source.parameters?.dataset_id === 'usage-by-endpoint'
              ? { rows: [{ total_requests: 420 }], columns: { total_requests: { type: 'number' } } }
              : base.dashboards.query(source, ...args)
        }
      };
    }, []);
    return (
      <DashboardEditor
        definition={draft}
        client={client}
        catalog={catalog}
        onChange={setDraft}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
  }
};
export const DonutTile = () => <TileExample type="donut" />;
export const RankedListTile = () => <TileExample type="bar_list" />;
export const TableTile = () => <TileExample type="table" />;
export const PercentileTile = () => <TileExample type="percentile" />;
export const TextTile = () => <TileExample type="text" />;
export const OperationListTile = () => <TileExample type="operation_list" />;
export const HtmlReportTile = () => <TileExample type="html" />;
export const MarkdownReportTile = () => <TileExample type="markdown" />;

export const EmptySection = {
  render: () => {
    const [draft, setDraft] = useState({
      ...structuredClone(definition),
      sections: [{ id: 'overview', title: 'Overview', columns: 2, tiles: [] }]
    });
    const client = React.useMemo(() => createDashboardClient(), []);
    return (
      <DashboardEditor
        definition={draft}
        client={client}
        catalog={catalog}
        onChange={setDraft}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
  }
};

export const TileLayout = {
  render: () => {
    const [draft, setDraft] = useState(() => {
      const next = structuredClone(definition);
      next.sections[0].tiles[0].layout = { width: '2', height: 'regular' };
      next.sections[0].tiles[0].filters = { range: 'last_7_days' };
      return next;
    });
    const client = React.useMemo(() => createDashboardClient(), []);
    return (
      <DashboardEditor
        definition={draft}
        client={client}
        catalog={catalog}
        onChange={setDraft}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
  }
};

export const TileDisplay = {
  render: () => {
    const [draft, setDraft] = useState(() => {
      const next = structuredClone(definition);
      next.sections[0].tiles[0].display = { compact_numbers: true, show_trend: false };
      next.sections[0].tiles[2].display = {
        series_color: 'teal',
        show_legend: false,
        line_style: 'monotone',
        show_points: true,
        show_gridlines: false
      };
      return next;
    });
    const client = React.useMemo(() => createDashboardClient(), []);
    return (
      <DashboardEditor
        definition={draft}
        client={client}
        catalog={catalog}
        onChange={setDraft}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
  }
};

export const DatasetBrowser = {
  render: () => {
    const [draft, setDraft] = useState(() => structuredClone(definition));
    const client = React.useMemo(() => {
      const base = createDashboardClient();
      return {
        ...base,
        dashboards: {
          ...base.dashboards,
          query: (source, ...args) => {
            if (source.type === 'dataset')
              return Promise.resolve({
                rows: [{ total_requests: 1140, error_rate: 0.063 }]
              });
            if (source.type === 'snapshot') return Promise.resolve({ rows: [{ requests: 980 }] });
            return base.dashboards.query(source, ...args);
          }
        },
        analytics: {
          list: async () => [
            {
              id: 'api-usage',
              name: 'API usage',
              definition: { kind: 'sql' },
              fields: [
                { name: 'total_requests', type: 'number', unit: 'requests' },
                { name: 'error_rate', type: 'number', unit: 'fraction' }
              ]
            }
          ],
          listSnapshots: async () => [
            {
              id: 'monthly-usage',
              name: 'Monthly API usage',
              created_at: '2026-11-30T12:00:00Z',
              tables: { usage: { fields: [{ name: 'requests', type: 'number' }] } }
            }
          ]
        }
      };
    }, []);
    return (
      <DashboardEditor
        definition={draft}
        client={client}
        catalog={catalog}
        onChange={setDraft}
        onSave={() => {}}
        onCancel={() => setDraft(structuredClone(definition))}
      />
    );
  }
};

export const SnapshotBinding = {
  render: () => {
    const [draft, setDraft] = useState(() => {
      const next = structuredClone(definition);
      next.datasets.endpoints.source = {
        type: 'snapshot',
        parameters: { snapshot_id: 'monthly-close', output: 'usage' }
      };
      return next;
    });
    const client = React.useMemo(
      () => ({
        ...createDashboardClient(),
        analytics: {
          list: async () => [],
          listSnapshots: async () => [
            {
              id: 'monthly-close',
              name: 'November Monthly Close',
              created_at: '2026-12-03T12:00:00Z',
              tables: {
                usage: {
                  window: { from: '2026-11-01T00:00:00Z', to: '2026-12-01T00:00:00Z' },
                  fields: [
                    { name: 'path', type: 'category' },
                    { name: 'count', type: 'number' },
                    { name: 'avg_ms', type: 'number', unit: 'ms' }
                  ]
                }
              }
            }
          ]
        }
      }),
      []
    );
    return (
      <DashboardEditor
        definition={draft}
        client={client}
        catalog={catalog}
        onChange={setDraft}
        onSave={() => {}}
        onCancel={() => setDraft(structuredClone(definition))}
      />
    );
  }
};
