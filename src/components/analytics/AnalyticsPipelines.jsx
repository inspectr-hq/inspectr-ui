import React, { useEffect, useState } from 'react';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.jsx';
import { newId } from '../dashboards/builder/model.js';

const pretty = (value) => JSON.stringify(value || {}, null, 2);
const blank = () => ({
  name: '',
  parameters: {},
  steps: [{ id: 'step_1', type: 'dataset', dataset_id: '', parameters: {} }],
  outputs: [{ step: 'step_1', name: 'result' }]
});

function JsonField({ label, value, onChange }) {
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <textarea
        className="min-h-20 rounded border border-input bg-background p-2 font-mono"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function toDraft(pipeline) {
  return {
    ...pipeline,
    parameterText: pretty(pipeline.parameters),
    steps: pipeline.steps.map((step) => ({
      ...step,
      parameterText: pretty(step.parameters),
      inputText: pretty(step.inputs)
    }))
  };
}

function toRequest(draft) {
  const parse = (text) => {
    const value = JSON.parse(text || '{}');
    if (!value || Array.isArray(value) || typeof value !== 'object')
      throw new Error('Expected a JSON object');
    return value;
  };
  return {
    name: draft.name,
    parameters: parse(draft.parameterText),
    steps: draft.steps.map((step) => ({
      id: step.id,
      type: step.type,
      ...(step.type === 'dataset'
        ? { dataset_id: step.dataset_id }
        : {
            query: step.query || '',
            dialect: 'sqlite',
            inputs: parse(step.inputText)
          }),
      parameters: parse(step.parameterText)
    })),
    outputs: draft.outputs
  };
}

export default function AnalyticsPipelines({ client, selectedId, onSelect }) {
  const [items, setItems] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [draft, setDraft] = useState(null);
  const [revision, setRevision] = useState(0);
  const [creating, setCreating] = useState(false);
  const [runs, setRuns] = useState([]);
  const [activeRun, setActiveRun] = useState(null);
  const [runParameters, setRunParameters] = useState('{}');
  const [requestKey, setRequestKey] = useState(() => newId());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let live = true;
    Promise.all([client.analytics.listPipelines(), client.analytics.list()])
      .then(([pipelines, saved]) => {
        if (live) {
          setItems(pipelines);
          setDatasets(saved);
        }
      })
      .catch((failure) => {
        if (live) setError(failure.message);
      });
    return () => {
      live = false;
    };
  }, [client, refresh]);

  useEffect(() => {
    let live = true;
    setError('');
    setActiveRun(null);
    setRuns([]);
    setRequestKey(newId());
    setRunParameters('{}');
    if (!selectedId) {
      if (!creating) setDraft(null);
      return () => {
        live = false;
      };
    }
    setCreating(false);
    client.analytics
      .getPipeline(selectedId)
      .then((pipeline) => {
        if (live) {
          setDraft(toDraft(pipeline));
          setRevision(pipeline.revision);
        }
      })
      .catch((failure) => {
        if (live) setError(failure.message);
      });
    return () => {
      live = false;
    };
  }, [client, selectedId]);

  useEffect(() => {
    if (!selectedId) return undefined;
    let live = true;
    const load = () =>
      client.analytics
        .listRuns(100, 0, undefined, selectedId)
        .then((data) => {
          if (live) setRuns(data);
        })
        .catch((failure) => {
          if (live) setError(failure.message);
        });
    load();
    return () => {
      live = false;
    };
  }, [client, selectedId, refresh]);

  useEffect(() => {
    if (!activeRun || !['queued', 'running'].includes(activeRun.status)) return undefined;
    let live = true;
    const timer = setInterval(() => {
      client.analytics
        .getRun(activeRun.id)
        .then((run) => {
          if (!live) return;
          setActiveRun(run);
          if (!['queued', 'running'].includes(run.status)) setRefresh((n) => n + 1);
        })
        .catch((failure) => {
          if (live) setError(failure.message);
        });
    }, 1000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [client, activeRun?.id, activeRun?.status]);

  const updateStep = (index, patch) =>
    setDraft((current) => ({
      ...current,
      steps: current.steps.map((step, i) => (i === index ? { ...step, ...patch } : step))
    }));
  const moveStep = (index, direction) =>
    setDraft((current) => {
      const steps = [...current.steps];
      [steps[index], steps[index + direction]] = [steps[index + direction], steps[index]];
      return { ...current, steps };
    });
  const action = async (work) => {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };
  const save = () =>
    action(async () => {
      const request = toRequest(draft);
      const saved = creating
        ? await client.analytics.createPipeline(request)
        : await client.analytics.updatePipeline(selectedId, revision, request);
      setDraft(toDraft(saved));
      setRevision(saved.revision);
      setCreating(false);
      setRefresh((n) => n + 1);
      onSelect(saved.id);
    });
  const run = () =>
    action(async () => {
      const parameters = JSON.parse(runParameters);
      const result = await client.analytics.runPipeline(selectedId, {
        parameters,
        idempotency_key: requestKey
      });
      setActiveRun(result);
      setRequestKey(newId());
      setRefresh((n) => n + 1);
    });
  const create = () => {
    if (selectedId) onSelect(null);
    setCreating(true);
    setDraft(toDraft(blank()));
    setRevision(0);
    setError('');
  };
  const addStep = () =>
    setDraft((current) => {
      let number = 1;
      while (current.steps.some((step) => step.id === `step_${number}`)) number += 1;
      return {
        ...current,
        steps: [
          ...current.steps,
          {
            id: `step_${number}`,
            type: 'sql',
            query: '',
            parameterText: '{}',
            inputText: '{}'
          }
        ]
      };
    });

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 overflow-auto p-6 text-foreground">
      <h1 className="text-2xl font-semibold">Pipelines</h1>
      {error && <p role="alert">{error}</p>}
      <div className="grid gap-5 md:grid-cols-[minmax(12rem,1fr)_minmax(0,3fr)]">
        <aside className="space-y-2" aria-label="Saved pipelines">
          <Button onClick={create}>New pipeline</Button>
          {items.map((item) => (
            <Button
              key={item.id}
              variant={selectedId === item.id ? 'secondary' : 'outline'}
              className="w-full justify-start"
              onClick={() => {
                setCreating(false);
                onSelect(item.id);
              }}
            >
              {item.name}
            </Button>
          ))}
        </aside>
        {draft && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>{creating ? 'New pipeline' : 'Pipeline definition'}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <label className="grid gap-1 text-sm">
                  Name
                  <Input
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  />
                </label>
                <JsonField
                  label="Run parameter definitions (JSON)"
                  value={draft.parameterText}
                  onChange={(parameterText) => setDraft({ ...draft, parameterText })}
                />
                {draft.steps.map((step, index) => (
                  <section key={index} className="space-y-3 rounded border border-border p-3">
                    <h3 className="font-semibold">Step {index + 1}</h3>
                    <label className="grid gap-1 text-sm">
                      Step ID
                      <Input
                        value={step.id}
                        onChange={(event) => updateStep(index, { id: event.target.value })}
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      Step type
                      <select
                        value={step.type}
                        onChange={(event) => updateStep(index, { type: event.target.value })}
                      >
                        <option value="dataset">Dataset</option>
                        <option value="sql">SQL</option>
                      </select>
                    </label>
                    {step.type === 'dataset' ? (
                      <label className="grid gap-1 text-sm">
                        Dataset
                        <select
                          value={step.dataset_id || ''}
                          onChange={(event) =>
                            updateStep(index, { dataset_id: event.target.value })
                          }
                        >
                          <option value="">Select a dataset</option>
                          {datasets.map((dataset) => (
                            <option key={dataset.id} value={dataset.id}>
                              {dataset.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <>
                        <JsonField
                          label="SQL input aliases to earlier step IDs (JSON)"
                          value={step.inputText}
                          onChange={(inputText) => updateStep(index, { inputText })}
                        />
                        <label className="grid gap-1 text-sm">
                          SQL query
                          <textarea
                            className="min-h-24 rounded border border-input bg-background p-2 font-mono"
                            value={step.query || ''}
                            onChange={(event) => updateStep(index, { query: event.target.value })}
                          />
                        </label>
                      </>
                    )}
                    <JsonField
                      label="Step parameters (JSON)"
                      value={step.parameterText}
                      onChange={(parameterText) => updateStep(index, { parameterText })}
                    />
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        disabled={!index}
                        onClick={() => moveStep(index, -1)}
                      >
                        Move up
                      </Button>
                      <Button
                        variant="outline"
                        disabled={index === draft.steps.length - 1}
                        onClick={() => moveStep(index, 1)}
                      >
                        Move down
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() =>
                          setDraft({ ...draft, steps: draft.steps.filter((_, i) => i !== index) })
                        }
                      >
                        Remove step
                      </Button>
                    </div>
                  </section>
                ))}
                <Button variant="outline" onClick={addStep}>
                  Add SQL step
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      steps: [
                        ...draft.steps,
                        {
                          id: `dataset_${newId().replaceAll('-', '').slice(0, 8)}`,
                          type: 'dataset',
                          dataset_id: '',
                          parameterText: '{}',
                          inputText: '{}'
                        }
                      ]
                    })
                  }
                >
                  Add dataset step
                </Button>
                <h3 className="font-semibold">Published outputs</h3>
                {draft.outputs.map((output, index) => (
                  <div key={index} className="flex gap-2">
                    <label className="grid flex-1 gap-1 text-sm">
                      Output name
                      <Input
                        value={output.name}
                        onChange={(event) =>
                          setDraft({
                            ...draft,
                            outputs: draft.outputs.map((o, i) =>
                              i === index ? { ...o, name: event.target.value } : o
                            )
                          })
                        }
                      />
                    </label>
                    <label className="grid flex-1 gap-1 text-sm">
                      Output step
                      <select
                        value={output.step}
                        onChange={(event) =>
                          setDraft({
                            ...draft,
                            outputs: draft.outputs.map((o, i) =>
                              i === index ? { ...o, step: event.target.value } : o
                            )
                          })
                        }
                      >
                        {draft.steps.map((step) => (
                          <option key={step.id}>{step.id}</option>
                        ))}
                      </select>
                    </label>
                    <Button
                      variant="outline"
                      onClick={() =>
                        setDraft({ ...draft, outputs: draft.outputs.filter((_, i) => i !== index) })
                      }
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                <Button
                  variant="outline"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      outputs: [...draft.outputs, { step: draft.steps[0]?.id || '', name: '' }]
                    })
                  }
                >
                  Add output
                </Button>
                <div className="flex gap-2">
                  <Button
                    disabled={busy}
                    onClick={() =>
                      action(async () => {
                        await client.analytics.validatePipeline(toRequest(draft));
                        setError('Definition is valid.');
                      })
                    }
                  >
                    Validate
                  </Button>
                  <Button disabled={busy} onClick={save}>
                    Save pipeline
                  </Button>
                  {!creating && (
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm('Delete this pipeline permanently?'))
                          action(async () => {
                            await client.analytics.deletePipeline(selectedId, revision);
                            setDraft(null);
                            onSelect(null);
                            setRefresh((n) => n + 1);
                          });
                      }}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
            {!creating && selectedId && (
              <Card>
                <CardHeader>
                  <CardTitle>Run pipeline</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <JsonField
                    label="Run parameters (JSON)"
                    value={runParameters}
                    onChange={(value) => {
                      setRunParameters(value);
                      setRequestKey(newId());
                    }}
                  />
                  <Button disabled={busy} onClick={run}>
                    Run pipeline
                  </Button>
                  <h3 className="font-semibold">Run history</h3>
                  {runs.map((item) => (
                    <Button key={item.id} variant="outline" onClick={() => setActiveRun(item)}>
                      {item.status} · {item.id.slice(0, 8)}
                    </Button>
                  ))}
                  {activeRun && (
                    <section className="space-y-2">
                      <p role="status">{activeRun.status}</p>
                      {activeRun.error && <p role="alert">{activeRun.error}</p>}
                      {activeRun.steps?.map((step) => (
                        <details key={step.id}>
                          <summary>
                            {step.id} · {step.status}
                          </summary>
                          {step.error && <p>{step.error}</p>}
                          {step.preview && (
                            <pre className="overflow-auto text-xs">{pretty(step.preview)}</pre>
                          )}
                        </details>
                      ))}
                      {activeRun.snapshot_id && (
                        <a
                          className="underline"
                          href={`#analytics/snapshots/${activeRun.snapshot_id}`}
                        >
                          Open snapshot
                        </a>
                      )}
                      {['queued', 'running'].includes(activeRun.status) && (
                        <Button
                          variant="outline"
                          onClick={() =>
                            action(async () =>
                              setActiveRun(await client.analytics.cancelRun(activeRun.id))
                            )
                          }
                        >
                          Cancel run
                        </Button>
                      )}
                    </section>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
