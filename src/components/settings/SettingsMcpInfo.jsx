// src/components/settings/SettingsMcpInfo.jsx
import React, { useCallback, useEffect, useState } from 'react';
import { useInspectr } from '../../context/InspectrContext';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Switch } from '../ui/switch';
import { SettingsSection, SettingsRows, SettingRow, SettingsUrl } from './SettingsSection.jsx';
import McpClientConfigurations from './McpClientConfigurations.jsx';

export default function SettingsMcpInfo() {
  const { client } = useInspectr();
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [publicMcpEnabled, setPublicMcpEnabled] = useState(false);

  const loadMcpSettings = useCallback(async () => {
    if (!client?.mcp?.getMCPServerSettings) {
      setInfo(null);
      setLoading(false);
      return;
    }
    try {
      setError('');
      setLoading(true);
      const data = await client.mcp.getMCPServerSettings();
      setInfo(data);
      setPublicMcpEnabled(Boolean(data?.public));
    } catch (err) {
      console.error('Failed to load MCP server settings', err);
      setInfo(null);
      setError(err.message || 'Failed to load MCP server info');
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    loadMcpSettings();
  }, [loadMcpSettings]);

  const handleTogglePublic = async (nextValue) => {
    if (!client?.mcp?.updateMCPServerSettings) return;
    const previousValue = publicMcpEnabled;
    setPublicMcpEnabled(nextValue);
    setSaving(true);
    setError('');
    try {
      const updated = await client.mcp.updateMCPServerSettings({ public: nextValue });
      setInfo(updated);
      setPublicMcpEnabled(Boolean(updated?.public));
    } catch (err) {
      console.error('Failed to update MCP public exposure', err);
      setPublicMcpEnabled(previousValue);
      setError(err.message || 'Failed to update MCP server visibility');
    } finally {
      setSaving(false);
    }
  };

  const mcp = info || {};
  const localUrl = mcp?.local_url || mcp?.url || '';
  const publicUrl = mcp?.public_url || '';
  const serverEnabled = mcp?.enabled ?? Boolean(localUrl);
  const statusLabel = serverEnabled ? 'Active' : 'Inactive';
  const publicUrlText = publicUrl
    ? publicUrl
    : publicMcpEnabled
      ? 'Activating public MCP access…'
      : '-';

  return (
    <SettingsSection
      title="MCP Server"
      description="Connection details for Inspectr's built-in MCP server."
    >
      {loading && (
        <p role="status" className="settings-state">
          Loading MCP server info…
        </p>
      )}
      {error && (
        <div className="settings-state">
          <p role="alert" className="settings-error">
            {error}
          </p>
          {!info && (
            <Button type="button" variant="outline" size="sm" onClick={loadMcpSettings}>
              Retry
            </Button>
          )}
        </div>
      )}
      {info ? (
        <>
          <SettingsRows>
            <SettingRow label="Status">
              <Badge variant={serverEnabled ? 'success' : 'secondary'}>{statusLabel}</Badge>
            </SettingRow>
            <SettingRow
              label="Public access"
              description="Allow external agents to connect through the public Inspectr MCP endpoint."
            >
              <div className="settings-toggle">
                <Switch
                  checked={publicMcpEnabled}
                  onCheckedChange={handleTogglePublic}
                  disabled={saving || loading || !client?.mcp?.updateMCPServerSettings}
                  aria-label="Toggle public MCP access"
                />
                <span>{publicMcpEnabled ? 'Enabled' : 'Local only'}</span>
                {saving && (
                  <span role="status" className="settings-muted">
                    Saving…
                  </span>
                )}
              </div>
            </SettingRow>
            <SettingRow
              label="Local URL"
              description="For clients on the same network as your Inspectr instance."
            >
              <SettingsUrl value={localUrl} label="local MCP URL" />
            </SettingRow>
            <SettingRow
              label="Public URL"
              description="For external MCP clients after enabling public access."
            >
              {publicUrl ? (
                <SettingsUrl value={publicUrl} label="public MCP URL" />
              ) : (
                <span className="settings-muted">{publicUrlText}</span>
              )}
            </SettingRow>
          </SettingsRows>
          <McpClientConfigurations localUrl={localUrl} publicUrl={publicUrl} />
        </>
      ) : (
        !loading && !error && <p className="settings-state">MCP server settings are unavailable.</p>
      )}
    </SettingsSection>
  );
}
