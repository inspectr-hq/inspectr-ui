import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InspectrDashboardsApp, {
  InspectrDashboard
} from '../../src/components/dashboards/builder/InspectrDashboardsApp.jsx';
import InspectrContext from '../../src/context/InspectrContext.jsx';
import definition from '../fixtures/dashboard/monthly.json';
import catalog from '../fixtures/dashboard/catalog.json';

describe('Saved dashboards', () => {
  it('refreshes dashboard data and disables the refresh action while updating', async () => {
    let finishQuery;
    const pending = new Promise((resolve) => {
      finishQuery = resolve;
    });
    const client = {
      dashboards: {
        get: vi.fn().mockResolvedValue({ id: 'monthly', revision: 1, definition }),
        schema: vi.fn().mockResolvedValue(catalog),
        query: vi.fn(() => pending)
      },
      operations: { listTags: vi.fn().mockResolvedValue({ tags: [] }) }
    };
    render(
      <InspectrContext.Provider value={{ client }}>
        <InspectrDashboard dashboardId="monthly" />
      </InspectrContext.Provider>
    );
    await screen.findByRole('heading', { name: 'Monthly API Usage' });
    expect(await screen.findByRole('button', { name: 'Updating…' })).toBeDisabled();
    const filters = screen.getByRole('region', { name: 'Dashboard filters' });
    expect(within(filters).getByRole('button', { name: 'Updating…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete dashboard' })).toHaveAttribute(
      'title',
      'Delete dashboard'
    );
    await act(async () => finishQuery({ data: [] }));
    const refresh = await screen.findByRole('button', { name: 'Refresh' });
    const calls = client.dashboards.query.mock.calls.length;
    await userEvent.setup().click(refresh);
    await waitFor(() => expect(client.dashboards.query.mock.calls.length).toBeGreaterThan(calls));
  });

  it('shows dashboard cards and opens the builder from the create action', async () => {
    const client = {
      dashboards: {
        list: vi.fn().mockResolvedValue([{ id: 'monthly', link: '#dashboards/monthly', definition }]),
        schema: vi.fn().mockResolvedValue(catalog)
      }
    };
    render(
      <InspectrContext.Provider value={{ client }}>
        <InspectrDashboardsApp />
      </InspectrContext.Provider>
    );
    const link = await screen.findByRole('link', { name: /Monthly API Usage/ });
    expect(link).toHaveAttribute('href', '#dashboards/monthly');
    expect(within(link).getByText(/12 tiles/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Import JSON' })).toBeEnabled();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Create dashboard' }));
    expect(screen.getByRole('heading', { name: 'Untitled dashboard' })).toBeVisible();
  });
});
