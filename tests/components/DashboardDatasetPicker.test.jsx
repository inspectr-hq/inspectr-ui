import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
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
    await user.click(screen.getByRole('button', { name: 'Preview data' }));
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

  it('shows preview failures and allows retrying', async () => {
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
    await user.click(screen.getByRole('button', { name: 'Preview data' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unavailable');
    await user.click(screen.getByRole('button', { name: 'Preview data' }));
    await waitFor(() =>
      expect(screen.getByText('No rows match the current filters.')).toBeVisible()
    );
  });
});
