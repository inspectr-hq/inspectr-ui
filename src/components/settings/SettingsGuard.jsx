import React, { useCallback, useEffect, useState } from 'react';
import { useInspectr } from '../../context/InspectrContext';
import DialogAuthConfig from './DialogAuthConfig.jsx';
import { Button } from '../ui/button';
import { Switch } from '../ui/switch';
import { SettingsSection, SettingsRows, SettingRow, SettingsUrl } from './SettingsSection.jsx';

export default function SettingsGuard() {
  const { apiEndpoint, client } = useInspectr();
  const [authInfo, setAuthInfo] = useState(null);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [authEnabled, setAuthEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authError, setAuthError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    setAuthInfo(null);
    setAuthError('');
    try {
      if (!client?.auth?.getAuthenticationSettings)
        throw new Error('Authentication settings are unavailable.');
      const data = await client.auth.getAuthenticationSettings();
      setAuthInfo(data);
      setAuthEnabled(Boolean(data?.enabled));
    } catch (err) {
      setAuthError(err.message || 'Unable to load authentication settings.');
    } finally {
      setLoading(false);
    }
  }, [apiEndpoint, client]);
  useEffect(() => {
    load();
  }, [load]);
  const save = async (
    secret = authInfo?.secret || '',
    ttl = authInfo?.token_ttl ?? '',
    enabled = authEnabled
  ) => {
    setSaving(true);
    setAuthError('');
    const body = {
      enabled,
      secret,
      token_ttl: ttl !== '' && ttl != null ? parseInt(ttl, 10) : undefined
    };
    try {
      const data = await client.auth.updateAuthenticationSettings(body);
      const updated = { ...authInfo, ...body, ...data };
      setAuthInfo(updated);
      setAuthEnabled(Boolean(updated.enabled));
    } catch (err) {
      setAuthError(err.message || 'Unable to save authentication settings.');
      throw err;
    } finally {
      setSaving(false);
    }
  };
  const toggle = async (next) => {
    const previous = authEnabled;
    setAuthEnabled(next);
    try {
      await save(authInfo.secret || '', authInfo.token_ttl ?? '', next);
    } catch {
      setAuthEnabled(previous);
    }
  };
  const renew = async () => {
    try {
      await save();
    } catch {
      /* The save error is announced in the section. */
    }
  };
  const canUpdate = Boolean(client?.auth?.updateAuthenticationSettings);
  const expiration = authInfo?.auth_token_expiration
    ? new Date(authInfo.auth_token_expiration)
    : null;
  const expirationLabel =
    expiration && !Number.isNaN(expiration.getTime()) && expiration.getUTCFullYear() > 1
      ? expiration.toLocaleString()
      : '-';
  return (
    <>
      <SettingsSection
        title="Backend Authentication Guard"
        description="Use an Inspectr key or token to authenticate requests to your backend."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => setAuthDialogOpen(true)}
            disabled={!authInfo || loading || saving || !canUpdate}
          >
            Configure Authentication
          </Button>
        }
      >
        {loading && (
          <p role="status" className="settings-state">
            Loading authentication settings…
          </p>
        )}
        {authError && (
          <div className="settings-state">
            <p role="alert" className="settings-error">
              {authError}
            </p>
            {!authInfo && (
              <Button type="button" variant="outline" size="sm" onClick={load}>
                Retry
              </Button>
            )}
          </div>
        )}
        {!loading && authInfo && (
          <SettingsRows>
            <SettingRow
              label="Guard Protection"
              description="Require API key authentication on requests."
            >
              <div className="settings-toggle">
                <Switch
                  aria-label="Toggle Authentication Guard"
                  checked={authEnabled}
                  onCheckedChange={toggle}
                  disabled={saving || !canUpdate}
                />
                <span>{authEnabled ? 'Enabled' : 'Disabled'}</span>
                {saving && <span role="status">Saving…</span>}
              </div>
            </SettingRow>
            <SettingRow label="inspectr-auth-key">
              <SettingsUrl value={authInfo.auth_key} label="authentication key" />
            </SettingRow>
            <SettingRow label="inspectr-auth-token">
              <SettingsUrl value={authInfo.auth_token} label="authentication token" />
            </SettingRow>
            <SettingRow label="Expiration">
              {expirationLabel}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={renew}
                disabled={saving || !canUpdate}
              >
                Renew
              </Button>
            </SettingRow>
          </SettingsRows>
        )}
      </SettingsSection>
      <DialogAuthConfig
        open={authDialogOpen}
        onClose={() => setAuthDialogOpen(false)}
        initialSecret={authInfo?.secret || ''}
        initialTtl={String(authInfo?.token_ttl ?? '')}
        onSubmit={(secret, ttl) => save(secret, ttl, authEnabled)}
      />
    </>
  );
}
