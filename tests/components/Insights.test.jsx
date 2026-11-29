import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InspectrContext from '../../src/context/InspectrContext.jsx';
import InsightsApp from '../../src/components/insights/InsightsApp.jsx';
import EndpointCard from '../../src/components/insights/EndpointCard.jsx';
import TimelineMode from '../../src/components/insights/TimelineMode.jsx';
import { normalizeTag } from '../../src/utils/normalizeTags.js';

const live = vi.hoisted(() => ({ records: [], meta: null }));
vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: (_query, _deps, initial) => (Array.isArray(initial) ? live.records : live.meta)
}));
// The real shared charts have dedicated browser coverage. Inspect the data passed to them here.
vi.mock('../../src/components/ui/cartesian-chart', () => ({
  LineChart: ({ data }) => <pre data-testid="endpoint-series">{JSON.stringify(data)}</pre>,
  BarChart: () => null
}));
const endpoint = {
  method: 'GET',
  path: '/v1/inventory',
  count: 0,
  successRate: 100,
  averageDuration: 0,
  p95Duration: 0,
  chartData: [],
  latestStatus: 200
};
const wrap = (ui, client = {}) => (
  <InspectrContext.Provider value={{ client, eventDB: {} }}>{ui}</InspectrContext.Provider>
);
const makeClient = (result) => ({
  operations: {
    summarize: vi.fn().mockResolvedValue(result),
    getSeries: vi.fn().mockResolvedValue({
      series: [{ ts: '2026-11-29T12:00:00Z', duration: 0 }, { ts: '2026-11-29T12:01:00Z' }]
    })
  }
});

beforeEach(() => {
  live.records = [];
  live.meta = null;
});

describe('Insights screen migration', () => {
  it('filters the timeline by tag and restores all operations when cleared', async () => {
    const user = userEvent.setup();
    const base = {
      method: 'GET',
      status: 200,
      duration: 0,
      timestamp: new Date().toISOString(),
      timestampMs: Date.now()
    };
    render(
      wrap(
        <TimelineMode
          operations={[
            { ...base, id: 'staging', path: '/staging', tags: [normalizeTag('env:staging')] },
            {
              ...base,
              id: 'production',
              path: '/production',
              tags: [normalizeTag('env:production')]
            }
          ]}
        />
      )
    );
    const trigger = screen.getByRole('combobox', { name: 'Filter timeline by tag' });
    await user.click(trigger);
    await user.click(screen.getByRole('option', { name: 'env:staging' }));
    expect(screen.getByText('1 operation', { exact: true })).toBeVisible();
    expect(screen.queryByText('/production')).not.toBeInTheDocument();
    await user.click(trigger);
    await user.click(screen.getByRole('option', { name: 'All tags' }));
    expect(screen.getByText('2 operations', { exact: true })).toBeVisible();
  });
  it('shows zero duration and request/error counts as valid summary values', async () => {
    const client = makeClient({
      totals: { totalOperations: 0, totalEndpoints: 0, errorCount: 0, averageDuration: 0 },
      summaries: []
    });
    render(wrap(<InsightsApp />, client));
    const summary = await screen.findByRole('region', { name: 'Traffic summary' });
    await waitFor(() => expect(within(summary).getByText('0 ms')).toBeVisible());
    expect(summary).not.toHaveTextContent('N/A');
  });

  it('preserves series across summary refreshes with reused endpoint arrays and retains gaps', async () => {
    const result = { totals: { totalOperations: 2 }, summaries: [endpoint] };
    const client = makeClient(result);
    const { rerender } = render(wrap(<InsightsApp />, client));
    const series = await screen.findByTestId('endpoint-series');
    expect(series).toHaveTextContent('"duration":0');
    expect(series).toHaveTextContent('"duration":null');
    live.meta = { id: 'next-event' };
    rerender(wrap(<InsightsApp />, client));
    await waitFor(() => expect(client.operations.summarize).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(client.operations.getSeries).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId('endpoint-series')).toHaveTextContent('"duration":0');
  });

  it('retries a failed summary without presenting unknown errors as zero', async () => {
    const user = userEvent.setup();
    const client = makeClient({ totals: { totalOperations: 0 }, summaries: [] });
    client.operations.summarize.mockRejectedValueOnce(new Error('Analytics unavailable'));
    render(wrap(<InsightsApp />, client));
    expect(await screen.findByRole('alert')).toHaveTextContent('Analytics unavailable');
    const summary = screen.getByRole('region', { name: 'Traffic summary' });
    expect(within(summary).getByText('Errors').closest('div')).toHaveTextContent('Unavailable');
    await user.click(screen.getByRole('button', { name: 'Retry summary' }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(client.operations.summarize).toHaveBeenCalledTimes(2);
  });

  it('keeps view deep links and keyboard-operated mode switching', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '#insights?view=list');
    render(wrap(<InsightsApp />, makeClient({ totals: {}, summaries: [] })));
    expect(screen.getByRole('tab', { name: 'List', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await user.click(screen.getByRole('tab', { name: 'Endpoints', exact: true }));
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'List', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(window.location.hash).toBe('#insights?view=list');
  });

  it('does not classify an endpoint with unavailable success data as Critical', () => {
    render(
      <EndpointCard
        endpoint={{
          ...endpoint,
          successRate: undefined,
          averageDuration: undefined,
          p95Duration: undefined
        }}
      />
    );
    expect(screen.queryByText('Critical')).not.toBeInTheDocument();
    expect(screen.getByText('Success rate').closest('div')).toHaveTextContent('Unavailable');
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
  });

  it('retains zero timings and labels chart series for comparison', () => {
    render(
      <EndpointCard
        endpoint={{ ...endpoint, chartData: [{ time: '12:00', duration: 0, baseline: 0 }] }}
      />
    );
    expect(screen.getAllByText('0 ms')).toHaveLength(2);
    expect(screen.getByText('Response time')).toBeVisible();
    expect(screen.getByText('Baseline')).toBeVisible();
  });

  it('validates custom ranges in a labeled dialog and restores focus when cancelled', async () => {
    const user = userEvent.setup();
    const operation = {
      id: 'a',
      method: 'GET',
      status: 200,
      path: '/health',
      duration: 0,
      timestamp: new Date().toISOString(),
      timestampMs: Date.now(),
      tags: []
    };
    render(wrap(<TimelineMode operations={[operation]} />));
    const trigger = screen.getByRole('button', { name: 'Custom', exact: true });
    await user.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Custom date range' });
    const start = within(dialog).getByLabelText('Start date');
    const end = within(dialog).getByLabelText('End date');
    await user.clear(start);
    await user.type(start, '2026-11-30');
    await user.clear(end);
    await user.type(end, '2026-11-29');
    await user.click(within(dialog).getByRole('button', { name: 'Apply range' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Start must be before end');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });
});
