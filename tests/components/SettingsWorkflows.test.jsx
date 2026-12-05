import React from 'react';
import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InspectrContext from '../../src/context/InspectrContext.jsx';
import SettingsGuard from '../../src/components/settings/SettingsGuard.jsx';
import SettingsExpose from '../../src/components/settings/SettingsExpose.jsx';
import SettingsConnector from '../../src/components/settings/SettingsConnector.jsx';
import DialogConnectorForm from '../../src/components/settings/DialogConnectorForm.jsx';
import DialogMockLaunch from '../../src/components/settings/DialogMockLaunch.jsx';
import DialogMockConfig from '../../src/components/settings/DialogMockConfig.jsx';

beforeAll(() =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  )
);
afterAll(() => vi.unstubAllGlobals());
const auth = {
  enabled: true,
  secret: 'fixture-secret',
  token_ttl: 0,
  auth_key: 'fixture-key',
  auth_token: 'fixture-token'
};
const connector = {
  status: 'ready',
  record: {
    id: 'c1',
    name: 'Checkout',
    server_url: 'https://acme.test/events',
    enabled: true,
    headers: { Authorization: 'Bearer fixture-token', 'X-Workspace': 'staging' }
  },
  info: { name: 'Receiver', version: '1.0', supported_events: ['operation.created'] },
  actions: [
    {
      type: 'notify',
      label: 'Notify',
      params: [{ name: 'operation_id', type: 'string', required: true }]
    }
  ]
};
function wrap(ui, client) {
  return render(
    <InspectrContext.Provider value={{ client, apiEndpoint: 'api', setToast: vi.fn() }}>
      {ui}
    </InspectrContext.Provider>
  );
}

