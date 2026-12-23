import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DashboardEditor from '../../src/components/dashboards/builder/DashboardEditor.jsx';
import { TileContent } from '../../src/components/dashboards/builder/InspectrDashboardRenderer.jsx';
import {
  getSparklineResult,
  useDashboardData
} from '../../src/components/dashboards/builder/useDashboardData.js';
import {
  followMetric,
  usedDatasets
} from '../../src/components/dashboards/builder/dashboardEditorModel.js';
import { logTicks, scatterPoints } from '../../src/components/ui/scatter-chart.jsx';
import catalog from '../fixtures/dashboard/catalog.json';
import definition from '../fixtures/dashboard/monthly.json';

const scatter = vi.hoisted(() => vi.fn());
vi.mock('../../src/components/ui/scatter-chart.jsx', async (original) => ({
  ...(await original()),
  ScatterChart: (props) => {
    scatter(props);
    return <div data-testid="scatter" />;
  }
}));
vi.mock('../../src/components/ui/cartesian-chart.jsx', () => ({
  AreaChart: (props) => <div role="img" aria-label={props['aria-label']} />,
  BarChart: () => null,
  ComboChart: () => null,
  LineChart: () => null
}));

const columns = catalog.fields;
const sparkline = { dataset: 'traffic', x: 'timestamp', value: 'requests' };
const metric = {
  id: 'm',
  type: 'metric',
  title: 'Requests',
  dataset: 'overview',
  bindings: { value: 'total_requests' }
};
const edit = (tile, datasets = definition.datasets) => {
  const onChange = vi.fn();
  const draft = {
    ...structuredClone(definition),
    datasets: structuredClone(datasets),
    sections: [{ id: 's', title: 'Section', columns: 1, tiles: [tile] }]
  };
  render(
    <DashboardEditor
      definition={draft}
      catalog={catalog}
      onChange={onChange}
      onSave={() => {}}
      onCancel={() => {}}
    />
  );
  return () => {
    const next = onChange.mock.lastCall[0];
    return { next, tiles: next.sections[0].tiles };
  };
};
const insert = async (user, name) => {
  await user.click(screen.getAllByRole('button', { name: 'Insert tile' })[0]);
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name }));
};

beforeEach(() => scatter.mockClear());

describe('scatter tiles', () => {
  it('uses whole decades and leaves out points a log scale cannot place', () => {
    expect(logTicks([3, 420])).toEqual([1, 10, 100, 1000]);
    expect(logTicks([10])).toEqual([10, 100]);
    expect(logTicks([0.02, 0.5])).toEqual([0.01, 0.1, 1]);
    const rows = [{ a: 0, b: 1 }, { a: 5, b: 2 }, { a: 5, b: null }];
    expect(scatterPoints(rows, 'a', 'b', 'linear')).toHaveLength(2);
    expect(scatterPoints(rows, 'a', 'b', 'log')).toEqual([{ a: 5, b: 2 }]);
  });

  it('formats each axis in its own unit and reports missing points', () => {
    render(
      <TileContent
        tile={{
          type: 'scatter',
          bindings: { x: 'count', y: 'p95_ms', label: 'path' },
          display: { x_scale: 'log' }
        }}
        result={{
          columns,
          truncated: true,
          rows: [
            { path: '/a', count: 0, p95_ms: 5 },
            { path: '/b', count: 1200, p95_ms: 120 }
          ]
        }}
      />
    );
    const props = scatter.mock.lastCall[0];
    expect(props.xFormatter(1200)).toBe('1,200');
    expect(props.yFormatter(120)).toBe('120 ms');
    expect(
      screen.getByText(/Showing the first 2 rows\. 1 without a positive value/)
    ).toBeInTheDocument();
  });

  it('inserts with its own longer source and never offers one field for both axes', async () => {
    const user = userEvent.setup();
    const result = edit({
      id: 'rank',
      type: 'bar_list',
      title: 'Top',
      dataset: 'endpoints',
      bindings: { category: 'path', value: 'count' }
    });
    await insert(user, /Slow, busy endpoints/);
    const { next, tiles } = result();
    expect(tiles[1].display).toEqual({ x_scale: 'log' });
    expect(tiles[1].dataset).not.toBe('endpoints');
    expect(next.datasets[tiles[1].dataset].source.parameters).toEqual({
      dimension: 'path',
      limit: 100
    });
  });

  it('converts a ranked list to two different measures', async () => {
    const user = userEvent.setup();
    const result = edit({
      id: 'rank',
      type: 'bar_list',
      title: 'Top',
      dataset: 'endpoints',
      bindings: { category: 'path', value: 'count' }
    });
    await user.click(screen.getByRole('tab', { name: 'Display' }));
    await user.click(screen.getByRole('button', { name: 'Scatter chart' }));
    expect(result().tiles[0].bindings).toEqual({ x: 'count', y: 'avg_ms', label: 'path' });
  });
});

