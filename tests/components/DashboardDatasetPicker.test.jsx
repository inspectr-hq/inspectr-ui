import React from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import DashboardDatasetPicker from '../../src/components/dashboards/builder/DashboardDatasetPicker.jsx';

const options = [
  {
    key: 'overview',
    label: 'Traffic overview',
    source: { type: 'statistics.overview' },
    fields: [{ name: 'requests', type: 'number' }]
  },
  {
    key: 'snapshot:1:usage',
    label: 'November / usage',
    source: { type: 'snapshot', parameters: { snapshot_id: '1', output: 'usage' } },
    fields: [{ name: 'requests', type: 'number' }]
  }
];

describe('Dashboard dataset picker', () => {
  it('can expand a wide preview and restore the source browser', async () => {
    const query = vi.fn(async () => ({
      rows: [
        {
          requests: 42,
          ...Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`field_${i}`, i]))
        }
      ]
    }));
    const user = userEvent.setup();
    render(
      <DashboardDatasetPicker
        options={options}
        value="overview"
        onChange={() => {}}
        client={{ dashboards: { query } }}
        filters={{ range: 'last_7_days' }}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Dataset' }));
    const sample = await screen.findByRole('region', { name: 'Sample data' });
    expect(sample).toHaveAttribute('tabindex', '0');
    expect(within(sample).getByRole('columnheader', { name: 'field_14' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Expand preview' }));
    expect(screen.getByRole('button', { name: 'Restore view' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await user.click(screen.getByRole('button', { name: 'Restore view' }));
    expect(screen.getByRole('button', { name: 'Expand preview' })).toBeVisible();
  });

  it('groups sources and searches across section labels and fields', async () => {
    const user = userEvent.setup();
    const grouped = [
      ...options,
      {
        key: 'saved:usage',
        label: 'API usage',
        source: { type: 'dataset' },
        detailLabel: 'Custom query',
        fields: [{ name: 'endpoint', type: 'string' }]
      }
    ];
    render(<DashboardDatasetPicker options={grouped} value="overview" onChange={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Dataset' }));
    expect(
      within(screen.getByRole('region', { name: 'Live Telemetry' })).getByText('Traffic overview')
    ).toBeVisible();
    expect(
      within(screen.getByRole('region', { name: 'Saved Datasets' })).getByText('API usage')
    ).toBeVisible();
    expect(
      within(screen.getByRole('region', { name: 'Historical Snapshots' })).getByText(
        'November / usage'
      )
    ).toBeVisible();
    await user.type(screen.getByRole('textbox', { name: 'Search datasets' }), 'endpoint');
    expect(screen.getByRole('region', { name: 'Saved Datasets' })).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Live Telemetry' })).not.toBeInTheDocument();
  });

  it('links saved sources to their read-only views without changing the selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const saved = {
      key: 'local',
      label: 'API usage',
      source: { type: 'dataset', parameters: { dataset_id: 'usage/id' } },
      fields: []
    };
    render(
      <DashboardDatasetPicker options={[...options, saved]} value="overview" onChange={onChange} />
    );
    await user.click(screen.getByRole('button', { name: 'Dataset' }));
    expect(
      screen.queryByRole('link', { name: /Open dataset|Open snapshot/ })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /API usage/ }));
    const dataset = screen.getByRole('link', { name: /Open dataset/ });
    expect(dataset).toHaveAttribute('href', '#analytics/datasets/usage%2Fid');
    expect(dataset).toHaveAttribute('target', '_blank');
    await user.click(screen.getByRole('button', { name: /November \/ usage/ }));
    expect(screen.getByRole('link', { name: /Open snapshot/ })).toHaveAttribute(
      'href',
      '#analytics/snapshots/1'
    );
    expect(onChange).not.toHaveBeenCalled();
  });

  it('cancels the previous preview when switching datasets', async () => {
    let finishFirst;
    const query = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishFirst = resolve;
          })
      )
      .mockResolvedValueOnce({ rows: [{ requests: 42 }] });
    const user = userEvent.setup();
    render(
      <DashboardDatasetPicker
        options={options}
        value="overview"
        onChange={() => {}}
        client={{ dashboards: { query } }}
        filters={{ range: 'last_7_days' }}
      />
    );
    expect(query).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Dataset' }));
    await waitFor(() => expect(query).toHaveBeenCalledTimes(1));
    const signal = query.mock.calls[0][3];
    await user.click(screen.getByRole('button', { name: /November \/ usage/ }));
    expect(signal.aborted).toBe(true);
    expect(await screen.findByRole('cell', { name: '42' })).toBeVisible();
    await act(async () => finishFirst({ rows: [{ requests: 99 }] }));
    expect(screen.queryByRole('cell', { name: '99' })).not.toBeInTheDocument();
  });

  it('previews the candidate with tile filters and leaves the binding unchanged on cancel', async () => {
    const query = vi.fn(async () => ({ rows: [{ requests: 42 }] }));
    const onChange = vi.fn();
    const filters = { range: 'last_7_days' };
    const user = userEvent.setup();
    render(
      <DashboardDatasetPicker
        options={options}
        value="overview"
        onChange={onChange}
        client={{ dashboards: { query } }}
        filters={filters}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Dataset' }));
    await user.type(screen.getByRole('textbox', { name: 'Search datasets' }), 'November');
    await user.click(screen.getByRole('button', { name: /November \/ usage/ }));
    expect(await screen.findByRole('cell', { name: '42' })).toBeVisible();
    expect(query).toHaveBeenCalledWith(
      options[1].source,
      filters,
      false,
      expect.any(AbortSignal),
      expect.any(String)
    );
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps unavailable and empty previews quiet and allows retrying', async () => {
    const query = vi
      .fn()
      .mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValueOnce({ rows: [] });
    const user = userEvent.setup();
    render(
      <DashboardDatasetPicker
        options={options}
        value="overview"
        onChange={() => {}}
        client={{ dashboards: { query } }}
        filters={{ range: 'last_7_days' }}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Dataset' }));
    expect(await screen.findByText('Preview unavailable.')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Refresh preview' }));
    await waitFor(() => expect(screen.getByText('No sample rows available.')).toBeVisible());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
