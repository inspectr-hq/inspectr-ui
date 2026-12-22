import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  getTileResult,
  useDashboardData
} from '../../src/components/dashboards/builder/useDashboardData.js';

describe('dashboard dataset resolution', () => {
  it('debounces editor queries while parameter values are being typed', () => {
    vi.useFakeTimers();
    try {
      const query = vi.fn(async () => ({ rows: [] }));
      const client = { dashboards: { query } };
      const filters = { range: 'last_30_days' };
      const definition = (value) => ({
        datasets: { data: { source: { type: 'dataset', parameters: { values: { value } } } } }
      });
      const { rerender, unmount } = renderHook(
        ({ value }) => useDashboardData(client, definition(value), filters, 0, 350),
        { initialProps: { value: 'a' } }
      );
      rerender({ value: 'ab' });
      act(() => vi.advanceTimersByTime(200));
      rerender({ value: 'abc' });
      act(() => vi.advanceTimersByTime(349));
      expect(query).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(1));
      expect(query).toHaveBeenCalledTimes(1);
      expect(query.mock.calls[0][0].parameters.values.value).toBe('abc');
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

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
