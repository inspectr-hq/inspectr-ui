import React, { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DashboardEditor from '../../src/components/dashboards/builder/DashboardEditor.jsx';
import { availableFields, scopedCatalog } from '../../src/components/dashboards/builder/dashboardEditorModel.js';
import FilterControls, {
  DashboardDataPeriod
} from '../../src/components/dashboards/builder/FilterControls.jsx';
import InspectrDashboardRenderer, {
  TileContent
} from '../../src/components/dashboards/builder/InspectrDashboardRenderer.jsx';
import OperationDrillDown from '../../src/components/dashboards/builder/OperationDrillDown.jsx';
import catalog from '../fixtures/dashboard/catalog.json';
import definition from '../fixtures/dashboard/monthly.json';
import { createDashboardClient } from '../../stories/fixtures/dashboardFixtures.js';

vi.mock('../../src/components/ui/cartesian-chart.jsx', () => ({
  AreaChart: () => <div>Area chart</div>,
  BarChart: () => <div>Bar chart</div>,
  ComboChart: () => <div>Combo chart</div>,
  LineChart: () => <div>Line chart</div>
}));
vi.mock('../../src/components/ui/donut-chart.jsx', () => ({
  DonutChart: () => <div>Donut chart</div>
}));

describe('dashboard builder', () => {
  it('switches time buckets to an overview when converting a chart to a metric', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const draft = structuredClone(definition);
    draft.sections = [{
      id: 's', title: 'Section', columns: 1,
      tiles: [{
        id: 'test', type: 'line', title: 'Errors', dataset: 'traffic',
        bindings: { x: 'timestamp', series: ['errors'] }
      }]
    }];
    render(
      <DashboardEditor definition={draft} catalog={catalog} onChange={onChange} onSave={() => {}} onCancel={() => {}} />
    );
    await user.click(screen.getByRole('tab', { name: 'Display' }));
    await user.click(screen.getByRole('button', { name: 'Metric', exact: true }));
    const next = onChange.mock.lastCall[0];
    const tile = next.sections[0].tiles[0];
    expect(next.datasets[tile.dataset].source.type).toBe('statistics.overview');
    expect(tile.bindings.value).toBe('error_total');
  });
  it.each([
    ['overview', 'metric', { value: 'total_requests' }, 'Donut chart'],
    ['overview', 'metric', { value: 'total_requests' }, 'Ranked list'],
    ['traffic', 'metric', { value: 'requests' }, 'Donut chart'],
    ['endpoints', 'bar_list', { category: 'path', value: 'count' }, 'Line chart'],
    ['endpoints', 'bar_list', { category: 'path', value: 'count' }, 'Bar chart'],
    ['endpoints', 'bar_list', { category: 'path', value: 'count' }, 'Combo chart'],
    ['overview', 'metric', { value: 'total_requests' }, 'Area chart']
  ])('keeps only valid destination fields when converting %s to %s', async (source, type, bindings, label) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const draft = structuredClone(definition);
    draft.sections = [{
      id: 's', title: 'Section', columns: 1,
      tiles: [{ id: 'test', type, title: 'Test', dataset: source, bindings }]
    }];
    render(<DashboardEditor definition={draft} catalog={catalog} onChange={onChange} onSave={() => {}} onCancel={() => {}} />);
    await user.click(screen.getByRole('tab', { name: 'Display' }));
    await user.click(screen.getByRole('button', { name: label }));
    const next = onChange.mock.lastCall[0];
    const tile = next.sections[0].tiles[0];
    const dataset = next.datasets[tile.dataset];
    const available = availableFields(dataset, catalog);
    const fields = scopedCatalog(dataset, catalog).fields;
    for (const binding of Object.values(tile.bindings)) {
      for (const field of Array.isArray(binding) ? binding : [binding])
        expect(available).toContain(field);
    }
    if (tile.bindings.series) {
      expect(new Set(tile.bindings.series.map((field) => fields[field]?.unit || '')).size).toBe(1);
    }
  });
  it.each([
    ['overview', 'Donut chart', 'statistics.aggregate', 'category'],
    ['overview', 'Ranked list', 'statistics.aggregate', 'category'],
    ['traffic', 'Donut chart', 'statistics.aggregate', 'category'],
    ['traffic', 'Ranked list', 'statistics.aggregate', 'category'],
    ['endpoints', 'Line chart', 'statistics.buckets', 'x']
  ])('selects a compatible built-in source for %s to %s', async (source, label, expected, field) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const draft = structuredClone(definition);
    draft.sections[0].tiles = [{
      id: 'test', type: 'metric', title: 'Test', dataset: source, bindings: { value: 'requests' }
    }];
    draft.sections = draft.sections.slice(0, 1);
    render(
      <DashboardEditor definition={draft} catalog={catalog} onChange={onChange} onSave={() => {}} onCancel={() => {}} />
    );
    await user.click(screen.getByRole('tab', { name: 'Display' }));
    await user.click(screen.getByRole('button', { name: label }));
    const next = onChange.mock.lastCall[0];
    const tile = next.sections[0].tiles[0];
    expect(next.datasets[tile.dataset].source.type).toBe(expected);
    expect(tile.bindings[field]).toBeTruthy();
  });
  it('converts an overview metric to a time chart with an axis and matching measure', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DashboardEditor
        definition={definition}
        catalog={catalog}
        onChange={onChange}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
    await user.click(screen.getByRole('tab', { name: 'Display' }));
    await user.click(screen.getByRole('button', { name: 'Line chart' }));
    const next = onChange.mock.lastCall[0];
    const tile = next.sections[0].tiles[0];
    expect(tile.type).toBe('line');
    expect(next.datasets[tile.dataset].source.type).toBe('statistics.buckets');
    expect(tile.bindings.x).toBe('timestamp');
    expect(tile.bindings.series).toEqual(['requests']);
  });
  it.each([
    ['line', { x: 'timestamp', series: ['requests'] }, 'Combo chart', { bars: ['requests'], lines: ['avg_ms'] }],
    ['line', { x: 'timestamp', series: ['avg_ms'] }, 'Combo chart', { bars: ['avg_ms'], lines: ['requests'] }],
    ['stacked_bar', { x: 'timestamp', series: ['success', 'errors'] }, 'Area chart', { series: ['success', 'errors'] }],
    ['combo', { x: 'timestamp', bars: ['errors'], lines: ['p95_ms'] }, 'Line chart', { series: ['errors'] }]
  ])('carries series over from %s %o to %s', async (type, bindings, label, expected) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const draft = structuredClone(definition);
    draft.sections = [{
      id: 's', title: 'Section', columns: 1,
      tiles: [{ id: 'test', type, title: 'Test', dataset: 'traffic', bindings }]
    }];
    render(<DashboardEditor definition={draft} catalog={catalog} onChange={onChange} onSave={() => {}} onCancel={() => {}} />);
    await user.click(screen.getByRole('tab', { name: 'Display' }));
    await user.click(screen.getByRole('button', { name: label }));
    expect(onChange.mock.lastCall[0].sections[0].tiles[0].bindings).toEqual({
      x: 'timestamp',
      ...expected
    });
  });
  it('offers each combo field as either a bar or a line and inserts the stacked area preset', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const draft = structuredClone(definition);
    draft.sections = [{
      id: 's', title: 'Section', columns: 1,
      tiles: [{
        id: 'test', type: 'combo', title: 'Test', dataset: 'traffic',
        bindings: { x: 'timestamp', bars: ['requests'], lines: ['p95_ms'] }
      }]
    }];
    render(<DashboardEditor definition={draft} catalog={catalog} onChange={onChange} onSave={() => {}} onCancel={() => {}} />);
    const options = (name) =>
      within(screen.getByRole('listbox', { name })).getAllByRole('option').map((option) => option.value);
    expect(options('Bars')).toContain('requests');
    expect(options('Bars')).not.toContain('p95_ms');
    expect(options('Lines')).toContain('p95_ms');
    expect(options('Lines')).not.toContain('requests');
    await user.click(screen.getAllByRole('button', { name: 'Insert tile' })[0]);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Traffic by outcome/ }));
    expect(onChange.mock.lastCall[0].sections[0].tiles[1]).toMatchObject({
      type: 'area',
      bindings: { x: 'timestamp', series: ['success', 'errors'] },
      display: { stacked: true }
    });
  });
  it('hides deferred visualization types even when an older catalog includes them', async () => {
    const user = userEvent.setup();
    const olderCatalog = {
      ...catalog,
      tiles: { ...catalog.tiles, histogram: {}, timeline: {}, matrix: {} }
    };
    render(
      <DashboardEditor
        definition={definition}
        catalog={olderCatalog}
        onChange={() => {}}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
    await user.click(screen.getAllByRole('button', { name: 'Insert tile' })[0]);
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Visualization types' }));
    for (const name of ['Histogram', 'Timeline', 'Matrix']) {
      expect(
        within(dialog).queryByRole('button', { name: new RegExp(name) })
      ).not.toBeInTheDocument();
    }
    expect(within(dialog).getByRole('button', { name: /Heatmap/ })).toBeInTheDocument();
  });

  it('undoes and redoes draft changes with buttons and keyboard shortcuts', async () => {
    const user = userEvent.setup();
    function Editor() {
      const [draft, setDraft] = useState(definition);
      return (
        <DashboardEditor
          definition={draft}
          catalog={catalog}
          onChange={setDraft}
          onSave={() => {}}
          onCancel={() => {}}
        />
      );
    }
    render(<Editor />);
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: '7D' }));
    expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('button', { name: 'Redo' })).toBeEnabled();
    await user.keyboard('{Control>}y{/Control}');
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();
    await user.keyboard('{Control>}z{/Control}');
    expect(screen.getByRole('button', { name: 'Redo' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: '30D' }));
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();
  });

  it('uses the shared range presets and applies validated custom UTC ranges', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FilterControls filters={{ range: 'last_30_days' }} onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: '7D' }));
    expect(onChange).toHaveBeenLastCalledWith({ range: 'last_7_days' });
    await user.click(screen.getByRole('button', { name: 'Custom' }));
    const dialog = screen.getByRole('dialog', { name: 'Custom date range' });
    fireEvent.change(within(dialog).getByLabelText('From (UTC)'), {
      target: { value: '2026-01-02T00:00' }
    });
    fireEvent.change(within(dialog).getByLabelText('Until (UTC)'), {
      target: { value: '2026-01-01T00:00' }
    });
    await user.click(within(dialog).getByRole('button', { name: 'Apply range' }));
    expect(within(dialog).getByRole('alert')).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText('Until (UTC)'), {
      target: { value: '2026-01-03T00:00' }
    });
    await user.click(within(dialog).getByRole('button', { name: 'Apply range' }));
    expect(onChange).toHaveBeenLastCalledWith({
      range: 'custom',
      from: '2026-01-02T00:00:00.000Z',
      to: '2026-01-03T00:00:00.000Z'
    });
  });

  it('offers statistics presets in dashboard view without changing saved range options', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function ViewFilters() {
      const [filters, setFilters] = useState({ range: 'last_30_days' });
      return (
        <FilterControls
          filters={filters}
          statisticsPresets
          onChange={(next) => {
            onChange(next);
            setFilters(next);
          }}
        />
      );
    }
    render(<ViewFilters />);
    await user.click(screen.getByRole('button', { name: '3M' }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ range: 'custom', from: expect.any(String), to: expect.any(String) })
    );
    expect(screen.getByRole('button', { name: '3M' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: '7D' }));
    expect(screen.getByRole('button', { name: '7D' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows the resolved data period in dashboard view', () => {
    render(
      <DashboardDataPeriod
        filters={{ range: 'custom', from: '2026-11-01T00:00:00Z', to: '2026-12-01T00:00:00Z' }}
      />
    );
    expect(screen.getByText('2026-11-01 → 2026-12-01 UTC')).toBeVisible();
  });

  it('updates section columns using the visual selector', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DashboardEditor
        definition={definition}
        catalog={catalog}
        onChange={onChange}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Section actions for Overview' }));
    expect(screen.getByRole('dialog', { name: 'Section settings' })).toBeVisible();
    const columns = screen.getByRole('group', { name: 'Columns' });
    expect(within(columns).getByRole('button', { name: '2 col' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await user.click(within(columns).getByRole('button', { name: '3 col' }));
    expect(onChange.mock.lastCall[0].sections[0].columns).toBe(3);
  });

  it('shows display options for the selected tile type', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DashboardEditor
        definition={definition}
        catalog={catalog}
        onChange={onChange}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
    await user.click(screen.getByRole('tab', { name: 'Display' }));
    expect(screen.getByRole('switch', { name: 'Show trend' })).toBeChecked();
    expect(screen.queryByRole('switch', { name: 'Show legend' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('switch', { name: 'Compact numbers' }));
    expect(onChange.mock.lastCall[0].sections[0].tiles[0].display.compact_numbers).toBe(true);
    await user.click(screen.getByRole('button', { name: /^Traffic$/ }));
    await user.click(screen.getByRole('tab', { name: 'Display' }));
    expect(screen.getByRole('switch', { name: 'Show legend' })).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Series color' })).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Show trend' })).not.toBeInTheDocument();
  });

  it('applies compact numbers and hides metric trends when requested', () => {
    render(
      <TileContent
        tile={{
          type: 'metric',
          bindings: { value: 'total_requests' },
          display: { compact_numbers: true, show_trend: false }
        }}
        result={{
          rows: [{ total_requests: 12400 }],
          baseline_rows: [{ total_requests: 10000 }],
          columns: catalog.fields,
          coverage: 'complete',
          baseline_coverage: 'complete'
        }}
      />
    );
    expect(screen.getByText('12.4k')).toBeInTheDocument();
    expect(screen.queryByText('+24.0 %')).not.toBeInTheDocument();
  });

  it('stores chart settings only when they differ from defaults', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function Editor() {
      const [draft, setDraft] = useState(structuredClone(definition));
      return (
        <DashboardEditor
          definition={draft}
          catalog={catalog}
          onChange={(next) => {
            setDraft(next);
            onChange(next);
          }}
          onSave={() => {}}
          onCancel={() => {}}
        />
      );
    }
    render(<Editor />);
    await user.click(screen.getByRole('button', { name: /^Traffic$/ }));
    await user.click(screen.getByRole('tab', { name: 'Display' }));
    const gridlines = screen.getByRole('switch', { name: 'Show gridlines' });
    expect(gridlines).toBeChecked();
    await user.click(gridlines);
    expect(onChange.mock.lastCall[0].sections[0].tiles[2].display.show_gridlines).toBe(false);
    await user.click(gridlines);
    expect(onChange.mock.lastCall[0].sections[0].tiles[2].display.show_gridlines).toBeUndefined();
    await user.click(screen.getByRole('switch', { name: 'Show data points' }));
    expect(onChange.mock.lastCall[0].sections[0].tiles[2].display.show_points).toBe(true);
    expect(screen.queryByRole('switch', { name: 'Show center total' })).not.toBeInTheDocument();
  });

  it('duplicates, configures and deletes a tile from its toolbar', async () => {
    const user = userEvent.setup();
    function Editor() {
      const [draft, setDraft] = useState(structuredClone(definition));
      return (
        <DashboardEditor
          definition={draft}
          catalog={catalog}
          onChange={setDraft}
          onSave={() => {}}
          onCancel={() => {}}
        />
      );
    }
    render(<Editor />);
    const original = screen
      .getByRole('button', { name: /^Requests$/ })
      .closest('.dashboard-tile-wrap');
    await user.click(within(original).getByRole('button', { name: 'Duplicate tile' }));
    const copy = screen
      .getByRole('button', { name: 'Requests copy' })
      .closest('.dashboard-tile-wrap');
    await user.click(within(copy).getByRole('button', { name: 'Configure tile' }));
    const settings = screen.getByRole('complementary', { name: 'Selected tile settings' });
    expect(within(settings).getByRole('tab', { name: 'Data' })).toHaveFocus();
    await user.click(within(settings).getByRole('tab', { name: 'Layout' }));
    await user.click(within(settings).getByRole('button', { name: '2 col' }));
    expect(copy).toHaveAttribute('style', expect.stringContaining('--tile-span: 2'));
    await user.click(within(settings).getByRole('switch', { name: 'Override dashboard filters' }));
    expect(within(settings).getByRole('group', { name: 'Date range' })).toBeInTheDocument();
    await user.click(within(copy).getByRole('button', { name: 'Delete tile' }));
    expect(screen.queryByRole('button', { name: 'Requests copy' })).not.toBeInTheDocument();
  });

  it('configures sources in tile settings without a separate datasets section', () => {
    render(
      <DashboardEditor
        definition={definition}
        catalog={catalog}
        onChange={() => {}}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
    expect(screen.getByRole('heading', { name: 'Monthly API Usage' })).toBeVisible();
    expect(screen.queryByText('Datasets (3)')).not.toBeInTheDocument();
    const settings = screen.getByRole('complementary', { name: 'Selected tile settings' });
    expect(within(settings).getByRole('button', { name: 'Dataset' })).toBeVisible();
  });

  it('loads saved datasets from the dashboard Storybook client', async () => {
    const user = userEvent.setup();
    render(
      <DashboardEditor
        definition={definition}
        catalog={catalog}
        client={createDashboardClient()}
        onChange={() => {}}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Dataset' }));
    const dialog = screen.getByRole('dialog', { name: 'Choose a dataset' });
    expect(
      await within(dialog).findByRole('button', { name: /^Endpoint performance/ })
    ).toBeVisible();
  });

  it('cleans up unused source bindings while retaining shared ones', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const draft = structuredClone(definition);
    draft.sections[0].tiles = draft.sections[0].tiles.slice(0, 2);
    render(
      <DashboardEditor
        definition={draft}
        catalog={catalog}
        onChange={onChange}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
    const tile = screen.getByRole('button', { name: /^Requests$/ }).closest('.dashboard-tile-wrap');
    await user.click(within(tile).getByRole('button', { name: 'Delete tile' }));
    expect(onChange.mock.lastCall[0].datasets).toEqual({ overview: draft.datasets.overview });
  });

  it('renders shared datasets and all tile types', () => {
    const datasets = {
      overview: {
        columns: catalog.fields,
        rows: [{ total_requests: 20, success_rate: 0.9, average_response_time: 50 }]
      },
      traffic: { columns: catalog.fields, rows: [{ timestamp: '2026-11-01', requests: 20 }] },
      endpoints: { columns: catalog.fields, rows: [{ path: '/orders', count: 20, avg_ms: 50 }] }
    };
    render(<InspectrDashboardRenderer definition={definition} datasets={datasets} />);
    expect(screen.getByText('90.0%')).toBeInTheDocument();
    expect(screen.getByText('Orders account for the most traffic.')).toBeInTheDocument();
    expect(screen.getByText('Donut chart')).toBeInTheDocument();
    expect(screen.getAllByText('Line chart')).toHaveLength(2);
    expect(screen.getByRole('columnheader', { name: 'Path' }).closest('table')).toHaveTextContent(
      '/orders'
    );
  });

  it('explains unavailable retained ranking metrics', () => {
    render(
      <InspectrDashboardRenderer
        definition={{
          ...definition,
          sections: [
            {
              id: 'rankings',
              title: 'Rankings',
              columns: 1,
              tiles: [
                {
                  id: 'rank',
                  type: 'bar_list',
                  title: 'Paths',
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
            rows: [{ path: '/orders', count: 10, avg_ms: null }],
            coverage: 'partial',
            coverage_details: { reason: 'ranking_metrics_unavailable' }
          }
        }}
      />
    );
    expect(screen.getByText('Some ranking metrics unavailable')).toBeVisible();
  });

  it('inserts a tile and moves it with keyboard-accessible controls', async () => {
    const user = userEvent.setup();
    function Editor() {
      const [draft, setDraft] = useState(structuredClone(definition));
      return (
        <DashboardEditor
          definition={draft}
          catalog={catalog}
          onChange={setDraft}
          onSave={() => {}}
          onCancel={() => {}}
        />
      );
    }
    render(<Editor />);
    await user.click(screen.getAllByRole('button', { name: 'Insert tile' })[0]);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Requests/ }));
    const settings = screen.getByRole('complementary', { name: 'Selected tile settings' });
    await user.click(within(settings).getByRole('tab', { name: 'Display' }));
    expect(within(settings).getByRole('textbox', { name: 'Tile title' })).toHaveValue('Requests');
    await user.click(within(settings).getByRole('tab', { name: 'Layout' }));
    await user.click(within(settings).getByRole('button', { name: 'Move up' }));
    expect(within(settings).getByRole('button', { name: 'Move down' })).toBeEnabled();
  });

  it('replaces type-specific configuration when changing a tile type', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DashboardEditor
        definition={definition}
        catalog={catalog}
        onChange={onChange}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
    await user.click(screen.getByRole('tab', { name: 'Display' }));
    await user.click(screen.getByRole('button', { name: 'Text insight' }));
    const changed = onChange.mock.lastCall[0].sections[0].tiles[0];
    expect(changed.type).toBe('text');
    expect(changed).not.toHaveProperty('dataset');
    expect(changed).not.toHaveProperty('bindings');
  });

  it('searches presets and creates the required dataset when none exists', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const draft = {
      ...definition,
      datasets: {},
      sections: [{ id: 'empty', title: 'Overview', columns: 2, tiles: [] }]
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
    await user.click(screen.getAllByRole('button', { name: 'Insert tile' })[0]);
    const dialog = screen.getByRole('dialog');
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Search tiles' }),
      'latency percentiles'
    );
    await user.click(within(dialog).getByRole('button', { name: /^Latency percentiles/ }));
    const next = onChange.mock.lastCall[0];
    const tile = next.sections[0].tiles[0];
    expect(next.datasets[tile.dataset].source.type).toBe('statistics.buckets');
    expect(tile.bindings.series).toEqual(['p50_ms', 'p95_ms', 'p99_ms']);
  });

  it('adds a suggested tile directly to an empty section', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const draft = {
      ...definition,
      datasets: {},
      sections: [{ id: 'empty', title: 'Overview', columns: 2, tiles: [] }]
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
    await user.click(screen.getByRole('button', { name: 'Error rate' }));
    const next = onChange.mock.lastCall[0];
    const tile = next.sections[0].tiles[0];
    expect(tile.bindings).toEqual({ value: 'error_rate' });
    expect(next.datasets[tile.dataset].source.type).toBe('statistics.overview');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('moves a tile between sections by dragging it onto a section', () => {
    function Editor() {
      const [draft, setDraft] = useState({
        ...structuredClone(definition),
        sections: [
          structuredClone(definition.sections[0]),
          { id: 'other', title: 'Other section', columns: 1, tiles: [] }
        ]
      });
      return (
        <DashboardEditor
          definition={draft}
          catalog={catalog}
          onChange={setDraft}
          onSave={() => {}}
          onCancel={() => {}}
        />
      );
    }
    render(<Editor />);
    const tile = screen.getByRole('button', { name: /^Requests/ }).closest('[draggable]');
    const destination = screen.getByRole('heading', { name: 'Other section' }).closest('section');
    fireEvent.dragStart(tile, { dataTransfer: { setData: () => {} } });
    fireEvent.dragOver(destination);
    fireEvent.drop(destination);
    expect(within(destination).getByRole('button', { name: /^Requests/ })).toBeVisible();
  });

  it('filters a tile by its category and restores all values', async () => {
    const user = userEvent.setup();
    const onDrillDown = vi.fn();
    const window = { from: '2026-11-01T00:00:00Z', to: '2026-12-01T00:00:00Z', tag: 'api' };
    const tile = {
      id: 'ranked',
      type: 'bar_list',
      title: 'Endpoints',
      dataset: 'endpoints',
      bindings: { category: 'path', value: 'count' },
      display: { show_tile_filter: true },
      interactions: { drill_down: { field: 'path' } }
    };
    render(
      <InspectrDashboardRenderer
        definition={{
          ...definition,
          sections: [{ id: 's', title: 'Section', columns: 1, tiles: [tile] }]
        }}
        datasets={{
          endpoints: {
            window,
            rows: [
              { path: '/orders', count: 2 },
              { path: '/customers', count: 1 }
            ],
            columns: catalog.fields
          }
        }}
        onDrillDown={onDrillDown}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Filter Endpoints by path' }));
    await user.click(screen.getByRole('menuitem', { name: '/orders' }));
    expect(screen.queryByText('/customers')).not.toBeInTheDocument();
    expect(onDrillDown).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Filter Endpoints by path' }));
    await user.click(screen.getByRole('menuitem', { name: 'All paths' }));
    expect(screen.getByText('/customers')).toBeVisible();
  });

  it('lets authors opt into tile filters in display settings', async () => {
    const user = userEvent.setup();
    function Editor() {
      const [draft, setDraft] = useState(definition);
      return (
        <DashboardEditor
          definition={draft}
          catalog={catalog}
          onChange={setDraft}
          onSave={() => {}}
          onCancel={() => {}}
        />
      );
    }
    render(<Editor />);
    await user.click(screen.getByRole('button', { name: /^Top endpoints$/ }));
    const settings = screen.getByRole('complementary', { name: 'Selected tile settings' });
    await user.click(within(settings).getByRole('tab', { name: 'Display' }));
    const toggle = within(settings).getByRole('switch', { name: 'Show tile filter' });
    expect(toggle).not.toBeChecked();
    await user.click(toggle);
    expect(toggle).toBeChecked();
    await user.click(toggle);
    expect(toggle).not.toBeChecked();
  });

  it('renders ranked tracks with a secondary count and formatted values', () => {
    render(
      <TileContent
        tile={{
          type: 'bar_list',
          bindings: { category: 'method', value: 'tokens', detail: 'calls' },
          display: { bar_list_style: 'track', series_color: 'purple' }
        }}
        result={{ rows: [{ method: 'tools/list', tokens: 136315, calls: 5 }] }}
      />
    );
    expect(screen.getByText('tools/list')).toHaveTextContent('tools/list (5)');
    expect(screen.getByText('136,315')).toBeInTheDocument();
  });

  it('hides tile filters by default', () => {
    const tile = {
      id: 'ranked',
      type: 'bar_list',
      title: 'Endpoints',
      dataset: 'endpoints',
      bindings: { category: 'path', value: 'count' }
    };
    render(
      <InspectrDashboardRenderer
        definition={{ ...definition, sections: [{ id: 's', title: 'Section', tiles: [tile] }] }}
        datasets={{ endpoints: { rows: [{ path: '/orders', count: 2 }], columns: catalog.fields } }}
      />
    );
    expect(screen.queryByRole('button', { name: /Filter Endpoints/ })).not.toBeInTheDocument();
  });

  it('opens matching operations in a dialog using the selected time window', async () => {
    const user = userEvent.setup();
    const window = { from: '2026-11-01T00:00:00Z', to: '2026-12-01T00:00:00Z', tag: 'api' };
    const listCompact = vi.fn().mockResolvedValue({
      operations: [{ operation_id: 'op-1', method: 'GET', path: '/orders', status: 200 }]
    });
    const client = { operations: { listCompact } };
    const tile = {
      id: 'ranked',
      type: 'bar_list',
      title: 'Endpoints',
      dataset: 'endpoints',
      bindings: { category: 'path', value: 'count' },
      display: { show_tile_filter: true },
      interactions: { drill_down: { field: 'path' } }
    };
    function View() {
      const [selection, setSelection] = useState(null);
      return (
        <>
          <InspectrDashboardRenderer
            definition={{ ...definition, sections: [{ id: 's', title: 'Section', tiles: [tile] }] }}
            datasets={{
              endpoints: { window, rows: [{ path: '/orders', count: 2 }], columns: catalog.fields }
            }}
            onDrillDown={setSelection}
          />
          {selection && (
            <OperationDrillDown
              client={client}
              selection={selection}
              onClose={() => setSelection(null)}
            />
          )}
        </>
      );
    }
    render(<View />);
    await user.click(screen.getByRole('button', { name: 'Filter Endpoints by path' }));
    await user.click(screen.getByRole('menuitem', { name: '/orders' }));
    await user.click(screen.getByRole('button', { name: 'Filter Endpoints by path' }));
    await user.click(screen.getByRole('menuitem', { name: 'View matching operations' }));
    const dialog = screen.getByRole('dialog', { name: 'Operations matching /orders' });
    expect(await within(dialog).findByRole('link', { name: /GET \/orders/ })).toBeVisible();
    expect(listCompact).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/orders',
        since: window.from,
        until: window.to,
        tag: 'api'
      })
    );
  });
});
