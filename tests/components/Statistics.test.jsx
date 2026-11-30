import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DashBoardApp from '../../src/components/DashBoardApp.jsx';
import DashBoardKpi from '../../src/components/dashboards/DashBoardKpi.jsx';
import InspectrContext from '../../src/context/InspectrContext.jsx';

vi.mock('../../src/components/ui/cartesian-chart', () => ({
  AreaChart: ({ data }) => <pre data-testid="chart-data">{JSON.stringify(data)}</pre>,
  BarChart: ({ data }) => <pre data-testid="chart-data">{JSON.stringify(data)}</pre>
}));
vi.mock('../../src/components/ui/donut-chart', () => ({ DonutChart: () => null }));

const makeClient = () => ({
  stats: {
    getOverview: vi.fn().mockResolvedValue({ data: {
      total_requests: 42, average_response_time: 0, success_rate: 1, error_rate: 0
    } }),
    getBuckets: vi.fn().mockResolvedValue({ data: [{
      timestamp: '2026-11-30T12:00:00Z', requests: 42,
      series: { '2xx': 40, '3xx': 2 }, avg_ms: 0, p95_ms: 0
    }] }),
    aggregateBy: vi.fn().mockResolvedValue({ data: { rows: [] } }),
    getBucketsGroup: vi.fn().mockResolvedValue({ data: [] }),
    deleteOperations: vi.fn().mockResolvedValue({})
  },
  operations: { listTags: vi.fn().mockResolvedValue({ tags: ['env:production', 'env:staging'] }) }
});
const wrap = (client, route) => (
  <InspectrContext.Provider value={{ client }}><DashBoardApp route={route} /></InspectrContext.Provider>
);

describe('Statistics migration', () => {
  it('keeps real zero values distinct from unavailable metrics', () => {
    render(<DashBoardKpi overall={{ total_requests: 0, average_response_time: 0, error_rate: 0 }} />);
    const summary = screen.getByRole('region', { name: 'HTTP summary' });
    expect(within(summary).getByText('0')).toBeVisible();
    expect(within(summary).getByText('0.0%')).toBeVisible();
    expect(within(summary).getByText('—')).toBeVisible();
    expect(summary).not.toHaveTextContent('undefined');
  });
  it('retains redirects and forwards tag, interval and date filters to the original API', async () => {
    const user = userEvent.setup();
    const client = makeClient();
    render(wrap(client, { params: { interval: 'daily', from: '2026-11-29T00:00:00Z', to: '2026-11-30T23:00:00Z' } }));
    await screen.findByRole('region', { name: 'HTTP summary' });
    await user.click(screen.getByRole('combobox', { name: /Filter statistics by tag/ }));
    await user.click(screen.getByRole('option', { name: 'env:production' }));
    await waitFor(() => expect(client.stats.getOverview).toHaveBeenLastCalledWith({
      from: '2026-11-29T00:00:00.000Z', to: '2026-11-30T23:00:00.000Z',
      interval: 'day', tag: 'env:production'
    }));
    await waitFor(() => expect(screen.getAllByTestId('chart-data')[0]).toHaveTextContent('"3xx":2'));
  });
  it('labels both comparison inputs and keeps their queries separate', async () => {
    const user = userEvent.setup();
    const client = makeClient();
    render(wrap(client));
    await screen.findByRole('region', { name: 'HTTP summary' });
    await user.click(screen.getByRole('tab', { name: 'Compare', exact: true }));
    await user.click(screen.getByRole('combobox', { name: /Dataset A:/ }));
    await user.click(screen.getByRole('option', { name: 'env:staging' }));
    await waitFor(() => expect(client.stats.getOverview).toHaveBeenCalledWith(expect.objectContaining({ tag: 'env:staging' })));
    expect(screen.getByRole('combobox', { name: /Dataset B:/ })).toBeVisible();
    expect(screen.getByRole('region', { name: 'Dataset A' })).toBeVisible();
    expect(screen.getByRole('region', { name: 'Dataset B' })).toBeVisible();
  });
  it('validates custom dates and leaves the current range unchanged after cancellation', async () => {
    const user = userEvent.setup();
    const client = makeClient();
    render(wrap(client));
    await screen.findByRole('region', { name: 'HTTP summary' });
    await user.click(screen.getByRole('button', { name: 'Custom', exact: true }));
    const dialog = screen.getByRole('dialog', { name: 'Custom date range' });
    await user.clear(within(dialog).getByLabelText('Start date'));
    await user.type(within(dialog).getByLabelText('Start date'), '2026-12-20');
    await user.click(within(dialog).getByRole('button', { name: 'Apply range' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Start must be before end');
    expect(screen.getByRole('alert')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Today', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });
  it('announces failures, retries, and does not present failed data as zero requests', async () => {
    const user = userEvent.setup();
    const client = makeClient();
    client.stats.getOverview.mockRejectedValueOnce(new Error('Statistics unavailable'));
    render(wrap(client));
    expect(await screen.findByRole('alert')).toHaveTextContent('Statistics unavailable');
    expect(screen.queryByRole('region', { name: 'HTTP summary' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Retry statistics' }));
    expect(await screen.findByRole('region', { name: 'HTTP summary' })).toHaveTextContent('42');
  });
  it('ignores an old range response that arrives after the current request', async () => {
    const user = userEvent.setup();
    const client = makeClient();
    let finishOld;
    client.stats.getOverview.mockImplementationOnce(() => new Promise(resolve => { finishOld = resolve; }));
    render(wrap(client));
    await waitFor(() => expect(client.stats.getOverview).toHaveBeenCalled());
    await user.click(screen.getByRole('button', { name: '7D', exact: true }));
    expect(await screen.findByRole('region', { name: 'HTTP summary' })).toHaveTextContent('42');
    finishOld({ data: { total_requests: 99999 } });
    await waitFor(() => expect(screen.getByRole('region', { name: 'HTTP summary' })).not.toHaveTextContent('99,999'));
  });
});
