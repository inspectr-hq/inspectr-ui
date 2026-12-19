import React from 'react';
import SettingsApp from '../src/components/SettingsApp';
import InspectrContext from '../src/context/InspectrContext.jsx';
import { createNamespacedStorageAdapter } from '../src/utils/storageAdapter.js';

const createSettingsClient = ({ mode = 'populated', delay = 0 } = {}) => {
  const respond = async (value) => {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    if (mode === 'error') throw new Error('Inspectr service unavailable');
    return value;
  };
  let authSettings = {
    enabled: mode !== 'empty',
    secret: mode === 'empty' ? '' : 'story-secret',
    token_ttl: mode === 'empty' ? 0 : 24,
    auth_key: 'inspectr-story-key',
    auth_token: 'insptr_tok_story_fixture',
    auth_token_expiration: '2027-01-15T12:00:00.000Z'
  };
  let exposeSettings = {
    enabled: false,
    channel: 'acme-staging',
    channel_code: 'ACME42',
    local_url: 'http://localhost:4005',
    public_url: ''
  };
  let mcpConfig = {
    enabled: true,
    public: mode === 'public-mcp',
    local_url: 'http://localhost:4005/mcp',
    public_url: mode === 'public-mcp' ? 'https://acme.inspectr.test/mcp' : ''
  };
  return {
    configure: () => {},
    service: {
      getHealth: () =>
        respond(
          mode === 'empty'
            ? {}
            : {
                message: 'Healthy',
                version: '1.9.3',
                start_time: '2026-01-15T08:00:00Z',
                mode: 'standalone'
              }
        ),
      getMetrics: () =>
        respond(
          mode === 'empty'
            ? {}
            : {
                operations: {
                  storage_policy: {
                    operations_retention_ttl: '168h0m0s',
                    operations_max_stored: 25000,
                    operations_stored: 1842,
                    storage_bytes: 8243812
                  }
                }
              }
        ),
      ping: (component) => respond({ component, status: 'healthy' })
    },
    auth: {
      getAuthenticationSettings: () => respond({ ...authSettings }),
      updateAuthenticationSettings: (value) => {
        if (mode === 'save-error') return Promise.reject(new Error('Authentication update failed'));
        authSettings = { ...authSettings, ...value };
        return respond({ ...authSettings });
      }
    },
    mock: {
      getConfig: () =>
        respond({ status: true, openapi: 'https://api.acme.test/openapi.json', examples: 12 }),
      launch: () => respond({ status: 'ok' })
    },
    expose: {
      getExposeSettings: () => respond(mode === 'empty' ? null : { ...exposeSettings }),
      putExposeSettings: (value) => {
        if (mode === 'save-error') return Promise.reject(new Error('Expose update failed'));
        exposeSettings = {
          ...exposeSettings,
          ...value,
          public_url: value.enabled ? 'https://acme-staging.inspectr.test' : ''
        };
        return respond({ ...exposeSettings });
      }
    },
    mcp: {
      getMCPServerSettings: () => respond(mode === 'empty' ? null : { ...mcpConfig }),
      updateMCPServerSettings: (value) => {
        mcpConfig = { ...mcpConfig, ...value };
        return respond({ ...mcpConfig });
      }
    },
    connectors: {
      list: () => respond([]),
      create: (value) => respond(value),
      update: (_id, value) => respond(value),
      delete: () => respond({ status: 'ok' })
    }
  };
};

const SettingsStory = ({ mode = 'populated', delay = 0, page = 'general' }) => {
  const client = React.useMemo(() => createSettingsClient({ mode, delay }), [mode, delay]);
  const [apiEndpoint, setApiEndpoint] = React.useState('http://localhost:4005/api');
  const [ready, setReady] = React.useState(false);
  const storageAdapter = React.useMemo(
    () => createNamespacedStorageAdapter(`storybook-settings-${mode}-${page}`),
    [mode, page]
  );
  React.useEffect(() => {
    const previous = window.location.hash;
    window.history.replaceState(null, '', `#settings/${page}`);
    setReady(true);
    return () => window.history.replaceState(null, '', previous);
  }, [page]);
  return (
    <InspectrContext.Provider
      value={{
        apiEndpoint,
        setApiEndpoint,
        proxyEndpoint: 'http://localhost:4005',
        client,
        storageAdapter
      }}
    >
      {ready && <SettingsApp />}
    </InspectrContext.Provider>
  );
};

export default {
  title: 'Apps/Settings/SettingsApp',
  component: SettingsApp
};

export const Default = () => <SettingsStory mode="populated" />;
export const Empty = () => <SettingsStory mode="empty" />;
export const Loading = () => <SettingsStory mode="populated" delay={30000} />;
export const ServiceError = () => <SettingsStory mode="error" />;

export const Mock = () => <SettingsStory page="mock" />;
export const MockError = () => <SettingsStory page="mock" mode="error" />;
export const McpServer = () => <SettingsStory page="mcp-server" />;
export const McpServerPublic = () => <SettingsStory page="mcp-server" mode="public-mcp" />;
export const McpUnavailable = () => <SettingsStory page="mcp-server" mode="empty" />;
export const FeaturePreviews = () => <SettingsStory page="previews" />;

export const AuthenticationGuard = () => <SettingsStory page="guard" />;
export const GuardSaveError = () => <SettingsStory page="guard" mode="save-error" />;
export const Expose = () => <SettingsStory page="expose" />;
export const ExposeSaveError = () => <SettingsStory page="expose" mode="save-error" />;
export const ExposeUnavailable = () => <SettingsStory page="expose" mode="empty" />;
