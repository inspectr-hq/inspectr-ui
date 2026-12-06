import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SettingsPanel from '../../src/components/operations/SettingsPanel.jsx';
import InspectrContext from '../../src/context/InspectrContext';

function renderConnection() {
  const context = {
    apiEndpoint: 'https://api.inspectr.test',
    channel: 'staging',
    channelCode: '',
    connectionStatus: 'connected',
    setApiEndpoint: vi.fn(),
    setChannel: vi.fn(),
    setChannelCode: vi.fn(),
    client: { configure: vi.fn() },
    userInitiatedRegistrationRef: { current: false },
    handleRegister: vi.fn(),
    attemptReRegistration: vi.fn(),
    resetReRegistration: vi.fn()
  };
  render(
    <InspectrContext.Provider value={context}>
      <SettingsPanel placement="header" />
    </InspectrContext.Provider>
  );
  return context;
}

describe('connection form', () => {
  it('saves the normalized endpoint without registering an uncommitted channel draft', async () => {
    const user = userEvent.setup();
    const context = renderConnection();
    await user.click(screen.getByRole('button', { name: 'connected, connection settings' }));
    await user.clear(screen.getByLabelText('Inspectr API endpoint'));
    await user.type(screen.getByLabelText('Inspectr API endpoint'), 'https://api.example.test///');
    await user.clear(screen.getByLabelText('Channel', { exact: true }));
    await user.type(screen.getByLabelText('Channel', { exact: true }), 'draft');
    await user.click(screen.getByRole('button', { name: 'Save endpoint' }));
    expect(context.setApiEndpoint).toHaveBeenCalledWith('https://api.example.test');
    expect(context.client.configure).toHaveBeenCalledWith({
      apiEndpoint: 'https://api.example.test'
    });
    expect(context.handleRegister).toHaveBeenCalledWith('', 'staging', '', true);
  });

  it('registers channel drafts with a masked access code and keeps reconnect independent', async () => {
    const user = userEvent.setup();
    const context = renderConnection();
    await user.click(screen.getByRole('button', { name: 'connected, connection settings' }));
    await user.clear(screen.getByLabelText('Channel', { exact: true }));
    await user.type(screen.getByLabelText('Channel', { exact: true }), 'development');
    expect(screen.getByLabelText('Access code')).toHaveAttribute('type', 'password');
    await user.type(screen.getByLabelText('Access code'), 'test-access');
    await user.click(screen.getByRole('button', { name: 'Register channel' }));
    expect(context.handleRegister).toHaveBeenCalledWith('test-access', 'development', '', true);
    expect(context.userInitiatedRegistrationRef.current).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Reconnect' }));
    expect(context.resetReRegistration).toHaveBeenCalledOnce();
    expect(context.attemptReRegistration).toHaveBeenCalledOnce();
    expect(context.setApiEndpoint).not.toHaveBeenCalled();
  });
});
