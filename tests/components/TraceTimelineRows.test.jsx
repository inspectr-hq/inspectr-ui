import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import TraceGroupRow from '../../src/components/tracing/timeline/TraceGroupRow.jsx';
import TraceTimelineMode from '../../src/components/tracing/TraceTimelineMode.jsx';
import { useTraceExplorer } from '../../src/components/tracing/useTraceExplorer.js';
import InspectrContext from '../../src/context/InspectrContext.jsx';
import { normalizeTraceOperation } from '../../src/components/tracing/traceUtils.js';

vi.mock('../../src/components/tracing/useTraceExplorer.js', () => ({
  useTraceExplorer: vi.fn()
}));

const operations = [0, 1].map((index) =>
  normalizeTraceOperation({
    operation_id: `step-${index}`,
    correlation_id: 'trace-1',
    request: {
      method: 'POST',
      path: '/mcp/tools/call',
      timestamp: `2026-11-20T13:58:00.${index}00Z`
    },
    response: { status: 200 },
    timing: { duration: 40 },
    meta: {
      trace: { trace_id: 'trace-1', source: 'mcp' },
      mcp: { method: 'tools/call', category: 'tool', name: `lookup_${index}` }
    }
  })
);
const group = {
  id: 'trace-1',
  label: 'mcp',
  subtitle: '/mcp',
  operations,
  startMs: operations[0].timestampMs,
  durationMs: 140
};

describe('Trace timeline row interactions', () => {
  it('shows full date and time on rows and exposes the timestamp accessibly', async () => {
    const user = userEvent.setup();
    const onOperationSelect = vi.fn();
    render(
      <TraceGroupRow
        group={group}
        isExpanded
        selectedOperationId="step-1"
        onOperationSelect={onOperationSelect}
        baseStart={group.startMs}
        baseDuration={group.durationMs}
      />
    );
    const selected = screen.getByRole('button', { name: /^POST \/mcp\/tools\/call .*lookup_1/ });
    expect(selected).toHaveAttribute('aria-pressed', 'true');
    const time = selected.querySelector('time');
    expect(time).toHaveAttribute('datetime', operations[1].timestamp);
    expect(time).toHaveTextContent('2026-11-20 at 13:58:00.100');
    expect(selected).toHaveAccessibleDescription(/2026-11-20/);
    await user.click(screen.getByRole('button', { name: /^POST \/mcp\/tools\/call .*lookup_0/ }));
    expect(onOperationSelect).toHaveBeenCalledWith('step-0');
    // The existing badge copy action must not change the selected operation.
    await user.click(within(selected).getByText('lookup_1'));
    expect(await navigator.clipboard.readText()).toBe('lookup_1');
    expect(onOperationSelect).toHaveBeenCalledTimes(1);
  });

  it('allows the selected operation group to stay collapsed until the user expands it', async () => {
    const user = userEvent.setup();
    const httpOperation = normalizeTraceOperation({
      operation_id: 'http-step',
      correlation_id: 'http-trace',
      request: { method: 'GET', path: '/health', timestamp: operations[0].timestamp },
      response: { status: 200 },
      timing: { duration: 40 },
      meta: { trace: { trace_id: 'http-trace', source: 'inspectr-directive' } }
    });
    const summary = { trace_id: 'http-trace', sources: ['inspectr-directive'] };
    useTraceExplorer.mockReturnValue({
      supportsTraces: true,
      traceList: [summary],
      traceSummary: summary,
      traceSources: summary.sources,
      normalizedOperations: [httpOperation],
      selectedTraceId: summary.trace_id,
      selectedOperationId: httpOperation.id,
      selectedOperation: httpOperation,
      setSelectedOperationId: vi.fn(),
      timeline: { start: httpOperation.timestampMs, duration: 40 },
      refreshTraceList: vi.fn(),
      refreshTraceDetail: vi.fn()
    });
    render(
      <InspectrContext.Provider value={{}}>
        <TraceTimelineMode />
      </InspectrContext.Provider>
    );
    const collapse = await screen.findByRole('button', {
      name: /^Collapse inspectr-directive .* group$/
    });
    await user.click(collapse);
    expect(
      screen.getByRole('button', { name: /^Expand inspectr-directive .* group$/ })
    ).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: /^GET \/health/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Expand inspectr-directive .* group$/ }));
    expect(screen.getByRole('button', { name: /^GET \/health/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });
  it.each([
    { meta: { total: 25, page: 1, total_pages: 3 }, summaryCount: 24, expected: 25 },
    { meta: { page: 1, total_pages: 1 }, summaryCount: 24, expected: 24 },
    { meta: { page: 1, total_pages: 1 }, summaryCount: undefined, expected: 2 },
    { meta: { total: 0, page: 1, total_pages: 1 }, summaryCount: 24, expected: 0 }
  ])(
    'uses the trace total independently of the loaded page: $expected',
    async ({ meta, summaryCount, expected }) => {
      const user = userEvent.setup();
      const setTraceDetailPage = vi.fn();
      const summary = { trace_id: 'trace-1', operation_count: summaryCount, sources: ['mcp'] };
      useTraceExplorer.mockReturnValue({
        supportsTraces: true,
        traceList: [summary],
        traceSummary: summary,
        traceSources: summary.sources,
        traceDetailMeta: meta,
        traceDetailPage: 1,
        setTraceDetailPage,
        normalizedOperations: operations,
        selectedTraceId: summary.trace_id,
        selectedOperationId: null,
        selectedOperation: null,
        setSelectedOperationId: vi.fn(),
        timeline: { start: group.startMs, duration: 140 },
        refreshTraceList: vi.fn(),
        refreshTraceDetail: vi.fn()
      });
      render(
        <InspectrContext.Provider value={{}}>
          <TraceTimelineMode />
        </InspectrContext.Provider>
      );
      expect(screen.getByText(`${expected} operations`)).toBeVisible();
      if (meta.total_pages > 1) {
        expect(screen.getByText('Page 1 of 3')).toBeVisible();
        expect(screen.getByText('2 operations on this page')).toBeVisible();
        await user.click(
          within(screen.getByRole('navigation', { name: 'Trace operations pagination' })).getByRole(
            'button',
            { name: 'Next' }
          )
        );
        expect(setTraceDetailPage).toHaveBeenCalledWith(2);
        await user.click(screen.getByRole('button', { name: 'Filters for trace operations' }));
        await user.type(screen.getByPlaceholderText('e.g. /mcp'), '/missing-path');
        expect(screen.getByText(`${expected} operations`)).toBeVisible();
        expect(screen.getByText('0 visible operations')).toBeVisible();
        expect(
          screen.queryByRole('navigation', { name: 'Trace operations pagination' })
        ).not.toBeInTheDocument();
      } else {
        expect(
          screen.queryByRole('navigation', { name: 'Trace operations pagination' })
        ).not.toBeInTheDocument();
        expect(screen.queryByText('Page 1 of 1')).not.toBeInTheDocument();
      }
    }
  );
});
