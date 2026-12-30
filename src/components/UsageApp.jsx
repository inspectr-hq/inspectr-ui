import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  RiArrowRightUpLine,
  RiDashboardLine,
  RiInformationLine,
  RiKey2Line,
  RiRefreshLine,
  RiStackLine
} from '@remixicon/react';
import { useInspectr } from '../context/InspectrContext';
import { Button } from './ui/button';
import { BarList } from './ui/bar-list';
import StatisticsPanel, { StatisticsSection } from './dashboards/StatisticsPanel';
import UsageMetrics from './usage/UsageMetrics';
import UsageOperationCard from './usage/UsageOperationCard';
import LicensePlanBadge from './usage/LicensePlanBadge';
import UsageQuota from './usage/UsageQuota';
import { count, formatCount, sumCounts, dateText, entitlement } from './usage/usageModel';
import DialogLicense from './usage/DialogLicense';
import DialogLicenseInfo from './usage/DialogLicenseInfo';
import '../styles/usage.css';
import rulesIcon from '../assets/icons/bolt.svg';
import mcpIcon from '../assets/icons/mcp.svg';
import connectionsIcon from '../assets/icons/connections.svg';
import featuresIcon from '../assets/icons/operations.svg';

function UsageHeading({ icon, Icon, children }) {
  return (
    <span className="usage-panel-title">
      {Icon ? (
        <Icon className="size-4 shrink-0" aria-hidden="true" />
      ) : (
        <span
          className="usage-panel-icon"
          aria-hidden="true"
          style={{ maskImage: `url("${icon}")`, WebkitMaskImage: `url("${icon}")` }}
        />
      )}
      {children}
    </span>
  );
}

