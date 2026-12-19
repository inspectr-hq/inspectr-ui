import React, { useEffect, useState } from 'react';
import {
  RiStackLine,
  RiTableLine,
  RiCalendarLine,
  RiLockLine,
  RiDeleteBinLine,
  RiDashboardLine,
  RiCodeSSlashLine,
  RiArrowLeftSLine,
  RiArrowRightSLine
} from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card.jsx';
import {
  ResourceLibrary,
  WorkspaceHeader,
  SectionHeading,
  ResultTable
} from './AnalyticsWorkspace.jsx';
import SqlQueryEditor from './SqlQueryEditor.jsx';
import MetadataTable from '../operations/MetadataTable.jsx';
import FieldTypeBadge from './FieldTypeBadge.jsx';
import { DetailSection } from '../ui/inspection-details.jsx';

const formatDate = (value) => {
  if (!value) return 'Unknown date';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleString();
};

const coverageLabel = (value) =>
  typeof value === 'string' && value ? value.charAt(0).toUpperCase() + value.slice(1) : 'Unknown';

function CoverageBadge({ value }) {
  const color =
    value === 'complete'
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
      : value === 'partial' || value === 'unavailable'
        ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
        : 'border-border bg-muted text-muted-foreground';
  return (
    <span className={'rounded-full border px-2 py-0.5 text-xs font-medium ' + color}>
      {coverageLabel(value)}
    </span>
  );
}

function SnapshotMetric({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="break-words text-sm font-semibold">{value}</p>
      </div>
    </div>
  );
}

