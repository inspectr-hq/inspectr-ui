import React, { useState } from 'react';
import DashboardEditor from '../src/components/dashboards/builder/DashboardEditor.jsx';
import InspectrDashboardRenderer from '../src/components/dashboards/builder/InspectrDashboardRenderer.jsx';
import { useDashboardData } from '../src/components/dashboards/builder/useDashboardData.js';
import { createDashboardClient } from './fixtures/dashboardFixtures.js';
import definition from '../tests/fixtures/dashboard/monthly.json';
import catalog from '../tests/fixtures/dashboard/catalog.json';
import '../src/components/dashboards/builder/dashboard-builder.css';

export default { title: 'Dashboards/Builder/Editor', component: DashboardEditor };

function StoryPreview({ definition: draft }) {
  const client = React.useMemo(() => createDashboardClient(), []);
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
        preview={<StoryPreview definition={draft} />}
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

// Each example uses the same validated definitions and data as Monthly Usage.
function tileExampleDefinition(type) {
  const next = structuredClone(definition);
  const tile = next.sections.flatMap((section) => section.tiles).find((item) => item.type === type);
  next.name = `${tile.title} example`;
  next.sections = [{ id: 'example', title: 'Tile example', columns: 1, tiles: [tile] }];
  return next;
}

function TileExample({ type }) {
  const [draft, setDraft] = useState(() => tileExampleDefinition(type));
  const [message, setMessage] = useState('');
  const client = React.useMemo(() => createDashboardClient(), []);
  return (
    <DashboardEditor
      definition={draft}
      client={client}
      catalog={catalog}
      onChange={setDraft}
      preview={<StoryPreview definition={draft} />}
      onSave={() => setMessage('Draft saved in this story.')}
      onCancel={() => {
        setDraft(tileExampleDefinition(type));
        setMessage('');
      }}
      error={message}
    />
  );
}

export const MetricTile = () => <TileExample type="metric" />;
export const MetricGroupTile = () => <TileExample type="metric_group" />;
export const LineTile = () => <TileExample type="line" />;
export const BarTile = () => <TileExample type="bar" />;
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