export default function UsageApp() {
  const { client, setToast } = useInspectr();
  const [metrics, setMetrics] = useState(null);
  const [license, setLicense] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [licenseUnavailable, setLicenseUnavailable] = useState(false);
  const [dialog, setDialog] = useState(null);
  const request = useRef(0);
  const load = useCallback(
    async (initial = false) => {
      const id = ++request.current;
      if (initial) {
        setLoading(true);
        setMetrics(null);
        setLicense(null);
      } else setRefreshing(true);
      try {
        if (!client?.service?.getMetrics) throw new Error('Connect to Inspectr to load usage.');
        const [nextMetrics, licenseResult] = await Promise.all([
          client.service.getMetrics(),
          client.service.getLicense
            ? client.service
                .getLicense()
                .then((value) => ({ value }))
                .catch(() => ({ unavailable: true }))
            : Promise.resolve({ unavailable: true })
        ]);
        if (request.current !== id) return;
        setMetrics(nextMetrics || {});
        setLicense(licenseResult.value || null);
        setLicenseUnavailable(!!licenseResult.unavailable || !licenseResult.value);
        setError('');
      } catch (err) {
        if (request.current === id) setError(err.message || 'Failed to load usage.');
      } finally {
        if (request.current === id) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [client]
  );
  useEffect(() => {
    load(true);
    return () => {
      request.current++;
    };
  }, [load]);
  const applyLicense = async (key) => {
    if (!client?.service?.putLicense)
      throw new Error('License updates are unavailable on this connection.');
    await client.service.putLicense(key);
    setToast?.({ message: 'License updated', subMessage: 'License applied successfully.' });
    await load();
  };
  const totals = metrics?.generic?.totals || {};
  const operations = metrics?.operations || {};
  const rules = metrics?.rules || {};
  const mcp = totals.mcp || {};
  const features = totals.features || {};
  const rawFeatures = metrics?.features || {};
  const connections = totals.sse || {};
  const rulesUsed =
    count(totals.rules?.definitions) ??
    count(rules.definitions_total) ??
    count(license?.usage?.features?.rules?.used);
  const mcpUsed = count(license?.usage?.features?.mcp?.used) ?? count(mcp.requests);
  const mcpQuota = entitlement(license?.features?.mcp, license?.usage?.features?.mcp, mcpUsed);
  const rulesQuota = entitlement(
    license?.features?.rules,
    license?.usage?.features?.rules,
    rulesUsed
  );
  const plan = license?.license?.plan || metrics?.mcp?.plan;
  const since = dateText(metrics?.meta?.installed_at);
  const operationGroups = [
    {
      title: 'Requests',
      kind: 'requests',
      total: 'total_requests',
      local: 'requests_local',
      ingress: 'requests_ingress'
    },
    {
      title: 'Responses',
      kind: 'responses',
      total: 'total_responses',
      local: 'responses_local',
      ingress: 'responses_ingress'
    },
    {
      title: 'Event frames',
      kind: 'frames',
      total: 'total_event_frames',
      local: 'event_frames_local',
      ingress: 'event_frames_ingress'
    }
  ];
  const updating = loading || refreshing;
  return (
    <section className="usage-shell" aria-label="Workspace usage" aria-busy={updating || undefined}>
      <header className="usage-page-header">
        <div>
          <h1>Usage Overview</h1>
          <p>
            {since
              ? `Workspace activity since ${since}.`
              : 'Workspace activity and feature allowances.'}
          </p>
        </div>
        <div className="usage-actions">
          <Button
            size="sm"
            variant="outline"
            disabled={loading || !license}
            onClick={() => setDialog('info')}
          >
            <RiInformationLine data-icon="inline-start" />
            License details
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={updating || !client?.service?.putLicense}
            onClick={() => setDialog('update')}
          >
            <RiKey2Line data-icon="inline-start" />
            Update license
          </Button>
          <Button size="sm" variant="outline" disabled={updating} onClick={() => load()}>
            <RiRefreshLine data-icon="inline-start" />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </Button>
        </div>
      </header>
      {loading ? (
        <p role="status" className="usage-state">
          Loading usage…
        </p>
      ) : (
        <>
          {error && (
            <div role="alert" className="usage-error">
              <p>{error}</p>
              <Button size="sm" variant="outline" disabled={refreshing} onClick={() => load()}>
                Retry
              </Button>
            </div>
          )}
          {metrics && (
            <div className="usage-content">
              <div className="usage-plan">
                <div>
                  <LicensePlanBadge plan={plan} />
                  <span>Current workspace plan</span>
                </div>
                <Button asChild size="sm" variant="ghost">
                  <a href="https://inspectr.dev/pricing" target="_blank" rel="noreferrer noopener">
                    Compare plans
                    <RiArrowRightUpLine data-icon="inline-end" />
                  </a>
                </Button>
              </div>
              {licenseUnavailable && (
                <p role="status" className="usage-caption">
                  License details unavailable. Usage counters remain available.
                </p>
              )}
              <StatisticsSection
                title="Operations"
                description="Captured traffic by source. Counts cover this installation."
                columns={3}
              >
                {operationGroups.map((group) => {
                  const local = count(operations[group.local]),
                    ingress = count(operations[group.ingress]);
                  return (
                    <UsageOperationCard
                      key={group.title}
                      title={group.title}
                      kind={group.kind}
                      total={count(operations[group.total]) ?? sumCounts(local, ingress)}
                      proxy={local}
                      ingress={ingress}
                    />
                  );
                })}
              </StatisticsSection>
              <StatisticsSection
                title="Feature allowances"
                description="Entitlements and activity for Rules and the Inspectr MCP server."
              >
                <StatisticsPanel title={<UsageHeading icon={rulesIcon}>Rules</UsageHeading>}>
                  <UsageQuota name="Rules" quota={rulesQuota} noun="rules defined" />
                  <UsageMetrics
                    label="Rule activity"
                    items={[
                      { name: 'Definitions', value: rulesUsed },
                      {
                        name: 'Rules executed',
                        value:
                          count(totals.rules?.actions_executed) ?? count(rules.actions_executed)
                      },
                      { name: 'Actions triggered', value: totals.rules?.actions_triggered },
                      { name: 'History processed', value: totals.rules?.apply_processed },
                      { name: 'History updated', value: totals.rules?.apply_updated }
                    ]}
                  />
                  <h4 className="usage-subheading">Actions by type</h4>
                  {Object.keys(rules.actions_by_type || {}).length ? (
                    <BarList
                      size="sm"
                      data={Object.entries(rules.actions_by_type)
                        .filter(([, value]) => count(value) !== null)
                        .map(([name, value]) => ({ name, value }))}
                    />
                  ) : (
                    <p className="usage-caption">No action breakdown available.</p>
                  )}
                </StatisticsPanel>
                <StatisticsPanel
                  title={<UsageHeading icon={mcpIcon}>Inspectr MCP Server</UsageHeading>}
                >
                  <UsageQuota name="MCP" quota={mcpQuota} noun="uses" />
                  <UsageMetrics
                    label="MCP server activity"
                    items={[
                      { name: 'Tools', value: mcp.tools, tone: 'tool' },
                      {
                        name: 'Resources',
                        value: mcp.resources,
                        tone: 'resource'
                      },
                      { name: 'Prompts', value: mcp.prompts, tone: 'prompt' },
                      { name: 'Requests', value: mcp.requests },
                      { name: 'Responses', value: mcp.responses }
                    ]}
                  />
                  <p className="usage-caption">
                    MCP activity is measured on the Inspectr server. Allowance usage follows the
                    license window above.
                  </p>
                </StatisticsPanel>
              </StatisticsSection>
              {license?.analytics && (
                <StatisticsSection
                  title="Analytics usage"
                  description="Saved resources and local snapshot storage."
                >
                  <StatisticsPanel
                    title={<UsageHeading Icon={RiDashboardLine}>Saved analytics</UsageHeading>}
                  >
                    {[
                      ['dashboards', 'Dashboards', 'dashboards'],
                      ['datasets', 'Datasets', 'datasets'],
                      ['pipelines', 'Pipelines', 'pipelines']
                    ].map(([key, name, noun]) => {
                      const usage = license.analytics[key];
                      if (!usage) return null;
                      return (
                        <UsageQuota
                          key={key}
                          name={name}
                          noun={noun}
                          label={name}
                          quota={entitlement({ effective_limit: usage.limit }, {}, usage.used)}
                        />
                      );
                    })}
                  </StatisticsPanel>
                  <StatisticsPanel
                    title={<UsageHeading Icon={RiStackLine}>Snapshot storage</UsageHeading>}
                  >
                    <UsageQuota
                      name="Snapshot storage"
                      label="Storage used"
                      noun="MiB"
                      quota={entitlement(
                        { effective_limit: license.analytics.snapshot_storage.limit / 1048576 },
                        {},
                        license.analytics.snapshot_storage.used / 1048576
                      )}
                    />
                    <p className="usage-caption">
                      Includes snapshot data and run records. Each snapshot is limited to{' '}
                      {formatCount(license.analytics.snapshot_limit / 1048576)} MiB.
                    </p>
                  </StatisticsPanel>
                </StatisticsSection>
              )}
              <StatisticsSection title="Workspace activity">
                <StatisticsPanel
                  title={<UsageHeading icon={connectionsIcon}>Inspectr connections</UsageHeading>}
                  description="App connections to the Inspectr event stream."
                >
                  <UsageMetrics
                    label="Connection activity"
                    columns={2}
                    items={[
                      { name: 'Active connections', value: connections.active },
                      { name: 'Reconnect attempts', value: connections.reconnect_attempts },
                      { name: 'Total connections', value: connections.total_connections },
                      { name: 'Disconnections', value: connections.total_disconnections }
                    ]}
                  />
                </StatisticsPanel>
                <StatisticsPanel
                  title={<UsageHeading icon={featuresIcon}>Core features</UsageHeading>}
                  description="Registrations, token refreshes and feature launches."
                >
                  <UsageMetrics
                    label="Core feature activity"
                    columns={2}
                    items={[
                      {
                        name: 'Registrations',
                        value:
                          count(features.registrations) ?? count(rawFeatures.registration_requests)
                      },
                      {
                        name: 'Token refreshes',
                        value:
                          count(features.token_refresh) ?? count(rawFeatures.token_refresh_requests)
                      },
                      { name: 'Launches', value: features.launches },
                      { name: 'Ingress registrations', value: features.ingress_registrations }
                    ]}
                  />
                </StatisticsPanel>
              </StatisticsSection>
            </div>
          )}
        </>
      )}
      <DialogLicense
        open={dialog === 'update'}
        onClose={() => setDialog(null)}
        onSubmit={applyLicense}
      />
      <DialogLicenseInfo
        open={dialog === 'info'}
        onClose={() => setDialog(null)}
        license={license}
        onRefresh={client?.service?.putLicense ? applyLicense : undefined}
      />
    </section>
  );
}
