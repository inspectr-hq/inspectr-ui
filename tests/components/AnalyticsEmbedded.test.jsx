import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import InspectrEmbeddedApp from '../../src/components/InspectrEmbeddedApp.jsx';
import InspectrContext from '../../src/context/InspectrContext.jsx';

describe('Embedded Analytics', () => {
  it('opens dashboards from the guide and the created example in the embedded shell', async () => {
    const client = {
      operations: { listTags: async () => ({ tags: [] }) },
      analytics: {
        list: async () => [],
        create: async () => ({ id: 'dataset' }),
        createPipeline: async () => ({ id: 'pipeline' }),
        runPipeline: async () => ({ id: 'run', status: 'succeeded', snapshot_id: 'snapshot' })
      },
      dashboards: {
        list: async () => [],
        schema: async () => ({}),
        create: async () => ({ id: 'dashboard' }),
        get: vi.fn().mockRejectedValue(new Error('Dashboard unavailable'))
      }
    };
    const user = userEvent.setup();
    const view = render(
      <InspectrContext.Provider value={{ client }}>
        <InspectrEmbeddedApp moduleOrder={['analytics', 'dashboards']} defaultModule="analytics" />
      </InspectrContext.Provider>
    );
    await user.click(screen.getByRole('link', { name: 'Workflow guide' }));
    await user.click(screen.getByRole('button', { name: 'Open dashboards' }));
    expect(await screen.findByRole('heading', { name: 'Dashboards' })).toBeVisible();
    await user.click(screen.getByRole('tab', { name: 'Analytics' }));
    await user.click(screen.getByRole('link', { name: 'Workflow guide' }));
    await user.click(screen.getByRole('button', { name: 'Create example' }));
    await user.click(await screen.findByRole('button', { name: 'Open dashboard' }));
    expect(screen.getByRole('tab', { name: 'Dashboards' })).toHaveAttribute('aria-selected', 'true');
    expect(client.dashboards.get).toHaveBeenCalledWith('dashboard', expect.anything());
    view.unmount();
  });

  it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }])(
    'leaves modified navigation clicks to the browser: %s',
    (modifiers) => {
      const onRouteChange = vi.fn();
      render(
        <InspectrContext.Provider value={{ client: { analytics: { list: async () => [] } } }}>
          <InspectrEmbeddedApp
            moduleOrder={['analytics']}
            defaultModule="analytics"
            moduleProps={{ analytics: { onRouteChange } }}
          />
        </InspectrContext.Provider>
      );
      let prevented;
      const stopNativeNavigation = (event) => {
        prevented = event.defaultPrevented;
        event.preventDefault();
      };
      document.addEventListener('click', stopNativeNavigation, { once: true });
      fireEvent.click(screen.getByRole('link', { name: 'Pipelines' }), modifiers);
      expect(prevented).toBe(false);
      expect(onRouteChange).not.toHaveBeenCalled();
    }
  );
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