describe('weekly heatmap', () => {
  const tile = {
    type: 'heatmap',
    bindings: { x: 'hour', y: 'weekday', value: 'requests' },
    display: { show_values: false }
  };
  it('keeps empty hours in order, names the time zone and hides the numbers visually', () => {
    render(
      <TileContent
        tile={tile}
        result={{
          columns,
          rows: [
            { weekday: 'Monday', hour: '00', requests: null },
            { weekday: 'Monday', hour: '01', requests: 12 }
          ]
        }}
      />
    );
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Hour (UTC)',
      'Weekday',
      '00',
      '01'
    ]);
    expect(screen.getByTitle('Monday, 00: no data')).toBeInTheDocument();
    expect(within(screen.getByTitle('Monday, 01: 12')).getByText('12')).toHaveClass('sr-only');
  });

  it('moves an overview metric to the weekly source and back to a ranked source', async () => {
    const user = userEvent.setup();
    const result = edit(metric, { overview: definition.datasets.overview });
    await user.click(screen.getByRole('tab', { name: 'Display' }));
    await user.click(screen.getByRole('button', { name: 'Heatmap' }));
    const { next, tiles } = result();
    expect(next.datasets[tiles[0].dataset].source.type).toBe('statistics.weekly_pattern');
    expect(tiles[0]).toMatchObject(tile);
  });

  it('does not rank the repeated cells of the weekly source', async () => {
    const user = userEvent.setup();
    const result = edit({ ...tile, id: 'w', title: 'Weekly', dataset: 'weekly' });
    await user.click(screen.getByRole('tab', { name: 'Display' }));
    await user.click(screen.getByRole('button', { name: 'Ranked list' }));
    const { next, tiles } = result();
    expect(next.datasets[tiles[0].dataset].source.type).toBe('statistics.aggregate');
  });
});

describe('metric sparkline', () => {
  const show = (sparklineResult) =>
    render(
      <TileContent
        tile={{ ...metric, sparkline }}
        result={{ columns, rows: [{ total_requests: 1140 }] }}
        sparklineResult={sparklineResult}
      />
    );
  it('draws the trend and keeps the headline when the trend fails or is empty', () => {
    const { unmount } = show({ columns, rows: [{ timestamp: '2026-11-01', requests: 4 }] });
    expect(screen.getByRole('img', { name: 'Requests trend' })).toBeInTheDocument();
    unmount();
    const failed = show({ error: 'boom' });
    expect(screen.getByText('1,140')).toBeInTheDocument();
    expect(screen.getByText('Trend unavailable')).toBeInTheDocument();
    failed.unmount();
    show({ rows: [] });
    expect(screen.getByText('No trend data')).toBeInTheDocument();
  });

  it('loads the trend with the filters of the tile', async () => {
    const query = vi.fn(async (source, filters) => ({ rows: [{ [source.type]: filters.tag }] }));
    const tile = { ...metric, sparkline, filters: { range: 'last_7_days', tag: 'api' } };
    const draft = { datasets: definition.datasets, sections: [{ id: 's', tiles: [tile] }] };
    const client = { apiEndpoint: '/api', dashboards: { query } };
    const filters = { range: 'last_30_days', tag: 'all' };
    const { result } = renderHook(() => useDashboardData(client, draft, filters));
    await waitFor(() =>
      expect(getSparklineResult(result.current, tile)?.rows).toEqual([
        { 'statistics.buckets': 'api' }
      ])
    );
    const plain = { ...tile, filters: undefined };
    expect(getSparklineResult(result.current, plain)?.rows).toEqual([
      { 'statistics.buckets': 'all' }
    ]);
  });

  it('keeps the trend dataset in use and follows or drops the measure', () => {
    const { datasets } = definition;
    const tile = { ...metric, sparkline };
    expect(Object.keys(usedDatasets(datasets, [{ tiles: [tile] }]))).toEqual([
      'overview',
      'traffic'
    ]);
    const latency = { ...tile, bindings: { value: 'average_response_time' } };
    expect(followMetric(latency, tile, datasets, catalog).sparkline.value).toBe('avg_ms');
    const unsupported = { ...latency, sparkline: { ...sparkline, dataset: 'overview' } };
    expect(followMetric(unsupported, tile, datasets, catalog)).not.toHaveProperty('sparkline');
  });

  it('inserts a preset with a matching rate trend and adds the missing source', async () => {
    const user = userEvent.setup();
    const result = edit(metric, { overview: definition.datasets.overview });
    await insert(user, /Error rate with trend/);
    const { next, tiles } = result();
    expect(tiles[1].sparkline).toMatchObject({ x: 'timestamp', value: 'error_rate' });
    expect(next.datasets[tiles[1].sparkline.dataset].source.type).toBe('statistics.buckets');
  });
});
