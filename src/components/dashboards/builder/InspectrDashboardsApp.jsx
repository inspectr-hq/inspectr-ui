import React, { useEffect, useRef, useState } from 'react';
import {
  RiAddLine,
  RiArrowRightSLine,
  RiArrowLeftLine,
  RiDashboardLine,
  RiDeleteBinLine,
  RiDownloadLine,
  RiEditLine,
  RiFileUploadLine,
  RiLayoutGridLine,
  RiRestartLine
} from '@remixicon/react';
import { useInspectr } from '../../../context/InspectrContext.jsx';
import { Button } from '../../ui/button.jsx';
import { Card, CardHeader, CardTitle, CardDescription } from '../../ui/card.jsx';
import DashboardEditor from './DashboardEditor.jsx';
import SaveSnapshotDialog from '../../analytics/SaveSnapshotDialog.jsx';
import FilterControls, { DashboardDataPeriod } from './FilterControls.jsx';
import InspectrDashboardRenderer from './InspectrDashboardRenderer.jsx';
import OperationDrillDown from './OperationDrillDown.jsx';
import { isDashboardLoading, useDashboardData } from './useDashboardData.js';
import { useDashboardSnapshots } from './useDashboardSnapshots.js';
import { newDashboard, supportedDocument } from './model.js';
import useUnsavedChanges from '../../../hooks/useUnsavedChanges.js';
import './dashboard-builder.css';

const rangeLabels = {
  last_7_days: 'Last 7 days',
  last_30_days: 'Last 30 days',
  last_calendar_month: 'Last month',
  custom: 'Custom range'
};

function DashboardListCard({ record, onNavigate, useHashLinks }) {
  const definition = record.definition;
  const sections = Array.isArray(definition?.sections) ? definition.sections : [];
  const count = sections.reduce((total, section) => total + (section.tiles?.length || 0), 0);
  return (
    <Card className="dashboard-list-card">
      <a
        href={record.link}
        className="dashboard-list-card-link"
        onClick={(event) => {
          if (
            useHashLinks ||
            !onNavigate ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0
          )
            return;
          event.preventDefault();
          onNavigate(record.id);
        }}
      >
        <span className="dashboard-list-icon" aria-hidden="true">
          <RiLayoutGridLine />
        </span>
        <CardHeader>
          <CardTitle>{definition?.name || 'Unsupported dashboard'}</CardTitle>
          <CardDescription>
            {count} {count === 1 ? 'tile' : 'tiles'} · {sections.length}{' '}
            {sections.length === 1 ? 'section' : 'sections'}
          </CardDescription>
        </CardHeader>
        <span className="dashboard-list-card-footer">
          {rangeLabels[definition?.filters?.range] || 'Default range'}
          <RiArrowRightSLine aria-hidden="true" />
        </span>
      </a>
    </Card>
  );
}

