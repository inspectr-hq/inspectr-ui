import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import TraceTimelineHeader from '../../src/components/tracing/timeline/TraceTimelineHeader.jsx';
import TraceMetadata from '../../src/components/tracing/timeline/TraceMetadata.jsx';

describe('Trace overview controls', () => {
  it('exposes the active filter count and disables refresh while loading', async () => {
    const user = userEvent.setup();
    const onOpenFilters = vi.fn();
    const onRefresh = vi.fn();
    render(
      <TraceTimelineHeader
        operationCount={3}
        traceSources={['mcp']}
        activeFiltersCount={2}
        onOpenFilters={onOpenFilters}
        onRefresh={onRefresh}
        isRefreshing
      />
    );
    await user.click(screen.getByRole('button', { name: 'Filters 2 for trace operations' }));
    expect(onOpenFilters).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Refreshing trace' })).toBeDisabled();
    expect(screen.getByText('3 operations')).toBeVisible();
  });
  it('keeps token zero values and only shows pagination context when there are multiple pages', () => {
    const props = {
      traceSummary: {
        trace_id: 'trace-1',
        first_seen: '2026-11-20T13:58:00Z',
        last_seen: '2026-11-20T13:58:01Z'
      },
      traceDurationMs: 1000,
      operationCount: 3,
      tokenTotals: { request: 0, response: 32, total: 32 }
    };
    const { rerender } = render(
      <TraceMetadata {...props} traceDetailMeta={{ page: 1, total_pages: 1 }} />
    );
    expect(screen.getByText('Request 0')).toBeVisible();
    expect(screen.queryByText(/Page 1 of 1/)).not.toBeInTheDocument();
    expect(screen.getByText('First step')).toBeVisible();
    rerender(<TraceMetadata {...props} traceDetailMeta={{ page: 2, total_pages: 4 }} />);
    expect(screen.getByText('Page 2 of 4')).toBeVisible();
  });
  it('distinguishes filtered visible operations without showing single-page pagination', () => {
    render(
      <TraceMetadata
        traceSummary={{ trace_id: 'trace-1' }}
        traceDetailMeta={{ page: 1, total_pages: 1 }}
        operationCount={1}
        hasActiveFilters
      />
    );
    expect(screen.getByText('1 visible operation')).toBeVisible();
    expect(screen.queryByText(/Page 1 of 1/)).not.toBeInTheDocument();
  });
});