export default function AnalyticsSnapshots({ client, selectedId, onSelect }) {
  const [items, setItems] = useState([]);
  const [manifest, setManifest] = useState(null);
  const [usage, setUsage] = useState([]);
  const [table, setTable] = useState('');
  const [sql, setSQL] = useState('SELECT * FROM snapshot_data');
  const [appliedSQL, setAppliedSQL] = useState('');
  const [result, setResult] = useState(null);
  const [offset, setOffset] = useState(0);
  const [queryVersion, setQueryVersion] = useState(0);
  const [error, setError] = useState('');
  const [queryError, setQueryError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!client?.analytics) return undefined;
    let active = true;
    client.analytics
      .listSnapshots()
      .then((data) => {
        if (active) setItems(data || []);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [client, refresh]);

  useEffect(() => {
    setManifest(null);
    setBusy(false);
    setResult(null);
    setUsage([]);
    setTable('');
    setSQL('SELECT * FROM snapshot_data');
    setAppliedSQL('');
    setOffset(0);
    setError('');
    if (!selectedId || !client?.analytics) return undefined;
    let active = true;
    Promise.all([
      client.analytics.getSnapshot(selectedId),
      client.analytics.snapshotUsage(selectedId)
    ])
      .then(([snapshot, references]) => {
        if (!active) return;
        setManifest(snapshot);
        setUsage(references || []);
        setTable(Object.keys(snapshot.tables || {})[0] || '');
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [client, selectedId]);

  useEffect(() => {
    if (!selectedId || !table) return undefined;
    let active = true;
    setBusy(true);
    setQueryError('');
    setResult(null);
    client.analytics
      .querySnapshot(selectedId, { table, offset, sql: appliedSQL, limit: 100 })
      .then((data) => {
        if (active) setResult(data);
      })
      .catch((failure) => {
        if (active) setQueryError(failure.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [client, selectedId, table, offset, appliedSQL, queryVersion]);

  const selectTable = (name) => {
    setTable(name);
    setOffset(0);
    setSQL('SELECT * FROM snapshot_data');
    setAppliedSQL('');
  };
  const query = () => {
    setOffset(0);
    setAppliedSQL(sql);
    setQueryVersion((version) => version + 1);
  };
  const remove = async () => {
    if (!window.confirm('Delete this snapshot permanently?')) return;
    try {
      await client.analytics.deleteSnapshot(selectedId);
      onSelect(null);
      setRefresh((value) => value + 1);
    } catch (failure) {
      setError(failure.message);
    }
  };

  if (!selectedId) {
    return (
      <ResourceLibrary
        title="Snapshots"
        description="Explore fixed results saved from datasets, pipelines and dashboards."
        items={items}
        renderIcon={RiStackLine}
        searchLabel="Search snapshots"
        error={error}
        onOpen={(item) => onSelect(item.id)}
        describe={(item) => ({
          description: formatDate(item.created_at),
          tags: Object.keys(item.tables || {}).length
            ? [
                `${Object.keys(item.tables).length} ${Object.keys(item.tables).length === 1 ? 'output table' : 'output tables'}`
              ]
            : ['Snapshot']
        })}
      />
    );
  }

  const tables = Object.entries(manifest?.tables || {});
  const selectedTable = manifest?.tables?.[table];
  const rowCount = tables.reduce((sum, [, entry]) => sum + (entry.row_count || 0), 0);
  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-4 text-foreground sm:p-6 lg:p-8">
      <WorkspaceHeader
        backLabel="All snapshots"
        onBack={() => onSelect(null)}
        title={manifest?.name || 'Snapshot'}
        icon={RiStackLine}
        description="Immutable saved results"
      >
        <Button
          variant="destructiveOutline"
          disabled={!manifest || usage.length > 0}
          onClick={remove}
          title={usage.length ? 'Referenced snapshots cannot be deleted' : 'Delete snapshot'}
        >
          <RiDeleteBinLine aria-hidden="true" />
          Delete snapshot
        </Button>
      </WorkspaceHeader>
      {error && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {!manifest ? (
        <p className="text-sm text-muted-foreground">
          {error ? 'Snapshot could not be loaded.' : 'Loading snapshot...'}
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SnapshotMetric
              icon={RiCalendarLine}
              label="Created"
              value={formatDate(manifest.created_at)}
            />
            <SnapshotMetric icon={RiTableLine} label="Output tables" value={tables.length} />
            <SnapshotMetric
              icon={RiStackLine}
              label="Stored rows"
              value={
                tables.every(([, entry]) => entry.row_count != null)
                  ? rowCount.toLocaleString()
                  : 'Unknown'
              }
            />
            <SnapshotMetric icon={RiLockLine} label="Storage" value="Immutable" />
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(17rem,1fr)]">
            <div className="space-y-5">
              <Card className="space-y-4">
                <SectionHeading
                  title="Output tables"
                  description="Select a saved table to explore its captured rows."
                />
                <div className="flex flex-wrap gap-2" aria-label="Output tables">
                  {tables.map(([name, entry]) => (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={table === name}
                      onClick={() => selectTable(name)}
                      className={
                        'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ' +
                        (table === name
                          ? 'border-primary bg-primary/5 text-primary'
                          : 'border-border hover:border-primary/50')
                      }
                    >
                      <RiTableLine className="size-4" aria-hidden="true" />
                      <span className="font-medium">{name}</span>
                      {entry.row_count != null && (
                        <span className="text-xs text-muted-foreground">
                          {entry.row_count} rows
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                {selectedTable && (
                  <details className="space-y-3 border-t border-border pt-4">
                    <summary className="flex cursor-pointer items-center gap-2 font-semibold">
                      <RiCodeSSlashLine className="size-4 text-primary" aria-hidden="true" /> Query
                      with SQL
                    </summary>
                    <p className="text-sm text-muted-foreground">
                      Run a read-only query on the selected table as snapshot_data.
                    </p>
                    <SqlQueryEditor value={sql} onChange={setSQL} onRun={query} running={busy} />
                  </details>
                )}
                {selectedTable && (
                  <section
                    className="space-y-3 border-t border-border pt-4"
                    aria-label="Table results"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <SectionHeading
                        title={table}
                        description={appliedSQL ? 'SQL query results' : 'Captured table rows'}
                      />
                      <CoverageBadge value={selectedTable.coverage} />
                    </div>
                    {queryError && (
                      <p
                        role="alert"
                        className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                      >
                        {queryError}
                      </p>
                    )}
                    {busy && (
                      <p role="status" className="text-sm text-muted-foreground">
                        Loading rows...
                      </p>
                    )}
                    {!busy && result && <ResultTable result={result.result} />}
                    {!busy && result && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">
                          Offset {offset.toLocaleString()}
                        </span>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={offset === 0}
                            onClick={() => setOffset(Math.max(0, offset - 100))}
                          >
                            <RiArrowLeftSLine aria-hidden="true" /> Previous page
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={
                              !result.truncated ||
                              result.next_offset == null ||
                              result.next_offset <= offset
                            }
                            onClick={() => setOffset(result.next_offset)}
                          >
                            Next page <RiArrowRightSLine aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </section>
                )}
              </Card>
            </div>
            <aside className="space-y-4 lg:sticky lg:top-4">
              <Card className="space-y-3">
                <CardHeader>
                  <CardTitle>Table schema</CardTitle>
                  <CardDescription>{table || 'No table selected'}</CardDescription>
                </CardHeader>
                <CardContent>
                  {selectedTable?.fields?.length ? (
                    <div className="inspection-details metadata-details">
                      <MetadataTable
                        label="Table schema fields"
                        firstHeading="Field"
                        valueHeading="Type"
                        items={selectedTable.fields.map((field) => ({
                          name: field.name,
                          value: field.type,
                          unit: field.unit
                        }))}
                        renderValue={(type, field) => (
                          <span className="flex flex-wrap items-center gap-2">
                            <FieldTypeBadge type={type} />
                            {field.unit && (
                              <span className="text-xs text-muted-foreground">{field.unit}</span>
                            )}
                          </span>
                        )}
                      />
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No fields available.</p>
                  )}
                  {selectedTable && (
                    <div className="inspection-details metadata-details">
                      <DetailSection
                        title="View table metadata"
                        copy={selectedTable}
                        copyLabel="Copy table metadata"
                        defaultOpen={false}
                        headingLevel={3}
                      >
                        <MetadataTable
                          label="Table metadata"
                          firstHeading="Field"
                          items={Object.entries(selectedTable).map(([name, value]) => ({
                            name,
                            value
                          }))}
                        />
                      </DetailSection>
                    </div>
                  )}
                </CardContent>
              </Card>
              <Card className="space-y-3">
                <CardHeader>
                  <CardTitle>Dashboard references</CardTitle>
                </CardHeader>
                <CardContent>
                  {usage.length ? (
                    <ul className="divide-y divide-border">
                      {usage.map((item) => (
                        <li key={item.dashboard_id}>
                          <a
                            href={`#dashboards/${encodeURIComponent(item.dashboard_id)}`}
                            className="flex items-center gap-2 rounded-md py-2 text-sm text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <RiDashboardLine className="size-4 shrink-0" aria-hidden="true" />
                            <span className="min-w-0 flex-1">{item.name}</span>
                            <RiArrowRightSLine className="size-4 shrink-0" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No dashboards reference this snapshot.
                    </p>
                  )}
                </CardContent>
              </Card>
              <Card className="space-y-3">
                <CardHeader>
                  <CardTitle>Provenance</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {manifest.run_id && (
                    <p>
                      <span className="text-muted-foreground">Run ID </span>
                      <span className="break-all font-mono">{manifest.run_id}</span>
                    </p>
                  )}
                  {manifest.provenance?.source_kind && (
                    <p>
                      <span className="text-muted-foreground">Source </span>
                      {manifest.provenance.source_kind}
                    </p>
                  )}
                  {manifest.provenance?.source_revision != null && (
                    <p>
                      <span className="text-muted-foreground">Revision </span>
                      {manifest.provenance.source_revision}
                    </p>
                  )}
                  <details>
                    <summary className="cursor-pointer text-muted-foreground">
                      View full provenance
                    </summary>
                    <pre className="mt-2 overflow-auto rounded bg-muted/50 p-2 text-xs">
                      {JSON.stringify(manifest.provenance || {}, null, 2)}
                    </pre>
                  </details>
                </CardContent>
              </Card>
            </aside>
          </div>
        </>
      )}
    </main>
  );
}