function exportDashboard(definition) {
  const blob = new Blob([JSON.stringify(definition, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(definition.name || 'dashboard').replace(/[^a-zA-Z0-9_-]+/g, '-')}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Preview({ client, definition }) {
  const results = useDashboardData(client, definition, definition.filters);
  const snapshots = useDashboardSnapshots(client, definition);
  return (
    <InspectrDashboardRenderer
      definition={definition}
      datasets={results}
      snapshots={snapshots}
      filters={definition.filters}
    />
  );
}

export function InspectrDashboard({ dashboardId, client: suppliedClient, onNavigate }) {
  const context = useInspectr();
  const client = suppliedClient || context.client;
  const [record, setRecord] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  const [draft, setDraft] = useState(null);
  const { confirmDiscard } = useUnsavedChanges(
    !!draft && JSON.stringify(draft) !== JSON.stringify(record?.definition)
  );
  const [filters, setFilters] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [saving, setSaving] = useState(false);
  const [tags, setTags] = useState([]);
  const [selection, setSelection] = useState(null);
  const [snapshotOpen, setSnapshotOpen] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  useEffect(() => {
    if (!client || !dashboardId) return undefined;
    const controller = new AbortController();
    setRecord(null);
    setDraft(null);
    setError('');
    setFilters(null);
    Promise.all([
      client.dashboards.get(dashboardId, { signal: controller.signal }),
      client.dashboards.schema({ signal: controller.signal })
    ])
      .then(([next, schema]) => {
        if (controller.signal.aborted) return;
        setRecord(next);
        setCatalog(schema);
        setFilters(next.definition.filters);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    client.operations
      .listTags()
      .then((response) => {
        if (!controller.signal.aborted) setTags(response.tags || []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [client, dashboardId]);
  const results = useDashboardData(client, record?.definition, filters, refresh);
  const snapshots = useDashboardSnapshots(client, record?.definition);
  const refreshing = isDashboardLoading(results);
  const save = async () => {
    setSaving(true);
    setError('');
    setConflict(false);
    try {
      const next = await client.dashboards.update(record.id, record.revision, draft);
      setRecord(next);
      setFilters(next.definition.filters);
      setDraft(null);
    } catch (failure) {
      setConflict(failure.status === 409);
      setError(
        failure.status === 409
          ? 'This dashboard changed. Your draft is preserved. Reload the latest version to continue.'
          : failure.message
      );
    } finally {
      setSaving(false);
    }
  };
  if (!record) return error ? <p role="alert">{error}</p> : <p role="status">Loading dashboard…</p>;
  if (!supportedDocument(record.definition, catalog))
    return (
      <p role="alert">
        This dashboard uses an unsupported schema or tile type. Editing is unavailable.
      </p>
    );
  if (draft)
    return (
      <>
        <DashboardEditor
          client={client}
          definition={draft}
          catalog={catalog}
          onChange={setDraft}
          onSave={save}
          onCancel={() => {
            if (!confirmDiscard()) return;
            setDraft(null);
            setError('');
            setConflict(false);
          }}
          error={error}
          saving={saving}
          preview={<Preview client={client} definition={draft} />}
        />
        {conflict && (
          <Button
            variant="outline"
            onClick={async () => {
              if (!confirmDiscard()) return;
              try {
                const latest = await client.dashboards.get(record.id);
                setRecord(latest);
                setDraft(latest.definition);
                setConflict(false);
                setError('');
              } catch (failure) {
                setError(failure.message);
              }
            }}
          >
            Load latest revision
          </Button>
        )}
      </>
    );
  return (
    <div className="dashboard-builder">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => (onNavigate ? onNavigate(null) : (window.location.hash = 'dashboards'))}
      >
        <RiArrowLeftLine aria-hidden="true" /> All dashboards
      </Button>
      <div className="dashboard-actions dashboard-view-actions">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setDraft(structuredClone(record.definition));
            setError('');
          }}
        >
          <RiEditLine aria-hidden="true" /> Edit
        </Button>
        <Button variant="outline" size="sm" onClick={() => setSnapshotOpen(true)}>
          Save snapshot
        </Button>
        <Button variant="outline" size="sm" onClick={() => exportDashboard(record.definition)}>
          <RiDownloadLine aria-hidden="true" /> Export JSON
        </Button>
        <Button
          variant="destructiveOutline"
          size="icon"
          aria-label="Delete dashboard"
          title="Delete dashboard"
          onClick={async () => {
            if (!window.confirm('Delete this dashboard?')) return;
            try {
              await client.dashboards.delete(record.id, record.revision);
              if (onNavigate) onNavigate(null);
              else window.location.hash = 'dashboards';
            } catch (failure) {
              setError(failure.message);
            }
          }}
        >
          <RiDeleteBinLine aria-hidden="true" />
        </Button>
      </div>
      <header className="dashboard-view-header rounded-xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-5 sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <RiDashboardLine className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="break-words text-3xl font-semibold tracking-tight">
              {record.definition.name}
            </h1>
            <DashboardDataPeriod filters={filters || record.definition.filters} />
          </div>
        </div>
        {filters && (
          <section
            className="dashboard-filter-bar dashboard-view-filters"
            aria-label="Dashboard filters"
          >
            <FilterControls
              filters={filters}
              statisticsPresets
              onChange={(next) => {
                setSelection(null);
                setFilters(next);
              }}
              tags={tags}
            />
            <div className="dashboard-filter-refresh">
              <Button
                variant="outline"
                disabled={refreshing}
                onClick={() => setRefresh((value) => value + 1)}
              >
                <RiRestartLine
                  className={refreshing ? 'animate-spin' : undefined}
                  aria-hidden="true"
                />
                {refreshing ? 'Updating…' : 'Refresh'}
              </Button>
            </div>
          </section>
        )}
      </header>
      {error && <p role="alert">{error}</p>}
      {savedSnapshot && (
        <p role="status">
          Snapshot saved.{' '}
          <a className="underline" href={`#analytics/snapshots/${savedSnapshot}`}>
            Open snapshot
          </a>
        </p>
      )}
      {snapshotOpen && (
        <SaveSnapshotDialog
          client={client}
          source={{ kind: 'dashboard', id: record.id }}
          filters={filters || record.definition.filters}
          defaultName={record.definition.name}
          onClose={() => setSnapshotOpen(false)}
          onSaved={setSavedSnapshot}
        />
      )}
      <InspectrDashboardRenderer
        definition={record.definition}
        datasets={results}
        snapshots={snapshots}
        filters={filters}
        onDrillDown={setSelection}
      />
      {selection && (
        <OperationDrillDown
          client={client}
          selection={selection}
          onClose={() => setSelection(null)}
        />
      )}
    </div>
  );
}

export default function InspectrDashboardsApp({ route, onNavigate, useHashLinks }) {
  const { client } = useInspectr();
  const importRef = useRef(null);
  const [records, setRecords] = useState([]);
  const [catalog, setCatalog] = useState(null);
  const [draft, setDraft] = useState(null);
  const { confirmDiscard, allowNavigation } = useUnsavedChanges(!!draft);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const id = route?.operationId;
  const listMode = !id;
  useEffect(() => {
    if (!client || !listMode) return undefined;
    const controller = new AbortController();
    setError('');
    Promise.all([
      client.dashboards.list({ signal: controller.signal }),
      client.dashboards.schema({ signal: controller.signal })
    ])
      .then(([list, schema]) => {
        if (!controller.signal.aborted) {
          setRecords(list || []);
          setCatalog(schema);
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, [client, listMode]);
  if (id) return <InspectrDashboard key={id} dashboardId={id} onNavigate={onNavigate} />;
  if (draft && catalog)
    return (
      <DashboardEditor
        client={client}
        definition={draft}
        catalog={catalog}
        onChange={setDraft}
        error={error}
        saving={saving}
        onCancel={() => {
          if (!confirmDiscard()) return;
          setDraft(null);
          setError('');
        }}
        preview={<Preview client={client} definition={draft} />}
        onSave={async () => {
          setSaving(true);
          setError('');
          try {
            const record = await client.dashboards.create(draft);
            allowNavigation();
            setDraft(null);
            if (onNavigate) onNavigate(record.id);
            else window.location.hash = record.link;
          } catch (failure) {
            setError(failure.message);
          } finally {
            setSaving(false);
          }
        }}
      />
    );
  return (
    <div className="dashboard-builder dashboard-list">
      <header className="dashboard-list-header">
        <div>
          <h1>Dashboards</h1>
          <p>View and manage your saved dashboards.</p>
        </div>
        <div className="dashboard-actions">
          <Button
            type="button"
            variant="outline"
            disabled={!catalog}
            onClick={() => importRef.current?.click()}
          >
            <RiFileUploadLine aria-hidden="true" /> Import JSON
          </Button>
          <Button disabled={!catalog} onClick={() => setDraft(newDashboard())}>
            <RiAddLine aria-hidden="true" /> Create dashboard
          </Button>
        </div>
      </header>
      <input
        ref={importRef}
        hidden
        aria-label="Import dashboard JSON"
        type="file"
        accept=".json,application/json"
        disabled={!catalog}
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          setError('');
          try {
            if (file.size > 256 * 1024) throw new Error('Dashboard file exceeds 256 KB.');
            const definition = JSON.parse(await file.text());
            if (!supportedDocument(definition, catalog))
              throw new Error('Unsupported dashboard schema or tile type.');
            await client.dashboards.validate(definition);
            setDraft(definition);
          } catch (failure) {
            setError(failure.message);
          }
        }}
      />
      {error && <p role="alert">{error}</p>}
      {!catalog && !error && <p role="status">Loading dashboards…</p>}
      {catalog && !records.length && (
        <div className="dashboard-list-empty">
          <RiLayoutGridLine aria-hidden="true" />
          <h2>No saved dashboards</h2>
          <p>Create a dashboard or import a JSON file to get started.</p>
        </div>
      )}
      {!!records.length && (
        <section aria-label="Saved dashboards" className="dashboard-list-grid">
          {records.map((record) => (
            <DashboardListCard
              key={record.id}
              record={record}
              onNavigate={onNavigate}
              useHashLinks={useHashLinks}
            />
          ))}
        </section>
      )}
    </div>
  );
}
