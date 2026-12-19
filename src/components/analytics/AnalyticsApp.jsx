import React, { useEffect, useRef, useState } from 'react';
import {
  RiDatabase2Line,
  RiPlayLine,
  RiSaveLine,
  RiCameraLine,
  RiDeleteBinLine,
  RiGitBranchLine,
  RiStackLine,
  RiCodeSSlashLine,
  RiDashboardLine,
  RiArrowRightSLine,
  RiLineChartLine,
  RiBarChartLine
} from '@remixicon/react';
import {
  ResourceLibrary,
  WorkspaceHeader,
  SectionHeading,
  ParameterDefinitions,
  ParameterValues
} from './AnalyticsWorkspace.jsx';
import { useInspectr } from '../../context/InspectrContext.jsx';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import AnalyticsSnapshots from './AnalyticsSnapshots.jsx';
import AnalyticsPipelines from './AnalyticsPipelines.jsx';
import SaveSnapshotDialog from './SaveSnapshotDialog.jsx';
import SqlQueryEditor from './SqlQueryEditor.jsx';
import DatasetQueryPane from './DatasetQueryPane.jsx';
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

export function AnalyticsDatasets({ client }) {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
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
  const [busy, setBusy] = useState(false);
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [snapshotValues, setSnapshotValues] = useState({});
  const [savedSnapshot, setSavedSnapshot] = useState('');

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
    inputRevision.current += 1;
    setError('');
    setPreview(null);
    setExecution(null);
    setOutputTab('results');
    setUsage([]);
    setValues('{}');
    setSelected(item || null);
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
        setSelected(null);
        setDraft(null);
      } else {
        const request = makeRequest();
        const saved = selected
          ? await client.analytics.update(selected.id, selected.revision, request)
          : await client.analytics.create(request);
        setItems((current) => [...current.filter((item) => item.id !== saved.id), saved]);
        setSelected(saved);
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

  if (!draft)
    return (
      <ResourceLibrary
        title="Datasets"
        description="Reusable queries for dashboards and agents."
        createLabel="New dataset"
        onCreate={() => open(null)}
        items={items}
        renderIcon={RiDatabase2Line}
        getIcon={(item) => (item.definition?.kind === 'sql' ? RiCodeSSlashLine : RiDatabase2Line)}
        searchLabel="Search datasets"
        describe={(item) => {
          const count = item.fields?.length || 0;
          const providers = {
            'statistics.overview': 'Request overview',
            'statistics.buckets': 'Requests over time',
            'statistics.aggregate': 'Ranked requests'
          };
          return {
            description:
              item.definition?.kind === 'sql'
                ? 'SQLite query'
                : providers[item.definition?.provider] || 'Built-in statistics',
            tags: [`Revision ${item.revision}`, `${count} ${count === 1 ? 'field' : 'fields'}`]
          };
        }}
        onOpen={open}
      />
    );

  const actions = (
    <>
      <Button disabled={busy || invalidSourceLimit} onClick={() => perform('save')}>
        <RiSaveLine aria-hidden="true" />
        Save dataset
      </Button>
      {selected && (
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => {
            try {
              setSnapshotValues(JSON.parse(values));
              setSavingSnapshot(true);
            } catch (failure) {
              setError(failure.message);
            }
          }}
        >
          <RiCameraLine aria-hidden="true" />
          Save snapshot
        </Button>
      )}
      {selected && (
        <Button
          variant="destructiveOutline"
          size="icon"
          aria-label="Delete dataset"
          disabled={busy || usage.length > 0}
          onClick={() => {
            if (window.confirm('Delete this dataset permanently?')) perform('delete');
          }}
        >
          <RiDeleteBinLine aria-hidden="true" />
        </Button>
      )}
    </>
  );

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4 text-foreground sm:p-6 lg:p-8">
      <WorkspaceHeader
        backLabel="All datasets"
        onBack={() => {
          setDraft(null);
          setSelected(null);
          setError('');
        }}
        title={selected?.name || 'New dataset'}
        icon={RiDatabase2Line}
        description={
          selected ? `Dataset · Revision ${selected.revision}` : 'Create a reusable query'
        }
      >
        {actions}
      </WorkspaceHeader>
      {error && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Query configuration</CardTitle>
          <CardDescription>
            Choose a statistics source or write a read-only SQLite query.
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
                          <span className="block text-xs text-muted-foreground">{description}</span>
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
          <div className="space-y-5 border-t border-border pt-5">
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
              {draft.definition.kind !== 'sql' && (
                <div className="flex justify-end border-t border-border pt-3">
                  <Button
                    type="button"
                    disabled={busy || invalidSourceLimit}
                    onClick={() => perform('preview')}
                  >
                    <RiPlayLine aria-hidden="true" />
                    {busy ? 'Running...' : 'Run preview'}
                  </Button>
                </div>
              )}
            </section>
          </div>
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
      <div ref={outputRef} className="scroll-mt-4">
        <DatasetQueryPane
          preview={preview}
          fields={outputFields}
          execution={execution}
          tab={outputTab}
          onTabChange={setOutputTab}
        />
      </div>
      {selected && (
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
      )}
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

export default function AnalyticsApp({ route }) {
  const { client } = useInspectr();
  const section = ['snapshots', 'pipelines'].includes(route?.operationId)
    ? route.operationId
    : 'datasets';
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <nav aria-label="Analytics sections" className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl gap-2 px-4 sm:px-6 lg:px-8">
          {[
            ['datasets', 'Datasets', RiDatabase2Line],
            ['pipelines', 'Pipelines', RiGitBranchLine],
            ['snapshots', 'Snapshots', RiStackLine]
          ].map(([id, label, Icon]) => (
            <a
              key={id}
              href={`#analytics/${id}`}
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
      {section === 'pipelines' ? (
        <AnalyticsPipelines
          client={client}
          selectedId={route?.subTab}
          onSelect={(id) => {
            window.location.hash = id ? `analytics/pipelines/${id}` : 'analytics/pipelines';
          }}
        />
      ) : section === 'snapshots' ? (
        <AnalyticsSnapshots
          client={client}
          selectedId={route?.subTab}
          onSelect={(id) => {
            window.location.hash = id ? `analytics/snapshots/${id}` : 'analytics/snapshots';
          }}
        />
      ) : (
        <AnalyticsDatasets client={client} />
      )}
    </div>
  );
}
