import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AnalyticsDatasets } from '../../src/components/analytics/AnalyticsApp.jsx';

describe('Analytics datasets', () => {
  it('previews a new definition without saving it', async () => {
    const analytics = {
      list: vi.fn().mockResolvedValue([]),
      preview: vi.fn().mockResolvedValue({
        result: { fields: [{ name: 'requests', type: 'number' }], rows: [[42]] },
        truncated: false
      }),
      create: vi.fn()
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    fireEvent.click(screen.getByRole('button', { name: 'New dataset' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Usage' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    await screen.findByText('42');
    expect(analytics.preview).toHaveBeenCalledOnce();
    expect(analytics.create).not.toHaveBeenCalled();
  });

  it('shows dashboard references for saved datasets', async () => {
    const analytics = {
      list: async () => [
        {
          id: 'a',
          name: 'Usage',
          revision: 1,
          definition: { kind: 'statistics', provider: 'statistics.overview' },
          parameters: {},
          fields: []
        }
      ],
      usage: async () => [{ dashboard_id: 'd', name: 'Monthly dashboard' }]
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Usage' }));
    await waitFor(() => expect(screen.getByText('Monthly dashboard')).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Delete' }).disabled).toBe(true);
  });
});
