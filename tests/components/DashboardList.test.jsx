import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InspectrDashboardsApp from '../../src/components/dashboards/builder/InspectrDashboardsApp.jsx';
import InspectrContext from '../../src/context/InspectrContext.jsx';
import definition from '../fixtures/dashboard/monthly.json';
import catalog from '../fixtures/dashboard/catalog.json';

describe('Saved dashboards', () => {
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
    expect(within(link).getByText(/11 tiles/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Import JSON' })).toBeEnabled();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Create dashboard' }));
    expect(screen.getByRole('heading', { name: 'Untitled dashboard' })).toBeVisible();
  });
});