describe('Settings configuration migration', () => {
  it('rolls Guard protection back after a failed save', async () => {
    const user = userEvent.setup();
    const updateAuthenticationSettings = vi.fn().mockRejectedValue(new Error('Save rejected'));
    wrap(<SettingsGuard />, {
      auth: {
        getAuthenticationSettings: vi.fn().mockResolvedValue(auth),
        updateAuthenticationSettings
      }
    });
    const toggle = await screen.findByRole('switch', { name: 'Toggle Authentication Guard' });
    await user.click(toggle);
    expect(await screen.findByRole('alert')).toHaveTextContent('Save rejected');
    expect(toggle).toBeChecked();
    expect(updateAuthenticationSettings).toHaveBeenCalledWith({
      enabled: false,
      secret: 'fixture-secret',
      token_ttl: 0
    });
  });
  it('keeps a failed authentication draft open, including a zero TTL', async () => {
    const user = userEvent.setup();
    wrap(<SettingsGuard />, {
      auth: {
        getAuthenticationSettings: vi.fn().mockResolvedValue(auth),
        updateAuthenticationSettings: vi.fn().mockRejectedValue(new Error('Save rejected'))
      }
    });
    await screen.findByText('fixture-key');
    await user.click(screen.getByRole('button', { name: 'Configure Authentication' }));
    const dialog = screen.getByRole('dialog', { name: 'Authentication Guard Settings' });
    expect(within(dialog).getByLabelText('TTL (hours, optional)')).toHaveValue(0);
    await user.clear(within(dialog).getByLabelText('Secret'));
    await user.type(within(dialog).getByLabelText('Secret'), 'draft-secret');
    await user.click(within(dialog).getByRole('button', { name: 'Save', exact: true }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Save rejected');
    expect(within(dialog).getByLabelText('Secret')).toHaveValue('draft-secret');
  });
  it('renews a Guard token without changing its configuration', async () => {
    const user = userEvent.setup();
    const updateAuthenticationSettings = vi
      .fn()
      .mockResolvedValue({ ...auth, auth_token: 'renewed-token' });
    wrap(<SettingsGuard />, {
      auth: {
        getAuthenticationSettings: vi.fn().mockResolvedValue(auth),
        updateAuthenticationSettings
      }
    });
    await screen.findByText('fixture-token');
    await user.click(screen.getByRole('button', { name: 'Renew' }));
    expect(await screen.findByText('renewed-token')).toBeVisible();
    expect(updateAuthenticationSettings).toHaveBeenCalledWith({
      enabled: true,
      secret: 'fixture-secret',
      token_ttl: 0
    });
  });
  it('keeps Expose edits local until save and labels channel-only changes accurately', async () => {
    const user = userEvent.setup();
    const settings = {
      enabled: true,
      channel: 'staging',
      channel_code: 'code',
      local_url: 'http://localhost:4005'
    };
    const putExposeSettings = vi
      .fn()
      .mockImplementation(async (value) => ({ ...settings, ...value }));
    wrap(<SettingsExpose />, {
      expose: { getExposeSettings: vi.fn().mockResolvedValue(settings), putExposeSettings }
    });
    const channel = await screen.findByRole('textbox', { name: 'Channel', exact: true });
    await user.clear(channel);
    await user.type(channel, 'production');
    expect(putExposeSettings).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(putExposeSettings).toHaveBeenCalledWith({
      enabled: true,
      channel: 'production',
      channel_code: 'code'
    });
    expect(screen.getByText('Expose settings saved.')).toHaveFocus();
    await user.click(screen.getByRole('switch', { name: 'Toggle expose' }));
    expect(putExposeSettings).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Disable expose' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(channel).toHaveFocus();
    expect(screen.getByRole('switch', { name: 'Toggle expose' })).toBeChecked();
  });
  it('retains a failed Expose draft for retry', async () => {
    const user = userEvent.setup();
    wrap(<SettingsExpose />, {
      expose: {
        getExposeSettings: vi.fn().mockResolvedValue({ enabled: false, channel: 'staging' }),
        putExposeSettings: vi.fn().mockRejectedValue(new Error('Expose update failed'))
      }
    });
    const channel = await screen.findByRole('textbox', { name: 'Channel', exact: true });
    await user.clear(channel);
    await user.type(channel, 'draft');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Expose update failed');
    expect(channel).toHaveValue('draft');
  });
  it('round-trips connector authentication and headers through the compact form', async () => {
    const user = userEvent.setup();
    const submit = vi.fn().mockResolvedValue({});
    render(
      <DialogConnectorForm
        open
        mode="edit"
        initialData={connector.record}
        onClose={vi.fn()}
        onSubmit={submit}
      />
    );
    const dialog = screen.getByRole('dialog', { name: 'Edit Connector' });
    expect(within(dialog).getByLabelText('Bearer Token')).toHaveValue('fixture-token');
    await user.clear(within(dialog).getByLabelText('Server URL'));
    await user.type(within(dialog).getByLabelText('Server URL'), 'https://acme.test/v2');
    await user.click(
      within(dialog).getByRole('button', { name: 'Configure authentication & headers' })
    );
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(submit).toHaveBeenCalledWith({
      name: 'Checkout',
      server_url: 'https://acme.test/v2',
      description: '',
      enabled: true,
      headers: connector.record.headers
    });
  });
  it('retains failed connector form values and announces errors', async () => {
    const user = userEvent.setup();
    render(
      <DialogConnectorForm
        open
        initialData={connector.record}
        onClose={vi.fn()}
        onSubmit={vi.fn().mockRejectedValue(new Error('Connector rejected'))}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Create connector', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Connector rejected');
    expect(screen.getByLabelText('Name')).toHaveValue('Checkout');
  });
  it('retains connector metadata and keeps deletion behind confirmation', async () => {
    const user = userEvent.setup();
    const remove = vi.fn().mockResolvedValue({});
    wrap(<SettingsConnector />, {
      connectors: { list: vi.fn().mockResolvedValue([connector]), delete: remove }
    });
    await screen.findByText('Checkout', { exact: true });
    const details = screen.getByRole('button', { name: 'Details', exact: true });
    await user.click(details);
    expect(details).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('button', { name: 'Actions', exact: true }));
    expect(screen.getByText('operation_id', { exact: true })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Delete connector' }));
    expect(remove).not.toHaveBeenCalled();
    const confirmation = screen.getByRole('dialog', { name: 'Delete connector?' });
    await user.click(within(confirmation).getByRole('button', { name: 'Delete Connector' }));
    expect(remove).toHaveBeenCalledWith('c1');
  });
  it('keeps proxy-mode mock launch behind the restart instructions', async () => {
    window.history.replaceState(null, '', '?openapi=https%3A%2F%2Facme.test%2Fopenapi.json');
    const launch = vi.fn();
    wrap(<DialogMockLaunch />, {
      service: { getHealth: vi.fn().mockResolvedValue({ mode: 'proxy' }) },
      mock: { launch }
    });
    expect(await screen.findByText(/currently running in proxy mode/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Confirm' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy mock launch command' })).toBeVisible();
    expect(launch).not.toHaveBeenCalled();
    window.history.replaceState(null, '', window.location.pathname);
  });
  it('retains the URL after a failed query-driven mock launch', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '?openapi=https%3A%2F%2Facme.test%2Fopenapi.json');
    const launch = vi.fn().mockRejectedValue(new Error('Launch rejected'));
    wrap(<DialogMockLaunch />, {
      service: { getHealth: vi.fn().mockResolvedValue({ mode: 'mock' }) },
      mock: { launch }
    });
    await user.click(await screen.findByRole('button', { name: 'Confirm', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Launch rejected');
    expect(screen.getByLabelText('OpenAPI Spec URL')).toHaveValue('https://acme.test/openapi.json');
    expect(launch).toHaveBeenCalledWith('https://acme.test/openapi.json');
    window.history.replaceState(null, '', window.location.pathname);
  });
  it('keeps failed mock launches editable inside a named modal', async () => {
    const user = userEvent.setup();
    render(
      <DialogMockConfig
        open
        initialUrl="https://acme.test/openapi.json"
        onClose={vi.fn()}
        onSubmit={vi.fn().mockRejectedValue(new Error('Spec unavailable'))}
      />
    );
    const dialog = screen.getByRole('dialog', { name: 'Set OpenAPI URL' });
    await user.click(within(dialog).getByRole('button', { name: 'Launch Mock' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Spec unavailable');
    expect(within(dialog).getByLabelText('OpenAPI Spec URL')).toHaveValue(
      'https://acme.test/openapi.json'
    );
  });
});
