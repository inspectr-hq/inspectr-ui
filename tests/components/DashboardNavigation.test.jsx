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
