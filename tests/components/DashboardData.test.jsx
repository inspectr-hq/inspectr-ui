import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useDashboardData } from '../../src/components/dashboards/builder/useDashboardData.js';

describe('dashboard dataset resolution', () => {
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
