import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { TileContent } from '../../src/components/dashboards/builder/InspectrDashboardRenderer.jsx';
import {
  categoricalGrid,
  histogramBins
} from '../../src/components/dashboards/builder/AdvancedTileContent.jsx';

vi.mock('../../src/components/ui/cartesian-chart.jsx', () => ({
  BarChart: ({ stack, data }) => (
    <div data-testid="bar-chart" data-stacked={String(Boolean(stack))}>
      {JSON.stringify(data)}
    </div>
  ),
  AreaChart: () => null,
  ComboChart: () => null,
  LineChart: () => null
}));

describe('advanced dashboard tiles', () => {
  it('bins observations without losing values at the maximum', () => {
    const bins = histogramBins([0, 1, 2, 10, null, 'invalid']);
    expect(bins).toHaveLength(10);
    expect(bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(4);
    expect(bins[9].count).toBe(1);
    expect(histogramBins([5, 5])).toEqual([{ range: '5', count: 2 }]);
    expect(histogramBins([])).toEqual([]);
  });

  it('sums repeated category cells and renders exact matrix values', () => {
    const rows = [
      { path: '/a', method: 'GET', count: 2 },
      { path: '/a', method: 'GET', count: 3 },
      { path: '/b', method: 'POST', count: 4 }
    ];
    expect(categoricalGrid(rows, 'path', 'method', 'count').cells.get('["/a","GET"]')).toBe(5);
    render(
      <TileContent
        tile={{ type: 'matrix', bindings: { x: 'path', y: 'method', value: 'count' } }}
        result={{ rows }}
      />
    );
    const table = screen.getByRole('table');
    expect(within(table).getByText('5')).toBeInTheDocument();
    expect(within(table).getByText('4')).toBeInTheDocument();
  });

  it('renders heatmaps, chronological events, and stacked bars', () => {
    const { rerender } = render(
      <TileContent
        tile={{ type: 'heatmap', bindings: { x: 'path', y: 'method', value: 'count' } }}
        result={{ rows: [{ path: '/a', method: 'GET', count: 2 }] }}
      />
    );
    expect(screen.getByRole('table', { name: 'Heatmap values' })).toBeInTheDocument();
    rerender(
      <TileContent
        tile={{ type: 'timeline', bindings: { time: 'time', label: 'path' } }}
        result={{
          rows: [
            { time: '2026-02-01T00:00:00Z', path: 'Later' },
            { time: '2026-01-01T00:00:00Z', path: 'Earlier' }
          ]
        }}
      />
    );
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Earlier');
    rerender(
      <TileContent
        tile={{ type: 'stacked_bar', bindings: { x: 'path', series: ['success', 'errors'] } }}
        result={{ rows: [{ path: '/a', success: 2, errors: 1 }] }}
      />
    );
    expect(screen.getByTestId('bar-chart')).toHaveAttribute('data-stacked', 'true');
    rerender(
      <TileContent
        tile={{ type: 'histogram', bindings: { value: 'duration' } }}
        result={{ rows: [{ duration: 10 }, { duration: 20 }] }}
      />
    );
    expect(screen.getByTestId('bar-chart')).toHaveAttribute('data-stacked', 'false');
  });
});
