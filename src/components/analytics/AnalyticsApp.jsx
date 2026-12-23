import React, { useEffect, useRef, useState } from 'react';
import {
  RiDatabase2Line,
  RiPlayLine,
  RiSaveLine,
  RiDeleteBinLine,
  RiFileCopyLine,
  RiGitBranchLine,
  RiStackLine,
  RiCodeSSlashLine,
  RiDashboardLine,
  RiArrowRightSLine,
  RiArrowLeftLine,
  RiPencilLine,
  RiLineChartLine,
  RiBarChartLine
} from '@remixicon/react';
import { RiGuideLine } from '@remixicon/react';
import {
  ResourceLibrary,
  WorkspaceHeader,
  analyticsWidthClass,
  analyticsPageClass,
  SectionHeading,
  ParameterDefinitions,
  ParameterValues
} from './AnalyticsWorkspace.jsx';
import { useInspectr } from '../../context/InspectrContext.jsx';
import useUnsavedChanges from '../../hooks/useUnsavedChanges.js';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import AnalyticsSnapshots from './AnalyticsSnapshots.jsx';
import AnalyticsPipelines from './AnalyticsPipelines.jsx';
import AnalyticsWorkflowGuide from './AnalyticsWorkflowGuide.jsx';
import SaveSnapshotDialog from './SaveSnapshotDialog.jsx';
import SqlQueryEditor from './SqlQueryEditor.jsx';
import DatasetQueryPane from './DatasetQueryPane.jsx';
import DatasetResultViewer from './DatasetResultViewer.jsx';
import { JsonEditorDetails, JsonModeButton, isParameterDefinitions } from './JsonEditor.jsx';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card.jsx';

const statisticsSources = [
  {
    provider: 'statistics.overview',
    label: 'Request overview',
    description: 'Summarize request activity for a selected period.',
    icon: RiDashboardLine,
    parameters: {}
  },
  {
    provider: 'statistics.buckets',
    label: 'Requests over time',
    description: 'Group requests into time buckets to visualize trends.',
    icon: RiLineChartLine,
    parameters: { interval: 'day' }
  },
  {
    provider: 'statistics.aggregate',
    label: 'Ranked requests',
    description: 'Compare request groups, such as the most used paths.',
    icon: RiBarChartLine,
    parameters: { dimension: 'path', limit: 20 }
  }
];

const fresh = () => ({
  name: '',
  definition: { kind: 'statistics', provider: 'statistics.overview', source_parameters: {} },
  parameters: {}
});

