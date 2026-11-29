import React from 'react';
import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InspectrContext from '../../src/context/InspectrContext.jsx';
import ServiceStatus from '../../src/components/settings/ServiceStatus.jsx';
import SettingsApp from '../../src/components/SettingsApp.jsx';
import SettingsApiEndpoint from '../../src/components/settings/SettingsApiEndpoint.jsx';
import SettingsInspectr from '../../src/components/settings/SettingsInspectr.jsx';
import SettingsMock from '../../src/components/settings/SettingsMock.jsx';
import SettingsMcpInfo from '../../src/components/settings/SettingsMcpInfo.jsx';
import SettingsFeaturePreviews from '../../src/components/settings/SettingsFeaturePreviews.jsx';
import { createNamespacedStorageAdapter } from '../../src/utils/storageAdapter.js';

beforeAll(() =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  )
);
afterAll(() => vi.unstubAllGlobals());
function setup(Component, overrides = {}) {
  const value = {
    apiEndpoint: 'http://localhost:4005/api',
    setApiEndpoint: vi.fn(),
    storageAdapter: createNamespacedStorageAdapter('settings-test'),
    client: {
      configure: vi.fn(),
      service: {
        getHealth: vi
          .fn()
          .mockResolvedValue({ message: 'Healthy', version: '1.9.3', mode: 'standalone' }),
        getMetrics: vi.fn().mockResolvedValue({
          operations: {
            storage_policy: {
              operations_retention_ttl: '168h0m0s',
              operations_max_stored: 0,
              operations_stored: 0,
              storage_bytes: 0
            }
          }
        })
      }
    },
    ...overrides
  };
  const rendered = render(
    <InspectrContext.Provider value={value}>
      <Component />
    </InspectrContext.Provider>
  );
  return { ...rendered, value };
}

describe('Settings screen migration contracts', () => {
  it('labels navigation and preserves hash-based deep links with connector gates', async () => {
    const user = userEvent.setup();
    window.location.hash = '#settings/previews';
    setup(SettingsApp);
    expect(screen.getByRole('navigation', { name: 'Settings' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Feature Previews' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.queryByRole('button', { name: 'Connectors' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'General', exact: true }));
    expect(window.location.hash).toBe('#settings/general');
    expect(await screen.findByText('Healthy', { exact: true })).toBeVisible();
  });
  it('saves a normalized endpoint and exposes connection failure without losing the draft', async () => {
    const user = userEvent.setup();
    const { value } = setup(SettingsApiEndpoint);
    await user.clear(screen.getByRole('textbox', { name: 'API endpoint' }));
    await user.type(
      screen.getByRole('textbox', { name: 'API endpoint' }),
      'http://localhost:4567/api///'
    );
    await user.click(screen.getByRole('button', { name: 'Save API Endpoint' }));
    expect(value.setApiEndpoint).toHaveBeenCalledWith('http://localhost:4567/api');
    expect(value.client.configure).toHaveBeenCalledWith({
      apiEndpoint: 'http://localhost:4567/api'
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Endpoint saved');
    value.client.service.getHealth.mockRejectedValueOnce(new Error('Connection refused'));
    await user.click(screen.getByRole('button', { name: 'Save API Endpoint' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot connect');
    expect(screen.getByRole('textbox', { name: 'API endpoint' })).toHaveValue(
      'http://localhost:4567/api///'
    );
  });
  it('retains zero storage values and formats retention without inventing unavailable metrics', async () => {
    const { value, unmount } = setup(SettingsInspectr);
    expect(await screen.findByText('7d', { exact: true })).toBeVisible();
    expect(screen.getByText('Unlimited', { exact: true })).toBeVisible();
    expect(screen.getByText('0 B', { exact: true })).toBeVisible();
    unmount();
    value.client.service.getMetrics.mockRejectedValueOnce(new Error('No metrics'));
    setup(SettingsInspectr, value);
    expect(await screen.findByText('Storage metrics are unavailable.')).toBeVisible();
    expect(screen.queryByText('Unlimited')).not.toBeInTheDocument();
  });
  it('turns mock loading failures into an announced error with retry', async () => {
    const user = userEvent.setup();
    const getConfig = vi
      .fn()
      .mockRejectedValueOnce(new Error('Mock unavailable'))
      .mockResolvedValueOnce({ status: false, examples: 0 });
    setup(SettingsMock, { client: { mock: { getConfig } } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Mock unavailable');
    expect(screen.queryByText('Loading mock info…')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Inactive', { exact: true })).toBeVisible();
    expect(screen.getByText('0', { exact: true })).toBeVisible();
  });
  it('rolls back failed MCP visibility updates and blocks duplicate updates while saving', async () => {
    const user = userEvent.setup();
    let rejectUpdate;
    const updateMCPServerSettings = vi.fn(
      () =>
        new Promise((resolve, reject) => {
          rejectUpdate = reject;
        })
    );
    setup(SettingsMcpInfo, {
      client: {
        mcp: {
          getMCPServerSettings: vi.fn().mockResolvedValue({
            enabled: true,
            public: false,
            local_url: 'http://localhost:4005/mcp'
          }),
          updateMCPServerSettings
        }
      }
    });
    const toggle = await screen.findByRole('switch', { name: 'Toggle public MCP access' });
    await user.click(toggle);
    expect(toggle).toBeDisabled();
    expect(updateMCPServerSettings).toHaveBeenCalledWith({ public: true });
    await act(async () => rejectUpdate(new Error('Visibility update failed')));
    expect(await screen.findByRole('alert')).toHaveTextContent('Visibility update failed');
    expect(toggle).not.toBeChecked();
    expect(toggle).toBeEnabled();
  });
  it('exposes service status and retry as a keyboard-operable named control', async () => {
    const user = userEvent.setup();
    const ping = vi
      .fn()
      .mockResolvedValueOnce({ status: 'healthy' })
      .mockRejectedValueOnce(new Error('Offline'));
    setup(() => <ServiceStatus component="backend" />, { client: { service: { ping } } });
    const check = await screen.findByRole('button', { name: 'Check backend status: healthy' });
    check.focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('button', { name: 'Check backend status: down' })).toBeEnabled();
    expect(ping).toHaveBeenCalledTimes(2);
  });
  it('keeps feature switches named and stable when future features appear', async () => {
    const user = userEvent.setup();
    const { value } = setup(SettingsFeaturePreviews);
    const postman = screen.getByRole('switch', { name: 'Export as Postman Collection' });
    await user.click(postman);
    await waitFor(() =>
      expect(value.storageAdapter.get('feature_preview_feat_export_postman')).toBe('true')
    );
    act(() => value.storageAdapter.set('future', 'true'));
    expect(await screen.findByRole('switch', { name: 'Inspectr Connectors' })).toBeVisible();
    expect(screen.getByRole('switch', { name: 'Export as Postman Collection' })).toBeChecked();
    act(() => value.storageAdapter.remove('future'));
    expect(screen.queryByRole('switch', { name: 'Inspectr Connectors' })).not.toBeInTheDocument();
  });
});
