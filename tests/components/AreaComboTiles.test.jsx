import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TileContent } from '../../src/components/dashboards/builder/InspectrDashboardRenderer.jsx';
import catalog from '../fixtures/dashboard/catalog.json';

const chart = vi.hoisted(() => vi.fn());
vi.mock('../../src/components/ui/cartesian-chart.jsx', () => {
  const mock = (kind) => (props) => {
    chart(kind, props);
    return <div data-testid={kind} />;
  };
  return {
    AreaChart: mock('area'),
    BarChart: mock('bar'),
    ComboChart: mock('combo'),
    LineChart: mock('line')
  };
});

const rows = [{ timestamp: '2026-11-01T00:00:00Z', requests: 10, success: 9, errors: 1, p95_ms: 120 }];
const show = (tile, columns = catalog.fields) => {
  render(<TileContent tile={tile} result={{ rows, columns }} />);
  return chart.mock.lastCall[1];
};

describe('area and combo tiles', () => {
  it('stacks area series only when requested', () => {
    const tile = { type: 'area', bindings: { x: 'timestamp', series: ['success', 'errors'] } };
    expect(show(tile).stack).toBe(false);
    expect(show({ ...tile, display: { stacked: true } }).stack).toBe(true);
    expect(screen.getAllByTestId('area')).toHaveLength(2);
  });

  it('gives combo lines their own labelled axis and unit', () => {
    const props = show({
      type: 'combo',
      bindings: { x: 'timestamp', bars: ['requests'], lines: ['p95_ms'] }
    });
    expect(props).toMatchObject({
      categories: ['requests'],
      lineCategories: ['p95_ms'],
      secondaryAxis: true
    });
    expect(props.valueFormatter(1200)).toBe('1,200');
    expect(props.lineValueFormatter(120)).toBe('120 ms');
    expect(props.categoryFormatter('requests')).toBe('Requests');
    expect(props.categoryFormatter('p95_ms')).toBe('p95 latency (right axis)');
  });

  it('shares one axis for a known common unit and separates unknown units', () => {
    const tile = {
      type: 'combo',
      bindings: { x: 'timestamp', bars: ['requests'], lines: ['errors'] }
    };
    expect(show(tile).secondaryAxis).toBe(false);
    expect(show(tile, {}).secondaryAxis).toBe(true);
  });
});
