import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, renderHook, screen, waitFor } from '@testing-library/react';
import { TileContent } from '../../src/components/dashboards/builder/InspectrDashboardRenderer.jsx';
import { getTileResult, useDashboardData } from '../../src/components/dashboards/builder/useDashboardData.js';

describe('Operation list tile', () => {
  it('links captured requests to their inspection view', () => {
    render(
      <TileContent
        tile={{ type: 'operation_list' }}
        result={{ operations: [{ operation_id: 'a/b', method: 'GET', path: '/orders', status: 500, duration: 42 }] }}
      />
    );
    expect(screen.getByRole('link', { name: /GET.*\/orders.*500.*42 ms/ }))
      .toHaveAttribute('href', '#inspectr/a%2Fb');
  });

  it('inherits dashboard filters and requests only HTTP errors', async () => {
    const tile = { id: 'ops', type: 'operation_list', operation_list: { mode: 'errors', limit: 5 } };
    const definition = { datasets: {}, sections: [{ tiles: [tile] }] };
    const filters = { range: 'custom', from: '2026-01-01T00:00:00Z', to: '2026-01-02T00:00:00Z', tag: 'orders' };
    const client = { operations: { listCompact: vi.fn().mockResolvedValue({ operations: [] }) } };
    const { result } = renderHook(() => useDashboardData(client, definition, filters));
    await waitFor(() => expect(getTileResult(result.current, tile)?.operations).toEqual([]));
    expect(client.operations.listCompact).toHaveBeenCalledWith(expect.objectContaining({
      since: '2026-01-01T00:00:00.000Z',
      until: '2026-01-02T00:00:00.000Z',
      tag: 'orders',
      limit: 5,
      statuses: expect.arrayContaining([400, 500, 599])
    }));
  });
});