function StatisticsSourceSettings({ provider, parameters = {}, onChange }) {
  if (provider === 'statistics.overview') return null;

  const selectClass =
    'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground';
  return (
    <section className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
      <div>
        <h3 className="text-sm font-medium">Source settings</h3>
        <p className="text-xs text-muted-foreground">Configure the selected statistics source.</p>
      </div>
      {provider === 'statistics.buckets' ? (
        <label className="grid max-w-xs gap-1 text-sm">
          Interval
          <select
            className={selectClass}
            value={parameters.interval || 'day'}
            onChange={(event) => onChange({ ...parameters, interval: event.target.value })}
          >
            {['hour', 'day', 'week', 'month'].map((interval) => (
              <option key={interval} value={interval}>
                {interval[0].toUpperCase() + interval.slice(1)}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            Dimension
            <select
              className={selectClass}
              value={parameters.dimension || 'path'}
              onChange={(event) => onChange({ ...parameters, dimension: event.target.value })}
            >
              <option value="path">Path</option>
              <option value="method">Method</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Result limit
            <Input
              type="number"
              min="1"
              max="200"
              step="1"
              value={parameters.limit ?? 20}
              onChange={(event) =>
                onChange({
                  ...parameters,
                  limit: event.target.value === '' ? '' : Number(event.target.value)
                })
              }
            />
            <span className="text-xs text-muted-foreground">
              Choose a whole number from 1 to 200.
            </span>
          </label>
        </div>
      )}
    </section>
  );
}

function asDraft(dataset) {
  return {
    name: dataset.name,
    definition: dataset.definition,
    parameters: dataset.parameters || {},
    fields: dataset.fields
  };
}

function DatasetReferences({ usage }) {
  return (
    <Card className="space-y-3">
      <CardHeader>
        <CardTitle>References</CardTitle>
      </CardHeader>
      <CardContent>
        {usage.length ? (
          <ul className="divide-y divide-border">
            {usage.map((ref) => (
              <li key={ref.dashboard_id || ref.pipeline_id} className="py-2 text-sm">
                <a
                  className="flex items-center gap-2 rounded-md text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  href={
                    ref.pipeline_id
                      ? `#analytics/pipelines/${encodeURIComponent(ref.pipeline_id)}`
                      : `#dashboards/${encodeURIComponent(ref.dashboard_id)}`
                  }
                >
                  {ref.pipeline_id ? (
                    <RiGitBranchLine className="size-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <RiDashboardLine className="size-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="min-w-0 flex-1">{ref.name}</span>
                  <span className="sr-only">{ref.pipeline_id ? 'Pipeline' : 'Dashboard'}</span>
                  <RiArrowRightSLine className="size-4 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            No dashboards or pipelines reference this dataset.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function AnalyticsDatasets({ client, selectedId, onSelect }) {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const [mode, setMode] = useState('view');
  const [copying, setCopying] = useState(false);
  const [parameters, setParameters] = useState('{}');
  const [values, setValues] = useState('{}');
  const [parameterMode, setParameterMode] = useState('form');
  const [previewMode, setPreviewMode] = useState('form');
  const [fields, setFields] = useState('');
  const [preview, setPreview] = useState(null);
  const [execution, setExecution] = useState(null);
  const [outputTab, setOutputTab] = useState('results');
  const outputRef = useRef(null);
  const inputRevision = useRef(0);
  const [usage, setUsage] = useState([]);
  const [error, setError] = useState('');
  const [routeError, setRouteError] = useState('');
  const [busy, setBusy] = useState(false);
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [snapshotValues, setSnapshotValues] = useState({});
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const dirty =
    !!draft &&
    mode === 'edit' &&
    ((!selected && JSON.stringify(draft) !== JSON.stringify(fresh())) ||
      copying ||
      (selected && JSON.stringify(draft) !== JSON.stringify(asDraft(selected))) ||
      parameters !== JSON.stringify(draft.parameters || {}, null, 2) ||
      fields !== (draft.fields ? JSON.stringify(draft.fields, null, 2) : ''));
  const { confirmDiscard, allowNavigation } = useUnsavedChanges(dirty);

  useEffect(() => {
    if (!client?.analytics) return undefined;
    let active = true;
    client.analytics
      .list()
      .then((data) => {
        if (active) setItems(data || []);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [client]);

  const open = async (item) => {
    setCopying(false);
    inputRevision.current += 1;
    setError('');
    setSavedSnapshot('');
    setPreview(null);
    setExecution(null);
    setOutputTab('results');
    setUsage([]);
    setValues('{}');
    setSelected(item || null);
    setMode(item ? 'view' : 'edit');
    const next = item ? asDraft(item) : fresh();
    setDraft(next);
    setParameters(JSON.stringify(next.parameters, null, 2));
    setFields(item?.fields ? JSON.stringify(item.fields, null, 2) : '');
    if (item) {
      try {
        const references = await client.analytics.usage(item.id);
        setUsage(references || []);
      } catch (failure) {
        setError(failure.message);
      }
    }
  };

  const close = () => {
    if (!confirmDiscard()) return;
    allowNavigation();
    setDraft(null);
    setSelected(null);
    setError('');
    setRouteError('');
    onSelect?.(null);
  };

  const routedId = useRef(selectedId);
  useEffect(() => {
    const previousId = routedId.current;
    routedId.current = selectedId;
    if (!selectedId) {
      if (previousId) {
        setDraft(null);
        setSelected(null);
        setError('');
      }
      return undefined;
    }
    if (!client?.analytics) return undefined;
    setDraft(null);
    setSelected(null);
    setError('');
    setRouteError('');
    const controller = new AbortController();
    client.analytics
      .get(selectedId, { signal: controller.signal })
      .then((item) => {
        if (!controller.signal.aborted) void open(item);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setRouteError(failure.message);
      });
    return () => controller.abort();
  }, [selectedId, client]);

  const duplicate = () => {
    const base = `${draft.name || 'Dataset'} copy`;
    const names = new Set(items.map((item) => item.name.toLowerCase()));
    let name = base;
    let suffix = 2;
    while (names.has(name.toLowerCase())) name = `${base} ${suffix++}`;
    inputRevision.current += 1;
    setDraft({ ...draft, name });
    setSelected(null);
    setCopying(true);
    setMode('edit');
    setPreview(null);
    setExecution(null);
    setUsage([]);
    setValues('{}');
    setError('');
    setSavedSnapshot('');
  };

  const markPreviewStale = () => {
    inputRevision.current += 1;
    setPreview(null);
    setExecution((current) => (current ? { ...current, stale: true } : null));
  };
  const updateDefinition = (definition) => {
    setDraft((current) => ({ ...current, definition, fields: undefined }));
    markPreviewStale();
    setFields('');
  };
  const makeRequest = () => ({
    ...draft,
    parameters: JSON.parse(parameters),
    fields: fields.trim() ? JSON.parse(fields) : undefined
  });
  const validParameters = isParameterDefinitions(parameters);
  const previewDefinitions = validParameters ? JSON.parse(parameters || '{}') : {};
  const hasParameters = Object.keys(previewDefinitions).length > 0;
  const limit = draft?.definition?.source_parameters?.limit;
  const invalidSourceLimit =
    draft?.definition?.provider === 'statistics.aggregate' &&
    limit != null &&
    (!Number.isInteger(limit) || limit < 1 || limit > 200);
  let outputFields = draft?.fields || [];
  try {
    const configured = fields.trim() ? JSON.parse(fields) : null;
    if (Array.isArray(configured)) outputFields = configured;
  } catch {
    // Keep the last valid schema while the advanced JSON is being edited.
  }
  const perform = async (action) => {
    if (action !== 'delete' && invalidSourceLimit) return;
    setBusy(true);
    setError('');
    const started = performance.now();
    const startedAt = new Date().toISOString();
    const revision = inputRevision.current;
    const revealOutput = () => {
      window.requestAnimationFrame?.(() =>
        outputRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
      );
    };
    if (action === 'preview') {
      setExecution({ status: 'running', startedAt });
      setOutputTab('results');
      setPreview(null);
    }
    try {
      if (action === 'preview') {
        const data = await client.analytics.preview(makeRequest(), JSON.parse(values));
        const stale = revision !== inputRevision.current;
        if (!stale) setPreview({ ...data.result, truncated: data.truncated });
        setExecution({
          status: 'succeeded',
          startedAt,
          stale,
          elapsedMs: Math.round(performance.now() - started),
          rowCount: data.result?.rows?.length ?? 0,
          fieldCount: data.result?.fields?.length ?? 0,
          truncated: !!data.truncated,
          message: data.truncated
            ? 'Preview completed with a limited result sample.'
            : 'Preview completed successfully.'
        });
        revealOutput();
      } else if (action === 'delete') {
        await client.analytics.delete(selected.id, selected.revision);
        setItems((current) => current.filter((item) => item.id !== selected.id));
        close();
      } else {
        const request = makeRequest();
        const saved = selected
          ? await client.analytics.update(selected.id, selected.revision, request)
          : await client.analytics.create(request);
        setItems((current) => [...current.filter((item) => item.id !== saved.id), saved]);
        setSelected(saved);
        allowNavigation();
        if (onSelect && saved.id !== selectedId) onSelect(saved.id);
        setCopying(false);
        setMode('view');
        setDraft(asDraft(saved));
        setFields(JSON.stringify(saved.fields, null, 2));
        setPreview(null);
        setExecution(null);
        setOutputTab('results');
      }
    } catch (failure) {
      if (action === 'preview') {
        setExecution({
          status: 'failed',
          startedAt,
          elapsedMs: Math.round(performance.now() - started),
          message: failure.message
        });
        setOutputTab('messages');
        revealOutput();
      } else setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  if (!draft && selectedId)
    return (
      <main className={analyticsPageClass}>
        <Button variant="outline" onClick={close}>
          All datasets
        </Button>
        {routeError ? <p role="alert">{routeError}</p> : <p role="status">Loading dataset…</p>}
      </main>
    );
  if (!draft)
    return (
      <ResourceLibrary
        title="Datasets"
        description="Reusable queries for dashboards and agents."
        createLabel="New dataset"
        onCreate={() => open(null)}
        items={items}
        error={error}
        renderIcon={RiDatabase2Line}
        getIcon={(item) => (item.definition?.kind === 'sql' ? RiCodeSSlashLine : RiDatabase2Line)}
        searchLabel="Search datasets"
        describe={(item) => {
          const count = item.fields?.length || 0;
          const providers = {
            'statistics.overview': 'Request overview',
            'statistics.buckets': 'Requests over time',
            'statistics.aggregate': 'Ranked requests',
            'statistics.weekly_pattern': 'Requests by weekday and hour'
          };
          return {
            description:
              item.definition?.kind === 'sql'
                ? 'SQL query'
                : providers[item.definition?.provider] || 'Built-in statistics',
            tags: [`Revision ${item.revision}`, `${count} ${count === 1 ? 'field' : 'fields'}`]
          };
        }}
        onOpen={(item) => (onSelect ? onSelect(item.id) : open(item))}
      />
    );

  const openSnapshot = () => {
    try {
      setSnapshotValues(JSON.parse(values));
      setSavingSnapshot(true);
    } catch (failure) {
      setError(failure.message);
    }
  };

  const actions = (
    <>
      {selected && (
        <Button variant="outline" disabled={busy} onClick={duplicate}>
          <RiFileCopyLine aria-hidden="true" /> Duplicate dataset
        </Button>
      )}
      {selected && (
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            if (confirmDiscard()) void open(selected);
          }}
        >
          Cancel
        </Button>
      )}
      <Button
        variant="outline"
        disabled={
          busy ||
          invalidSourceLimit ||
          (draft.definition.kind === 'sql' && !draft.definition.sql?.trim())
        }
        onClick={() => perform('preview')}
      >
        <RiPlayLine aria-hidden="true" />
        {busy ? 'Running...' : 'Run preview'}
      </Button>
      <Button disabled={busy || invalidSourceLimit} onClick={() => perform('save')}>
        <RiSaveLine aria-hidden="true" />
        Save definition
      </Button>
    </>
  );

  if (selected && mode === 'view') {
    return (
      <main className={analyticsPageClass}>
        <WorkspaceHeader
          backLabel="All datasets"
          onBack={close}
          title={selected.name}
          icon={RiDatabase2Line}
          description="Live results from the saved dataset"
        >
          <Button variant="outline" disabled={busy} onClick={duplicate}>
            <RiFileCopyLine aria-hidden="true" /> Duplicate dataset
          </Button>
          <Button variant="outline" onClick={() => setMode('edit')}>
            <RiPencilLine aria-hidden="true" /> Edit definition
          </Button>
          <Button disabled={busy} onClick={openSnapshot}>
            <RiStackLine aria-hidden="true" /> Take snapshot now
          </Button>
          <Button
            variant="destructiveOutline"
            disabled={busy || usage.length > 0}
            title={usage.length ? 'Referenced datasets cannot be deleted' : 'Delete dataset'}
            onClick={() => {
              if (window.confirm('Delete this dataset permanently?')) perform('delete');
            }}
          >
            <RiDeleteBinLine aria-hidden="true" />
            Delete Dataset
          </Button>
        </WorkspaceHeader>
        <DatasetResultViewer
          key={selected.id + ':' + selected.revision}
          dataset={selected}
          analytics={client.analytics}
          values={values}
          onValuesChange={setValues}
        >
          <DatasetReferences usage={usage} />
        </DatasetResultViewer>
        {savingSnapshot && (
          <SaveSnapshotDialog
            client={client}
            source={{ kind: 'dataset', id: selected.id }}
            parameters={snapshotValues}
            defaultName={selected.name}
            onClose={() => setSavingSnapshot(false)}
            onSaved={setSavedSnapshot}
          />
        )}
        {savedSnapshot && (
          <p role="status">
            Snapshot saved.{' '}
            <a className="underline" href={`#analytics/snapshots/${savedSnapshot}`}>
              Open snapshot
            </a>
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </main>
    );
  }

  return (
    <main className={analyticsPageClass}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="outline" size="icon" aria-label="All datasets" onClick={close}>
            <RiArrowLeftLine aria-hidden="true" />
          </Button>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Analytics / Datasets</p>
            <h1 className="break-words text-xl font-semibold">
              {selected?.name || (copying ? draft.name || 'Dataset copy' : 'New dataset')}
            </h1>
            {copying && (
              <p className="text-xs text-muted-foreground">
                Dataset copy · Save to create a new dataset
              </p>
            )}
            {selected && (
              <p className="text-xs text-muted-foreground">Revision {selected.revision}</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </header>
      {error && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 xl:col-start-1">
          <Card>
            <CardHeader>
              <CardTitle>Query configuration</CardTitle>
              <CardDescription>
                Choose a statistics source or write a read-only SQL query.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="grid gap-1 text-sm">
                Name
                <Input
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                />
              </label>
              <fieldset className="space-y-2">
                <legend className="mb-2 text-sm font-medium">Query type</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      kind: 'statistics',
                      label: 'Built-in statistics',
                      description: 'Use an existing statistics source.',
                      Icon: RiDatabase2Line
                    },
                    {
                      kind: 'sql',
                      label: 'Custom Query',
                      description: 'Write a read-only query on operation metadata.',
                      Icon: RiCodeSSlashLine
                    }
                  ].map(({ kind, label, description, Icon }) => (
                    <label
                      key={kind}
                      className={
                        'flex cursor-pointer items-start gap-3 rounded-lg border p-3 focus-within:ring-2 focus-within:ring-ring ' +
                        (draft.definition.kind === kind
                          ? 'border-primary bg-primary/5'
                          : 'border-border bg-background hover:border-primary/50')
                      }
                    >
                      <input
                        type="radio"
                        name="query-kind"
                        value={kind}
                        checked={draft.definition.kind === kind}
                        className="sr-only"
                        onChange={() =>
                          updateDefinition(
                            kind === 'sql'
                              ? {
                                  kind: 'sql',
                                  dialect: 'sqlite',
                                  sql: 'SELECT path,\n       COUNT(*) AS requests\nFROM operation_metadata\nGROUP BY path'
                                }
                              : fresh().definition
                          )
                        }
                      />
                      <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                      <span className="space-y-1">
                        <span className="block text-sm font-medium">{label}</span>
                        <span className="block text-xs text-muted-foreground">{description}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {draft.definition.kind === 'statistics' ? (
                <fieldset className="space-y-2">
                  <legend className="mb-1 text-sm font-medium">Statistics source</legend>
                  <p className="text-xs text-muted-foreground">
                    Choose the shape of the result for this dataset.
                  </p>
                  <div className="grid gap-2">
                    {statisticsSources.map(
                      ({ provider, label, description, icon: Icon, parameters }) => (
                        <div key={provider} className="space-y-2">
                          <label
                            className={
                              'flex cursor-pointer items-center gap-3 rounded-lg border p-3 focus-within:ring-2 focus-within:ring-ring ' +
                              (draft.definition.provider === provider
                                ? 'border-primary bg-primary/5'
                                : 'border-border bg-background hover:border-primary/50')
                            }
                          >
                            <input
                              type="radio"
                              name="statistics-source"
                              value={provider}
                              checked={draft.definition.provider === provider}
                              className="sr-only"
                              onChange={() =>
                                updateDefinition({
                                  kind: 'statistics',
                                  provider,
                                  source_parameters: parameters
                                })
                              }
                            />
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                              <Icon className="size-5" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium">{label}</span>
                              <span className="block text-xs text-muted-foreground">
                                {description}
                              </span>
                            </span>
                            <span
                              aria-hidden="true"
                              className={
                                'size-4 shrink-0 rounded-full border ' +
                                (draft.definition.provider === provider
                                  ? 'border-[5px] border-primary bg-primary-foreground'
                                  : 'border-muted-foreground/50')
                              }
                            />
                          </label>
                          {draft.definition.provider === provider && (
                            <StatisticsSourceSettings
                              provider={provider}
                              parameters={draft.definition.source_parameters}
                              onChange={(source_parameters) =>
                                updateDefinition({ ...draft.definition, source_parameters })
                              }
                            />
                          )}
                        </div>
                      )
                    )}
                  </div>
                </fieldset>
              ) : (
                <SqlQueryEditor
                  analytics={client?.analytics}
                  value={draft.definition.sql}
                  onChange={(sql) => updateDefinition({ ...draft.definition, sql })}
                  onRun={() => perform('preview')}
                  running={busy}
                />
              )}
              <JsonEditorDetails
                summary="Advanced output schema"
                label="Output schema (JSON, optional)"
                value={fields}
                onChange={(next) => {
                  setFields(next);
                  markPreviewStale();
                }}
              />
            </CardContent>
          </Card>
        </div>
        <aside
          aria-label="Dataset settings"
          className="min-w-0 space-y-4 xl:sticky xl:top-4 xl:col-start-2 xl:row-start-1 xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto"
        >
          <Card>
            <CardContent className="pt-4">
              <div className="space-y-5">
                <section className="space-y-3">
                  <SectionHeading
                    title="Parameters"
                    description="Define the inputs available to callers."
                  >
                    <JsonModeButton
                      mode={parameterMode}
                      onChange={setParameterMode}
                      value={parameters}
                      label="parameter definitions"
                      validate={isParameterDefinitions}
                    />
                  </SectionHeading>
                  <ParameterDefinitions
                    value={parameters}
                    mode={parameterMode}
                    onChange={(next) => {
                      setParameters(next);
                      markPreviewStale();
                    }}
                  />
                </section>
                <section className="space-y-3 border-t border-border pt-5">
                  <SectionHeading
                    title="Preview inputs"
                    description="Supply values for a preview of this query."
                  >
                    {hasParameters && (
                      <JsonModeButton
                        mode={previewMode}
                        onChange={setPreviewMode}
                        value={values}
                        label="preview parameters"
                      />
                    )}
                  </SectionHeading>
                  {hasParameters ? (
                    <ParameterValues
                      definitions={previewDefinitions}
                      value={values}
                      mode={previewMode}
                      onChange={(next) => {
                        setValues(next);
                        markPreviewStale();
                      }}
                      label="Preview parameters"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {validParameters
                        ? 'Define a parameter to enter preview values.'
                        : 'Finish editing the parameter definitions to enter preview values.'}
                    </p>
                  )}
                </section>
              </div>
            </CardContent>
          </Card>
          {selected && <DatasetReferences usage={usage} />}
        </aside>
        <div className="min-w-0 scroll-mt-4 xl:col-start-1" ref={outputRef}>
          <DatasetQueryPane
            preview={preview}
            fields={outputFields}
            execution={execution}
            tab={outputTab}
            onTabChange={setOutputTab}
          />
        </div>
      </div>
      {savedSnapshot && (
        <p role="status">
          Snapshot saved.{' '}
          <a className="underline" href={`#analytics/snapshots/${savedSnapshot}`}>
            Open snapshot
          </a>
        </p>
      )}
      {savingSnapshot && (
        <SaveSnapshotDialog
          client={client}
          source={{ kind: 'dataset', id: selected.id }}
          parameters={snapshotValues}
          defaultName={selected.name}
          onClose={() => setSavingSnapshot(false)}
          onSaved={setSavedSnapshot}
        />
      )}
    </main>
  );
}

export default function AnalyticsApp({ route, onRouteChange, onOpenDashboard }) {
  const { client } = useInspectr();
  const navigate = (section, id) => {
    const next = { slug: 'analytics', operationId: section, subTab: id };
    if (onRouteChange) onRouteChange(next);
    else window.location.hash = `analytics/${section}${id ? `/${encodeURIComponent(id)}` : ''}`;
  };
  const [sectionReset, setSectionReset] = useState(0);
  const section = ['snapshots', 'pipelines', 'guide'].includes(route?.operationId)
    ? route.operationId
    : 'datasets';
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <nav aria-label="Analytics sections" className="border-b border-border bg-card">
        <div className={`${analyticsWidthClass} flex gap-2 px-4 sm:px-6 lg:px-8`}>
          {[
            ['datasets', 'Datasets', RiDatabase2Line],
            ['pipelines', 'Pipelines', RiGitBranchLine],
            ['snapshots', 'Snapshots', RiStackLine],
            ['guide', 'Workflow guide', RiGuideLine]
          ].map(([id, label, Icon]) => (
            <a
              key={id}
              href={`#analytics/${id}`}
              onClick={(event) => {
                if (
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey ||
                  event.button !== 0
                )
                  return;
                event.preventDefault();
                const allowed = window.dispatchEvent(
                  new CustomEvent('inspectr:before-navigate', {
                    cancelable: true,
                    detail: { hash: `#analytics/${id}` }
                  })
                );
                if (!allowed) return;
                if (id === section && !route?.subTab) setSectionReset((value) => value + 1);
                navigate(id);
              }}
              aria-current={section === id ? 'page' : undefined}
              className={
                'flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium ' +
                (section === id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground')
              }
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </a>
          ))}
        </div>
      </nav>
      {section === 'guide' ? (
        <AnalyticsWorkflowGuide
          client={client}
          onNavigate={(target, id) => {
            if (target === 'dashboards') {
              if (onOpenDashboard) onOpenDashboard(id);
              else if (onRouteChange)
                onRouteChange({ slug: 'dashboards', operationId: id || null, subTab: null });
              else
                window.location.hash = id ? `dashboards/${encodeURIComponent(id)}` : 'dashboards';
            } else navigate(target, id);
          }}
        />
      ) : section === 'pipelines' ? (
        <AnalyticsPipelines
          key={sectionReset}
          client={client}
          selectedId={route?.subTab}
          onSelect={(id) => navigate('pipelines', id)}
        />
      ) : section === 'snapshots' ? (
        <AnalyticsSnapshots
          client={client}
          selectedId={route?.subTab}
          onSelect={(id) => navigate('snapshots', id)}
        />
      ) : (
        <AnalyticsDatasets
          key={sectionReset}
          client={client}
          selectedId={route?.subTab}
          onSelect={(id) => navigate('datasets', id)}
        />
      )}
    </div>
  );
}
