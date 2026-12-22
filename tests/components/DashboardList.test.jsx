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
  it('protects edits on cancel and loads the actual latest definition after a conflict', async () => {
    const latestDefinition = { ...definition, name: 'Colleague revision' };
    const client = {
      dashboards: {
        get: vi
          .fn()
          .mockResolvedValueOnce({ id: 'monthly', revision: 1, definition })
          .mockResolvedValue({ id: 'monthly', revision: 2, definition: latestDefinition }),
        schema: vi.fn().mockResolvedValue(catalog),
        query: vi.fn().mockResolvedValue({ data: [] }),
        update: vi.fn().mockRejectedValue(Object.assign(new Error('Conflict'), { status: 409 }))
      },
      operations: { listTags: vi.fn().mockResolvedValue({ tags: [] }) },
      analytics: { list: async () => [], listSnapshots: async () => [] }
    };
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    try {
      const user = userEvent.setup();
      render(
        <InspectrContext.Provider value={{ client }}>
          <InspectrDashboard dashboardId="monthly" />
        </InspectrContext.Provider>
      );
      await user.click(await screen.findByRole('button', { name: 'Edit' }));
      await user.click(screen.getByRole('button', { name: 'Edit dashboard name' }));
      const name = screen.getByRole('textbox', { name: 'Dashboard name' });
      await user.clear(name);
      await user.type(name, 'My draft');
      const title = screen.getByRole('button', { name: 'Cancel' });
      await user.click(title);
      expect(screen.getByRole('button', { name: 'Save dashboard' })).toBeVisible();
      expect(confirm).toHaveBeenCalled();
      await user.click(screen.getByRole('button', { name: 'Save dashboard' }));
      expect(await screen.findByRole('button', { name: 'Load latest revision' })).toBeVisible();
      confirm.mockReturnValue(true);
      await user.click(screen.getByRole('button', { name: 'Load latest revision' }));
      expect(await screen.findByRole('heading', { name: 'Colleague revision' })).toBeVisible();
      await user.click(screen.getByRole('button', { name: 'Save dashboard' }));
      await waitFor(() =>
        expect(client.dashboards.update).toHaveBeenLastCalledWith('monthly', 2, latestDefinition)
      );
    } finally {
      confirm.mockRestore();
    }
  });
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
        list: vi
          .fn()
          .mockResolvedValue([{ id: 'monthly', link: '#dashboards/monthly', definition }]),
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
    const tileCount = definition.sections.reduce(
      (count, section) => count + section.tiles.length,
      0
    );
    expect(link).toHaveTextContent(`${tileCount} tiles`);
    expect(screen.getByRole('button', { name: 'Import JSON' })).toBeEnabled();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Create dashboard' }));
    expect(screen.getByRole('heading', { name: 'Untitled dashboard' })).toBeVisible();
  });
});
