import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InspectrEmbeddedApp from '../../src/components/InspectrEmbeddedApp.jsx';
import InspectrContext from '../../src/context/InspectrContext.jsx';

function renderEmbedded(featureConfig) {
  const client = {
    dashboards: {
      list: vi.fn().mockResolvedValue([]),
      schema: vi.fn().mockResolvedValue({})
    }
  };
  return render(
    <InspectrContext.Provider value={{ client }}>
      <InspectrEmbeddedApp moduleOrder={['detail', 'dashboards']} featureConfig={featureConfig} />
    </InspectrContext.Provider>
  );
}

describe('Dashboard navigation', () => {
  it('returns to the embedded library from a dashboard and after deletion', async () => {
    const record = {
      id: 'd1',
      link: '#dashboards/d1',
      revision: 1,
      definition: {
        schema_version: 1,
        name: 'Example dashboard',
        filters: { range: 'last_calendar_month' },
        datasets: {},
        sections: []
      }
    };
    const client = {
      operations: { listTags: async () => ({ tags: [] }) },
      dashboards: {
        list: vi.fn().mockResolvedValue([record]),
        schema: async () => ({ tiles: {} }),
        get: async () => record,
        delete: vi.fn().mockResolvedValue({})
      }
    };
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const user = userEvent.setup();
    render(
      <InspectrContext.Provider value={{ client }}>
        <InspectrEmbeddedApp moduleOrder={['detail', 'dashboards']} />
      </InspectrContext.Provider>
    );
    const tab = screen.getByRole('tab', { name: 'Dashboards' });
    await user.click(tab);
    const open = async () => user.click(await screen.findByRole('link', { name: /Example dashboard/ }));
    await open();
    await user.click(await screen.findByRole('button', { name: 'All dashboards' }));
    await open();
    await user.click(tab);
    await open();
    await user.click(await screen.findByRole('button', { name: 'Delete dashboard' }));
    expect(await screen.findByRole('heading', { name: 'Dashboards' })).toBeVisible();
    expect(client.dashboards.delete).toHaveBeenCalledWith('d1', 1);
    confirm.mockRestore();
  });
  it('opens the dashboard module from the embedded tabs', async () => {
    renderEmbedded();
    const tab = screen.getByRole('tab', { name: 'Dashboards' });
    await userEvent.setup().click(tab);
    expect(tab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'Dashboards' })).toBeVisible();
    expect(await screen.findByRole('heading', { name: 'No saved dashboards' })).toBeVisible();
  });

  it('respects the dashboard module visibility setting', () => {
    renderEmbedded({ modules: { dashboards: false } });
    expect(screen.queryByRole('tab', { name: 'Dashboards' })).not.toBeInTheDocument();
  });
});
