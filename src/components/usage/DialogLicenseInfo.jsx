import React, { useState } from 'react';
import ConfigurationDialog from '../ui/configuration-dialog';
import { Badge } from '../ui/badge';
import LicenseKeyForm from './LicenseKeyForm';
import LicensePlanBadge from './LicensePlanBadge';
import { formatCount } from './usageModel';
import '../../styles/usage.css';

function AnalyticsEntitlements({ analytics }) {
  if (!analytics) return null;
  const formatMiB = (bytes) =>
    typeof bytes === 'number' && Number.isFinite(bytes)
      ? `${formatCount(bytes / 1048576)} MiB`
      : undefined;
  const limit = (resource) =>
    typeof resource?.limit === 'number' ? formatCount(resource.limit) : undefined;
  const scheduling = typeof analytics.scheduling === 'boolean' ? analytics.scheduling : undefined;
  const groups = [
    {
      title: 'Saved analytics',
      entries: [
        ['Dashboards', limit(analytics.dashboards)],
        ['Datasets', limit(analytics.datasets)],
        ['Pipelines', limit(analytics.pipelines)]
      ]
    },
    {
      title: 'Snapshots and automation',
      entries: [
        ['Manual snapshots', 'Included'],
        ['Snapshot storage', formatMiB(analytics.snapshot_storage?.limit)],
        [
          'Pipeline scheduling',
          scheduling === undefined ? undefined : scheduling ? 'Included' : 'Calendar preview only'
        ],
        [
          'Automatic retention',
          scheduling === undefined ? undefined : scheduling ? 'Included' : 'Manual management'
        ]
      ]
    }
  ];
  return (
    <section className="usage-license-section" aria-label="Analytics entitlements">
      <h3>Analytics entitlements</h3>
      <div className="usage-entitlements">
        {groups.map(({ title, entries }) => (
          <section key={title} className="usage-entitlement" aria-label={`${title} entitlements`}>
            <header>
              <h4>{title}</h4>
            </header>
            <dl>
              {entries
                .filter(([, value]) => value !== undefined)
                .map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
            </dl>
          </section>
        ))}
      </div>
    </section>
  );
}

export default function DialogLicenseInfo({ open, onClose, license, onRefresh }) {
  const [busy, setBusy] = useState(false);
  const meta = license?.license || {};
  const dateTime = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? null
      : date.toLocaleString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          timeZoneName: 'short'
        });
  };
  const expiration = Date.parse(meta.expires_at),
    grace = Date.parse(meta.grace_until),
    now = Date.now();
  const expired = Number.isFinite(expiration) && now > expiration;
  const inGrace = meta.in_grace === true || (expired && Number.isFinite(grace) && now <= grace);
  const status = inGrace
    ? 'In grace'
    : expired
      ? 'Expired'
      : Number.isFinite(expiration)
        ? 'Active'
        : 'Unknown';
  const fmt = (value) => (typeof value === 'boolean' ? (value ? 'Yes' : 'No') : (value ?? 'N/A'));
  const fields = [
    ['Plan', meta.plan || 'N/A'],
    ['Status', status],
    ['Issuer', meta.issuer || 'N/A'],
    ['Subject', meta.subject || 'N/A'],
    ['Last updated', dateTime(meta.updated_at) || 'N/A'],
    ['Starts', dateTime(meta.starts_at) || 'N/A'],
    ['Expires', dateTime(meta.expires_at) || 'N/A'],
    ...(meta.grace_until ? [['Grace until', dateTime(meta.grace_until) || 'N/A']] : [])
  ];
  return (
    <ConfigurationDialog
      open={open}
      title="License overview"
      description="Plan, validity and effective feature entitlements for this installation."
      size="wide"
      onClose={onClose}
      busy={busy}
      dismissible={!busy}
    >
      <dl className="usage-license-metadata">
        {fields.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              {name === 'Plan' ? (
                <LicensePlanBadge plan={meta.plan} />
              ) : name === 'Status' ? (
                <Badge
                  variant={
                    expired && !inGrace
                      ? 'destructive'
                      : inGrace
                        ? 'warning'
                        : status === 'Active'
                          ? 'success'
                          : 'secondary'
                  }
                >
                  {value}
                </Badge>
              ) : (
                value
              )}
            </dd>
          </div>
        ))}
      </dl>
      <section className="usage-license-section" aria-label="License features">
        <h3>Feature entitlements</h3>
        {Object.keys(license?.features || {}).length ? (
          <div className="usage-entitlements">
            {Object.entries(license.features).map(([name, raw]) => {
              const info = raw || {},
                usage = license?.usage?.features?.[name] || {};
              const title = name === 'mcp' ? 'MCP' : name.charAt(0).toUpperCase() + name.slice(1);
              const entries = [
                ['Effective enabled', info.effective_enabled],
                ['Effective limit', info.effective_limit],
                ['Licensed enabled', info.licensed_enabled],
                ['Licensed limit', info.licensed_limit],
                ['Default limit', info.default_limit],
                ['Unlimited', info.unlimited],
                ['Used', usage.used ?? info.used],
                [
                  'Remaining',
                  info.unlimited
                    ? 'Unlimited'
                    : (usage.remaining ??
                      info.remaining ??
                      ('remaining' in usage || 'remaining' in info ? 'N/A' : undefined))
                ],
                ['Window', usage.window ?? info.window],
                ['Period start', dateTime(usage.period_start ?? info.period_start) || undefined],
                ['Period end', dateTime(usage.period_end ?? info.period_end) || undefined]
              ];
              return (
                <section
                  key={name}
                  aria-label={`${title} entitlement`}
                  className="usage-entitlement"
                >
                  <header>
                    <h4>{title}</h4>
                    {info.unlimited && <Badge variant="success">Unlimited</Badge>}
                  </header>
                  <dl>
                    {entries
                      .filter(([, value]) => value !== undefined)
                      .map(([label, value]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{typeof value === 'number' ? formatCount(value) : fmt(value)}</dd>
                        </div>
                      ))}
                  </dl>
                </section>
              );
            })}
          </div>
        ) : (
          <p className="usage-caption">No feature entitlements available.</p>
        )}
      </section>
      <AnalyticsEntitlements analytics={license?.analytics} />
      {onRefresh && (
        <section className="usage-license-section" aria-label="Refresh license">
          <h3>Refresh license</h3>
          {open && <LicenseKeyForm onPending={setBusy} onSubmit={onRefresh} />}
        </section>
      )}
    </ConfigurationDialog>
  );
}
