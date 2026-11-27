// src/components/settings/SettingsInspectr.jsx
import React, { useEffect, useState } from 'react';
import { Separator as Divider } from '../ui/separator';
import { List, ListItem } from '../ui/list';
import { useInspectr } from '../../context/InspectrContext';
import BadgeIndicator from '../BadgeIndicator.jsx';
import CopyButton from '../CopyButton.jsx';
import ServiceStatus from './ServiceStatus.jsx';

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
  const [error, setError] = useState(null);

  const fetchServiceInfo = async () => {
    try {
      setError(null);
      setStatusInfo(null);
      setStoragePolicy(null);
      const [healthData, metricsData] = await Promise.all([
        client.service.getHealth(),
        client.service.getMetrics().catch(() => null)
      ]);
      setStatusInfo(healthData);
      setStoragePolicy(metricsData?.operations?.storage_policy || null);
    } catch (err) {
      console.error('Health error', err);
      setError(err.message);
    }
  };

  const retentionTtl = storagePolicy?.operations_retention_ttl;
  const maxStored = storagePolicy?.operations_max_stored;
  const normalizedRetentionTtl = retentionTtl == null ? '' : String(retentionTtl).trim();
  const hasActiveTtl = normalizedRetentionTtl !== '';
  const retentionTtlLabel = formatRetentionTtl(retentionTtl);
  const normalizedMaxStored = maxStored == null ? '' : String(maxStored).trim();
  const hasActiveMaxStored = true;
  const maxStoredLabel =
    normalizedMaxStored === '' || normalizedMaxStored === '0' ? 'Unlimited' : normalizedMaxStored;

  useEffect(() => {
    fetchServiceInfo();
  }, [apiEndpoint]);

  return (
    <>
      <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
        <div>
          <h2 className="font-semibold text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
            Inspectr
          </h2>
          <p className="mt-1 text-inspectr-default leading-6 text-inspectr-content dark:text-dark-inspectr-content">
            Information about the connected Inspectr service itself.
          </p>
        </div>
        <div className="sm:max-w-3xl md:col-span-2">
          {!statusInfo && !error && <p className="mt-2 text-inspectr-default">Loading…</p>}
          <List className="mt-4 divide-y divide-inspectr-border dark:divide-dark-inspectr-border">
            <ListItem className="py-3 flex justify-between">
              <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                Status
              </span>
              <BadgeIndicator filled="true">{statusInfo?.message ?? 'NOK'}</BadgeIndicator>
            </ListItem>
            <ListItem className="py-3 flex justify-between">
              <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                Version
              </span>
              <span className="text-inspectr-content dark:text-dark-inspectr-content">
                {statusInfo?.version ?? '-'}
              </span>
            </ListItem>
            {statusInfo && (
              <>
                <ListItem className="py-3 flex justify-between">
                  <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                    Running since
                  </span>
                  <span className="text-inspectr-content dark:text-dark-inspectr-content">
                    {new Date(statusInfo.start_time).toLocaleString()}
                  </span>
                </ListItem>
                <ListItem className="py-3 flex justify-between">
                  <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                    Mode
                  </span>
                  <BadgeIndicator variant="neutral">{statusInfo.mode}</BadgeIndicator>
                </ListItem>
                <ListItem className="py-3 flex justify-between">
                  <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                    Proxy URL
                  </span>
                  {proxyEndpoint ? (
                    <div className="flex items-center space-x-2">
                      <span className="text-inspectr-content dark:text-dark-inspectr-content break-all">
                        {proxyEndpoint}
                      </span>
                      <CopyButton textToCopy={proxyEndpoint} showLabel={false} />
                    </div>
                  ) : (
                    <span className="text-inspectr-default dark:text-dark-inspectr-content">
                      Not set
                    </span>
                  )}
                </ListItem>
                {statusInfo?.backend && (
                  <ListItem className="py-3 flex justify-between">
                    <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                      Backend URL
                    </span>
                    <div className="flex items-center space-x-2">
                      <ServiceStatus component="backend" />
                      <span className="text-inspectr-content dark:text-dark-inspectr-content break-all">
                        {statusInfo.backend}
                      </span>
                      <CopyButton textToCopy={statusInfo.backend} showLabel={false} />
                    </div>
                  </ListItem>
                )}
                {statusInfo?.mode === 'mock' && (
                  <ListItem className="py-3 flex justify-between">
                    <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                      Mock URL
                    </span>
                    <div className="flex items-center space-x-2">
                      <ServiceStatus component="mock" />
                      <span className="text-inspectr-content dark:text-dark-inspectr-content break-all">
                        {proxyEndpoint}
                      </span>
                      <CopyButton textToCopy={proxyEndpoint} showLabel={false} />
                    </div>
                  </ListItem>
                )}
                {statusInfo?.mode === 'catch' && (
                  <ListItem className="py-3 flex justify-between">
                    <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                      Catch URL
                    </span>
                    <div className="flex items-center space-x-2">
                      <ServiceStatus component="catch" />
                      <span className="text-inspectr-content dark:text-dark-inspectr-content break-all">
                        {proxyEndpoint}
                      </span>
                      <CopyButton textToCopy={proxyEndpoint} showLabel={false} />
                    </div>
                  </ListItem>
                )}
                <ListItem className="py-3 flex justify-between">
                  <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                    Expose
                  </span>
                  <BadgeIndicator>{statusInfo?.expose ? 'Yes' : 'No'}</BadgeIndicator>
                </ListItem>
                {statusInfo.expose && ingressEndpoint && (
                  <ListItem className="py-3 flex justify-between">
                    <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                      Expose URL
                    </span>
                    <div className="flex items-center space-x-2">
                      <span className="text-inspectr-content dark:text-dark-inspectr-content break-all">
                        {ingressEndpoint}
                      </span>
                      <CopyButton textToCopy={ingressEndpoint} showLabel={false} />
                    </div>
                  </ListItem>
                )}
                <ListItem className="py-3 flex justify-between">
                  <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                    App
                  </span>
                  <BadgeIndicator>{statusInfo?.app ? 'Yes' : 'No'}</BadgeIndicator>
                </ListItem>
              </>
            )}
          </List>
        </div>
      </div>
      <Divider className="my-10" />
      <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
        <div>
          <h2 className="font-semibold text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
            Operations Storage
          </h2>
          <p className="mt-1 text-inspectr-default leading-6 text-inspectr-content dark:text-dark-inspectr-content">
            Active storage policy and current usage.
          </p>
        </div>
        <div className="sm:max-w-3xl md:col-span-2">
          <List className="mt-4 divide-y divide-inspectr-border dark:divide-dark-inspectr-border">
            {hasActiveTtl && (
              <ListItem className="py-3 flex justify-between">
                <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                  Retention Window
                </span>
                <span className="text-inspectr-content dark:text-dark-inspectr-content">
                  {retentionTtlLabel}
                </span>
              </ListItem>
            )}
            {hasActiveMaxStored && (
              <ListItem className="py-3 flex justify-between">
                <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                  Max Operations Stored
                </span>
                <span className="text-inspectr-content dark:text-dark-inspectr-content">
                  {maxStoredLabel}
                </span>
              </ListItem>
            )}
            <ListItem className="py-3 flex justify-between">
              <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                Current Operations Stored
              </span>
              <span className="text-inspectr-content dark:text-dark-inspectr-content">
                {storagePolicy?.operations_stored ?? '0'}
              </span>
            </ListItem>
            <ListItem className="py-3 flex justify-between">
              <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                Current Storage Size
              </span>
              <span className="text-inspectr-content dark:text-dark-inspectr-content">
                {formatBytes(storagePolicy?.storage_bytes)}
              </span>
            </ListItem>
          </List>
        </div>
      </div>
      <Divider className="my-10" />
    </>
  );
}
