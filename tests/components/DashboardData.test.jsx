import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  getTileResult,
  useDashboardData
} from '../../src/components/dashboards/builder/useDashboardData.js';

describe('dashboard dataset resolution', () => {
  it('resolves tile overrides separately and shares identical override queries', async () => {
    const query = vi.fn(async (_source, filters) => ({ rows: [{ tag: filters.tag }] }));
    const client = { apiEndpoint: '/api', dashboards: { query } };
    const filters = { range: 'last_30_days', tag: 'all' };
    const tiles = [
      { id: 'a', dataset: 'overview', filters: { range: 'last_7_days', tag: 'api' } },
      { id: 'b', dataset: 'overview', filters: { range: 'last_7_days', tag: 'api' } },
      { id: 'c', dataset: 'overview' }
    ];
    const definition = {
      datasets: { overview: { source: { type: 'statistics.overview', parameters: {} } } },
      sections: [{ id: 's', tiles }]
    };
    const { result } = renderHook(() => useDashboardData(client, definition, filters));
    await waitFor(() =>
      expect(getTileResult(result.current, tiles[0])?.rows).toEqual([{ tag: 'api' }])
    );
    expect(getTileResult(result.current, tiles[0])).toBe(getTileResult(result.current, tiles[1]));
    expect(getTileResult(result.current, tiles[2])?.rows).toEqual([{ tag: 'all' }]);
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('deduplicates sources and shares one timestamp across inherited filters', async () => {
    const query = vi.fn(async () => ({ rows: [] }));
    const client = { apiEndpoint: '/api', dashboards: { query } };
    const definition = {
      datasets: {
        overview: { source: { type: 'statistics.overview', parameters: {} } },
        duplicate: { source: { type: 'statistics.overview', parameters: {} } },
        traffic: { source: { type: 'statistics.buckets', parameters: { interval: 'day' } } }
      }
    };
    const filters = { range: 'last_30_days', tag: 'api' };
    const { result, rerender } = renderHook(
      ({ currentFilters }) => useDashboardData(client, definition, currentFilters),
      { initialProps: { currentFilters: filters } }
    );
    await waitFor(() => expect(result.current.traffic?.rows).toEqual([]));
    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[0][1]).toBe(filters);
    expect(query.mock.calls[1][1]).toBe(filters);
    expect(query.mock.calls[0][4]).toBe(query.mock.calls[1][4]);
    expect(result.current.overview).toBe(result.current.duplicate);
    const next = { ...filters, tag: 'other' };
    rerender({ currentFilters: next });
    await waitFor(() => expect(query).toHaveBeenCalledTimes(4));
    expect(query.mock.calls[3][1]).toBe(next);
  });
});
