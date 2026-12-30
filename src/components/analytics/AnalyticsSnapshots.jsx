import React, { useEffect, useRef, useState } from 'react';
import {
  RiStackLine,
  RiTableLine,
  RiCalendarLine,
  RiLockLine,
  RiDeleteBinLine,
  RiDashboardLine,
  RiCodeSSlashLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiDownloadLine
} from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card.jsx';
import {
  ResourceLibrary,
  analyticsPageClass,
  WorkspaceHeader,
  SectionHeading
} from './AnalyticsWorkspace.jsx';
import SqlQueryEditor from './SqlQueryEditor.jsx';
import SpreadsheetResults from './SpreadsheetResults.jsx';
import MetadataTable from '../operations/MetadataTable.jsx';
import AnalyticsSchemaTable from './AnalyticsSchemaTable.jsx';
import AnalyticsMetric from './AnalyticsMetric.jsx';
import { DetailSection } from '../ui/inspection-details.jsx';
import { collectSnapshotResult, downloadResultCsv } from './analyticsCsv.js';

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

export default function AnalyticsSnapshots({ client, selectedId, onSelect }) {
  const currentSelection = useRef(selectedId);
  currentSelection.current = selectedId;
  const [items, setItems] = useState([]);
  const [manifest, setManifest] = useState(null);
  const [usage, setUsage] = useState([]);
  const [table, setTable] = useState('');
  const [sql, setSQL] = useState('SELECT * FROM snapshot_data');
  const [mode, setMode] = useState('view');
  const [appliedSQL, setAppliedSQL] = useState('');
  const [result, setResult] = useState(null);
  const [offset, setOffset] = useState(0);
  const [queryVersion, setQueryVersion] = useState(0);
  const [error, setError] = useState('');
  const [queryError, setQueryError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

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
    setMode('view');
    setAppliedSQL('');
    setOffset(0);
    setError('');
    setExportError('');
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
  const exportCsv = async () => {
    setExporting(true);
    setExportError('');
    try {
      const data = await collectSnapshotResult(client.analytics, selectedId, table, appliedSQL);
      downloadResultCsv((manifest.name || 'snapshot') + ' - ' + table, data);
    } catch (failure) {
      setExportError(failure.message || 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  };
  const remove = async () => {
    if (!manifest || manifest.id !== selectedId) return;
    const id = manifest.id;
    if (!window.confirm('Delete this snapshot permanently?')) return;
    try {
      await client.analytics.deleteSnapshot(id);
      if (currentSelection.current === id) onSelect(null);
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
    <main className={analyticsPageClass}>
      <WorkspaceHeader
        backLabel="All snapshots"
        onBack={() => onSelect(null)}
        title={manifest?.name || 'Snapshot'}
        icon={RiStackLine}
        description="Immutable saved results"
      >
        <div className="flex gap-1" role="group" aria-label="Snapshot mode">
          {['view', 'query'].map((next) => (
            <Button
              key={next}
              variant={mode === next ? 'secondary' : 'outline'}
              aria-pressed={mode === next}
              onClick={() => {
                setMode(next);
                if (next === 'view') {
                  setAppliedSQL('');
                  setOffset(0);
                }
              }}
            >
              {next === 'view' ? 'View' : 'Query'}
            </Button>
          ))}
        </div>
        <Button
          variant="outline"
          disabled={!manifest || manifest.id !== selectedId || busy}
          onClick={async () => {
            if (!manifest || manifest.id !== selectedId) return;
            const id = manifest.id;
            setBusy(true);
            try {
              await client.analytics.setSnapshotPinned(id, !manifest.pinned);
              if (currentSelection.current === id)
                setManifest({ ...manifest, pinned: !manifest.pinned });
            } catch (failure) {
              if (currentSelection.current === id) setError(failure.message);
            } finally {
              if (currentSelection.current === id) setBusy(false);
            }
          }}
        >
          {manifest?.pinned ? 'Unpin snapshot' : 'Pin snapshot'}
        </Button>
        <Button
          variant="destructiveOutline"
          disabled={!manifest || manifest.id !== selectedId || busy || usage.length > 0}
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
            <AnalyticsMetric
              icon={RiCalendarLine}
              label="Created"
              value={formatDate(manifest.created_at)}
            />
            <AnalyticsMetric icon={RiTableLine} label="Output tables" value={tables.length} />
            <AnalyticsMetric
              icon={RiStackLine}
              label="Stored rows"
              value={
                tables.every(([, entry]) => entry.row_count != null)
                  ? rowCount.toLocaleString()
                  : 'Unknown'
              }
            />
            <AnalyticsMetric icon={RiLockLine} label="Storage" value="Immutable" />
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(17rem,1fr)]">
            <Card className="space-y-4">
              <>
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
              </>
              {selectedTable && mode === 'query' && (
                <section
                  className="space-y-3 border-t border-border pt-4"
                  aria-label="Query snapshot"
                >
                  <h3 className="flex items-center gap-2 font-semibold">
                    <RiCodeSSlashLine className="size-4 text-primary" aria-hidden="true" /> Query
                    with SQL
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Run a read-only query on the selected table as snapshot_data.
                  </p>
                  <SqlQueryEditor value={sql} onChange={setSQL} onRun={query} running={busy} />
                </section>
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
                    <div className="flex items-center gap-2">
                      <CoverageBadge value={selectedTable.coverage} />
                      <Button
                        variant="outline"
                        disabled={busy || !result || exporting}
                        onClick={exportCsv}
                        title="Export all rows of the selected table or applied query"
                      >
                        <RiDownloadLine aria-hidden="true" />{' '}
                        {exporting ? 'Exporting...' : 'Export CSV'}
                      </Button>
                    </div>
                  </div>
                  {exportError && (
                    <p role="alert" className="text-sm text-destructive">
                      {exportError}
                    </p>
                  )}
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
                  {!busy && result && <SpreadsheetResults result={result.result} offset={offset} />}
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
            <aside aria-label="Snapshot details" className="space-y-4 lg:sticky lg:top-4">
              <Card className="space-y-3">
                <CardHeader>
                  <CardTitle>Table schema</CardTitle>
                  <CardDescription>{table || 'No table selected'}</CardDescription>
                </CardHeader>
                <CardContent>
                  <AnalyticsSchemaTable
                    fields={selectedTable?.fields}
                    label="Table schema fields"
                  />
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
                  <CardTitle>References</CardTitle>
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
                  <CardTitle>Data origin</CardTitle>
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
                  <div className="inspection-details metadata-details">
                    <DetailSection
                      title="View full data origin"
                      copy={manifest.provenance || {}}
                      copyLabel="Copy data origin"
                      defaultOpen={false}
                      headingLevel={3}
                    >
                      {Object.keys(manifest.provenance || {}).length ? (
                        <MetadataTable
                          label="Snapshot data origin"
                          firstHeading="Field"
                          items={Object.entries(manifest.provenance).map(([name, value]) => ({
                            name,
                            value
                          }))}
                        />
                      ) : (
                        <p className="text-sm text-muted-foreground">No data origin available.</p>
                      )}
                    </DetailSection>
                  </div>
                </CardContent>
              </Card>
            </aside>
          </div>
        </>
      )}
    </main>
  );
}
