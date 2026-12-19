import React, { useEffect, useState } from 'react';
import { useInspectr } from '../../context/InspectrContext.jsx';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import AnalyticsSnapshots from './AnalyticsSnapshots.jsx';
import AnalyticsPipelines from './AnalyticsPipelines.jsx';
import SaveSnapshotDialog from './SaveSnapshotDialog.jsx';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card.jsx';

const fresh = () => ({
  name: '',
  definition: { kind: 'statistics', provider: 'statistics.overview', source_parameters: {} },
  parameters: {}
});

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
  const [fields, setFields] = useState('');
  const [preview, setPreview] = useState(null);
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
    setError('');
    setPreview(null);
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

  const updateDefinition = (definition) => {
    setDraft((current) => ({ ...current, definition, fields: undefined }));
    setPreview(null);
    setFields('');
  };
  const makeRequest = () => ({
    ...draft,
    parameters: JSON.parse(parameters),
    fields: fields.trim() ? JSON.parse(fields) : undefined
  });
  const perform = async (action) => {
    setBusy(true);
    setError('');
    try {
      if (action === 'preview') {
        const data = await client.analytics.preview(makeRequest(), JSON.parse(values));
        setPreview({ ...data.result, truncated: data.truncated });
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
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 overflow-auto p-6 text-foreground">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Reusable queries for dashboards and agents.
          </p>
        </div>
        <Button onClick={() => open(null)}>New dataset</Button>
      </header>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="grid gap-5 md:grid-cols-[minmax(12rem,1fr)_minmax(0,3fr)]">
        <section aria-label="Saved datasets" className="space-y-2">
          <h2 className="font-semibold">Datasets</h2>
          {!items.length && <p className="text-sm text-muted-foreground">No saved datasets yet.</p>}
          {items.map((item) => (
            <Button
              key={item.id}
              variant={selected?.id === item.id ? 'secondary' : 'outline'}
              className="w-full justify-start"
              onClick={() => open(item)}
            >
              {item.name}
            </Button>
          ))}
        </section>
        {draft && (
          <Card>
            <CardHeader>
              <CardTitle>{selected ? 'Edit dataset' : 'Create dataset'}</CardTitle>
              <CardDescription>
                {selected ? `Revision ${selected.revision}` : 'Define a reusable query.'}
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
              <label className="grid gap-1 text-sm">
                Query type
                <select
                  className="rounded border border-input bg-background p-2"
                  value={draft.definition.kind}
                  onChange={(event) =>
                    updateDefinition(
                      event.target.value === 'sql'
                        ? {
                            kind: 'sql',
                            dialect: 'sqlite',
                            sql: 'SELECT path, COUNT(*) AS requests FROM operation_metadata GROUP BY path'
                          }
                        : fresh().definition
                    )
                  }
                >
                  <option value="statistics">Built-in statistics</option>
                  <option value="sql">SQLite SQL</option>
                </select>
              </label>
              {draft.definition.kind === 'statistics' ? (
                <label className="grid gap-1 text-sm">
                  Statistics source
                  <select
                    className="rounded border border-input bg-background p-2"
                    value={draft.definition.provider}
                    onChange={(event) =>
                      updateDefinition({
                        kind: 'statistics',
                        provider: event.target.value,
                        source_parameters:
                          event.target.value === 'statistics.aggregate'
                            ? { dimension: 'path', limit: 20 }
                            : event.target.value === 'statistics.buckets'
                              ? { interval: 'day' }
                              : {}
                      })
                    }
                  >
                    <option value="statistics.overview">Request overview</option>
                    <option value="statistics.buckets">Requests over time</option>
                    <option value="statistics.aggregate">Ranked requests</option>
                  </select>
                </label>
              ) : (
                <label className="grid gap-1 text-sm">
                  SQL
                  <textarea
                    className="min-h-36 rounded border border-input bg-background p-2 font-mono"
                    value={draft.definition.sql}
                    onChange={(event) =>
                      updateDefinition({ ...draft.definition, sql: event.target.value })
                    }
                  />
                </label>
              )}
              <label className="grid gap-1 text-sm">
                Parameter definitions (JSON)
                <textarea
                  className="min-h-20 rounded border border-input bg-background p-2 font-mono"
                  value={parameters}
                  onChange={(event) => setParameters(event.target.value)}
                />
              </label>
              <label className="grid gap-1 text-sm">
                Output schema (JSON, optional)
                <textarea
                  className="min-h-20 rounded border border-input bg-background p-2 font-mono"
                  placeholder="Inferred from the query when left blank"
                  value={fields}
                  onChange={(event) => setFields(event.target.value)}
                />
              </label>
              <label className="grid gap-1 text-sm">
                Preview parameters (JSON)
                <textarea
                  className="min-h-16 rounded border border-input bg-background p-2 font-mono"
                  value={values}
                  onChange={(event) => setValues(event.target.value)}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button disabled={busy} onClick={() => perform('save')}>
                  Save dataset
                </Button>
                <Button disabled={busy} variant="outline" onClick={() => perform('preview')}>
                  Preview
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
                    Save snapshot
                  </Button>
                )}
                {selected && (
                  <Button
                    disabled={busy || usage.length > 0}
                    variant="destructiveOutline"
                    onClick={() => perform('delete')}
                  >
                    Delete
                  </Button>
                )}
              </div>
              {selected?.fields?.length > 0 && (
                <section>
                  <h3 className="font-semibold">Output schema</h3>
                  <ul className="text-sm">
                    {selected.fields.map((field) => (
                      <li key={field.name}>
                        {field.name} · {field.type} {field.unit || ''}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {selected && (
                <section>
                  <h3 className="font-semibold">References</h3>
                  {usage.length ? (
                    <ul>
                      {usage.map((ref) => (
                        <li key={ref.dashboard_id || ref.pipeline_id}>
                          {ref.name}
                          {ref.pipeline_id ? ' (pipeline)' : ''}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No references.</p>
                  )}
                </section>
              )}
              {preview && (
                <section aria-label="Query preview">
                  <h3 className="font-semibold">Preview</h3>
                  <div className="overflow-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr>
                          {preview.fields?.map((field) => (
                            <th key={field.name}>{field.name}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {preview.rows?.map((row, index) => (
                          <tr key={index}>
                            {row.map((value, i) => (
                              <td key={i} className="border-t border-border py-1">
                                {String(value ?? '')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {preview.truncated && <p>Preview limited to the first results.</p>}
                </section>
              )}
            </CardContent>
          </Card>
        )}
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

export default function AnalyticsApp({ route }) {
  const { client } = useInspectr();
  const section = ['snapshots', 'pipelines'].includes(route?.operationId)
    ? route.operationId
    : 'datasets';
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <nav aria-label="Analytics sections" className="flex gap-4 border-b border-border px-6 py-3">
        <a href="#analytics/datasets" aria-current={section === 'datasets' ? 'page' : undefined}>
          Datasets
        </a>
        <a href="#analytics/pipelines" aria-current={section === 'pipelines' ? 'page' : undefined}>
          Pipelines
        </a>
        <a href="#analytics/snapshots" aria-current={section === 'snapshots' ? 'page' : undefined}>
          Snapshots
        </a>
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
