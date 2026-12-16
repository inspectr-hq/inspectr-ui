import React from 'react';
import InspectrContext from '../src/context/InspectrContext.jsx';
import SettingsGuard from '../src/components/settings/SettingsGuard.jsx';

const authenticationSettings = {
  enabled: true,
  secret: 'acme-story-secret',
  token_ttl: 24,
  auth_key: 'inspectr-key-acme-staging',
  auth_token: 'insptr_tok_acme_fixture',
  auth_token_expiration: '2027-01-15T12:00:00.000Z'
};

const SettingsGuardStory = ({ mode = 'enabled' }) => {
  const client = React.useMemo(() => {
    let settings = {
      ...authenticationSettings,
      enabled:
        mode !== 'disabled' &&
        mode !== 'disabled-no-expiration' &&
        mode !== 'disabled-zero-expiration',
      ...(mode === 'disabled-no-expiration' ? { auth_token_expiration: null } : {}),
      ...(mode === 'disabled-zero-expiration'
        ? { auth_token_expiration: '0001-01-01T00:17:30.000Z' }
        : {})
    };

    const wait = async () => {
      if (mode === 'loading') await new Promise((resolve) => setTimeout(resolve, 30000));
      if (mode === 'error') throw new Error('Authentication service unavailable');
    };

    return {
      auth: {
        getAuthenticationSettings: async () => {
          await wait();
          return { ...settings };
        },
        updateAuthenticationSettings: async (value) => {
          await wait();
          settings = { ...settings, ...value };
          return { ...settings };
        }
      }
    };
  }, [mode]);

  return (
    <InspectrContext.Provider value={{ apiEndpoint: 'http://localhost:4005/api', client }}>
      <div className="min-h-screen bg-background p-4">
        <SettingsGuard />
      </div>
    </InspectrContext.Provider>
  );
};

export default {
  title: 'Apps/Settings/AuthenticationGuard',
  component: SettingsGuard
};

export const Enabled = () => <SettingsGuardStory mode="enabled" />;
export const Disabled = () => <SettingsGuardStory mode="disabled" />;
export const DisabledWithoutExpiration = () => <SettingsGuardStory mode="disabled-no-expiration" />;
export const DisabledWithZeroExpiration = () => (
  <SettingsGuardStory mode="disabled-zero-expiration" />
);
export const Loading = () => <SettingsGuardStory mode="loading" />;
export const FetchError = () => <SettingsGuardStory mode="error" />;
