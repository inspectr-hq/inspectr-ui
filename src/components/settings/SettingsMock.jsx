import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { useInspectr } from '../../context/InspectrContext';
import DialogMockConfig from './DialogMockConfig.jsx';
import { SettingsSection, SettingsRows, SettingRow } from './SettingsSection.jsx';

export default function SettingsMock() {
  const { client } = useInspectr();
  const [mockInfo, setMockInfo] = useState(null);
  const [mockDialogOpen, setMockDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const fetchMockInfo = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (!client?.mock?.getConfig) throw new Error('Mock settings are unavailable.');
      setMockInfo(await client.mock.getConfig());
    } catch (err) {
      setError(err.message || 'Unable to load mock configuration.');
      setMockInfo(null);
    } finally {
      setLoading(false);
    }
  }, [client]);
  const handleLaunchMock = async (openApiUrl) => {
    await client.mock.launch(openApiUrl);
    await fetchMockInfo();
  };
  useEffect(() => {
    fetchMockInfo();
  }, [fetchMockInfo]);
  return (
    <>
      <SettingsSection
        title="Mock Details"
        description="Information about your mock configuration."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => setMockDialogOpen(true)}
            disabled={!client?.mock?.launch}
          >
            Set OpenAPI
          </Button>
        }
      >
        {loading ? (
          <p role="status" className="settings-state">
            Loading mock info…
          </p>
        ) : error ? (
          <div className="settings-state">
            <p role="alert" className="settings-error">
              {error}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={fetchMockInfo}>
              Retry
            </Button>
          </div>
        ) : mockInfo ? (
          <SettingsRows>
            <SettingRow label="Status">
              <Badge variant={mockInfo.status ? 'success' : 'secondary'}>
                {mockInfo.status ? 'Active' : 'Inactive'}
              </Badge>
            </SettingRow>
            <SettingRow label="OpenAPI Spec">
              {mockInfo.openapi ? (
                <a
                  className="settings-link"
                  href={mockInfo.openapi}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {mockInfo.openapi}
                </a>
              ) : (
                'Not set'
              )}
            </SettingRow>
            <SettingRow label="Examples">{mockInfo.examples ?? 'Not reported'}</SettingRow>
          </SettingsRows>
        ) : (
          <p className="settings-state">No mock configuration is available.</p>
        )}
      </SettingsSection>
      <DialogMockConfig
        open={mockDialogOpen}
        onClose={() => setMockDialogOpen(false)}
        initialUrl={mockInfo?.openapi}
        onSubmit={handleLaunchMock}
      />
    </>
  );
}
