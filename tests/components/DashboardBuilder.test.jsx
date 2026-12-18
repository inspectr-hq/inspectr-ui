import React, { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DashboardEditor from '../../src/components/dashboards/builder/DashboardEditor.jsx';
import InspectrDashboardRenderer from '../../src/components/dashboards/builder/InspectrDashboardRenderer.jsx';
import catalog from '../fixtures/dashboard/catalog.json';
import definition from '../fixtures/dashboard/monthly.json';

vi.mock('../../src/components/ui/cartesian-chart.jsx', () => ({
  BarChart: () => <div>Bar chart</div>,
  LineChart: () => <div>Line chart</div>
}));
vi.mock('../../src/components/ui/donut-chart.jsx', () => ({
  DonutChart: () => <div>Donut chart</div>
}));

describe('dashboard builder', () => {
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
    expect(screen.getByRole('table')).toHaveTextContent('/orders');
  });

  it('adds and moves tiles with keyboard-accessible controls', async () => {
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
    await user.click(screen.getByRole('button', { name: 'Add tile' }));
    const tile = screen.getByRole('group', { name: 'Tile 10' });
    await user.click(within(tile).getByRole('button', { name: 'Move tile up' }));
    expect(screen.getByRole('group', { name: 'Tile 9' })).toHaveTextContent('Move tile down');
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
    const tile = screen.getByRole('group', { name: 'Tile 1' });
    await user.selectOptions(within(tile).getByLabelText('Type'), 'text');
    const changed = onChange.mock.lastCall[0].sections[0].tiles[0];
    expect(changed.type).toBe('text');
    expect(changed).not.toHaveProperty('dataset');
    expect(changed).not.toHaveProperty('bindings');
  });

  it('passes the selected dimension and resolved window to drill-down', async () => {
    const user = userEvent.setup();
    const onDrillDown = vi.fn();
    const window = { from: '2026-11-01T00:00:00Z', to: '2026-12-01T00:00:00Z', tag: 'api' };
    const tile = {
      id: 'ranked',
      type: 'bar_list',
      title: 'Endpoints',
      dataset: 'endpoints',
      bindings: { category: 'path', value: 'count' },
      interactions: { drill_down: { field: 'path' } }
    };
    render(
      <InspectrDashboardRenderer
        definition={{ ...definition, sections: [{ id: 's', title: 'Section', columns: 1, tiles: [tile] }] }}
        datasets={{ endpoints: { window, rows: [{ path: '/orders', count: 2 }], columns: catalog.fields } }}
        onDrillDown={onDrillDown}
      />
    );
    await user.selectOptions(screen.getByLabelText('Matching path'), '/orders');
    await user.click(screen.getByRole('button', { name: 'View operations' }));
    expect(onDrillDown).toHaveBeenCalledWith({ field: 'path', value: '/orders', window });
  });
});
