import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import InspectrEmbeddedApp from '../../src/components/InspectrEmbeddedApp.jsx';
import InspectrContext from '../../src/context/InspectrContext.jsx';

describe('Embedded Analytics', () => {
  it('exposes Analytics and delegates section navigation to the host', async () => {
    const onRouteChange = vi.fn();
    const client = { analytics: { list: async () => [] } };
    render(
      <InspectrContext.Provider value={{ client }}>
        <InspectrEmbeddedApp
          moduleOrder={['analytics']}
          defaultModule="analytics"
          moduleProps={{ analytics: { onRouteChange } }}
        />
      </InspectrContext.Provider>
    );
    expect(await screen.findByRole('heading', { name: 'Datasets' })).toBeVisible();
    await userEvent.setup().click(screen.getByRole('link', { name: 'Pipelines' }));
    expect(onRouteChange).toHaveBeenCalledWith({
      slug: 'analytics',
      operationId: 'pipelines',
      subTab: undefined
    });
  });

  it('respects disabled Analytics in embedded tabs', () => {
    render(
      <InspectrContext.Provider value={{ client: {} }}>
        <InspectrEmbeddedApp
          moduleOrder={['detail', 'analytics']}
          featureConfig={{ modules: { analytics: false } }}
        />
      </InspectrContext.Provider>
    );
    expect(screen.queryByRole('tab', { name: 'Analytics' })).not.toBeInTheDocument();
  });
});
