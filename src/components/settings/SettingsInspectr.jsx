import React, { useEffect, useState } from 'react';
import { useInspectr } from '../../context/InspectrContext';
import { Badge } from '../ui/badge';
import ServiceStatus from './ServiceStatus.jsx';
import { SettingsSection, SettingsRows, SettingRow, SettingsUrl } from './SettingsSection.jsx';

const formatBytes = (value) => {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) return '-';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let size = bytes / 1024;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(size >= 10 ? 1 : 2)} ${units[unitIndex]}`;
};

const formatRetentionTtl = (rawValue) => {
  const normalized = rawValue == null ? '' : String(rawValue).trim();
  if (!normalized) return '';
  if (normalized === '0') return 'Unlimited';

  const durationMatch = normalized.match(/^(\d+)h(\d+)m(\d+)s$/);
  if (!durationMatch) return normalized;

  const totalHours = Number.parseInt(durationMatch[1], 10);
  const minutes = Number.parseInt(durationMatch[2], 10);
  const seconds = Number.parseInt(durationMatch[3], 10);
  if (!Number.isFinite(totalHours) || totalHours < 24) return normalized;

  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const parts = [`${days}d`];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0) parts.push(`${seconds}s`);
  return parts.join(' ');
};

export default function SettingsInspectr() {
  const { apiEndpoint, proxyEndpoint, ingressEndpoint, client } = useInspectr();
  const [statusInfo, setStatusInfo] = useState(null);
  const [storagePolicy, setStoragePolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      setStatusInfo(null);
      setStoragePolicy(null);
      try {
        const [health, metrics] = await Promise.all([
          client.service.getHealth(),
          client.service.getMetrics().catch(() => null)
        ]);
        if (active) {
          setStatusInfo(health);
          setStoragePolicy(metrics?.operations?.storage_policy || null);
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load service information.');
      } finally {
        if (active) setLoading(false);
      }
    }
    if (client?.service) load();
    else {
      setLoading(false);
      setError('Inspectr service is unavailable.');
    }
    return () => {
      active = false;
    };
  }, [apiEndpoint, client]);
  const start = statusInfo?.start_time ? new Date(statusInfo.start_time) : null;
  const status = statusInfo?.message || 'Not reported';
  const maxStored = storagePolicy?.operations_max_stored;
  return (
    <>
      <SettingsSection
        title="Inspectr"
        description="Information about the connected Inspectr service."
      >
        {loading ? (
          <p role="status" className="settings-state">
            Loading…
          </p>
        ) : error ? (
          <p role="alert" className="settings-error">
            {error}
          </p>
        ) : (
          <SettingsRows>
            <SettingRow label="Status">
              <Badge variant={/^(ok|healthy|up)$/i.test(status) ? 'success' : 'secondary'}>
                {status}
              </Badge>
            </SettingRow>
            <SettingRow label="Version">{statusInfo?.version || 'Not reported'}</SettingRow>
            <SettingRow label="Running since">
              {start && !Number.isNaN(start.getTime()) ? start.toLocaleString() : 'Not reported'}
            </SettingRow>
            <SettingRow label="Mode">
              <Badge variant="secondary">{statusInfo?.mode || 'Not reported'}</Badge>
            </SettingRow>
            <SettingRow label="Proxy URL">
              <SettingsUrl value={proxyEndpoint} label="proxy URL" />
            </SettingRow>
            {statusInfo?.backend && (
              <SettingRow label="Backend URL">
                <SettingsUrl value={statusInfo.backend} label="backend URL">
                  <ServiceStatus component="backend" />
                </SettingsUrl>
              </SettingRow>
            )}
            {statusInfo?.mode === 'mock' && (
              <SettingRow label="Mock URL">
                <SettingsUrl value={proxyEndpoint} label="mock URL">
                  <ServiceStatus component="mock" />
                </SettingsUrl>
              </SettingRow>
            )}
            {statusInfo?.mode === 'catch' && (
              <SettingRow label="Catch URL">
                <SettingsUrl value={proxyEndpoint} label="catch URL">
                  <ServiceStatus component="catch" />
                </SettingsUrl>
              </SettingRow>
            )}
            <SettingRow label="Expose">
              <Badge variant="secondary">{statusInfo?.expose ? 'Yes' : 'No'}</Badge>
            </SettingRow>
            {statusInfo?.expose && ingressEndpoint && (
              <SettingRow label="Expose URL">
                <SettingsUrl value={ingressEndpoint} label="expose URL" />
              </SettingRow>
            )}
            <SettingRow label="App">
              <Badge variant="secondary">{statusInfo?.app ? 'Yes' : 'No'}</Badge>
            </SettingRow>
          </SettingsRows>
        )}
      </SettingsSection>
      <SettingsSection
        title="Operations Storage"
        description="Active storage policy and current usage."
      >
        {loading ? (
          <p className="settings-state">Loading storage policy…</p>
        ) : !storagePolicy ? (
          <p className="settings-state">Storage metrics are unavailable.</p>
        ) : (
          <SettingsRows>
            {storagePolicy.operations_retention_ttl != null &&
              storagePolicy.operations_retention_ttl !== '' && (
                <SettingRow label="Retention Window">
                  {formatRetentionTtl(storagePolicy.operations_retention_ttl)}
                </SettingRow>
              )}
            <SettingRow label="Max Operations Stored">
              {maxStored == null || maxStored === ''
                ? 'Not reported'
                : Number(maxStored) === 0
                  ? 'Unlimited'
                  : String(maxStored)}
            </SettingRow>
            <SettingRow label="Current Operations Stored">
              {storagePolicy.operations_stored ?? 'Not reported'}
            </SettingRow>
            <SettingRow label="Current Storage Size">
              {storagePolicy.storage_bytes == null
                ? 'Not reported'
                : formatBytes(storagePolicy.storage_bytes)}
            </SettingRow>
          </SettingsRows>
        )}
      </SettingsSection>
    </>
  );
}
