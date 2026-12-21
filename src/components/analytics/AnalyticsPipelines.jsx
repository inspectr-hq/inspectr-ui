import React, { useEffect, useRef, useState } from 'react';
import {
  RiGitBranchLine,
  RiDatabase2Line,
  RiCodeSSlashLine,
  RiPlayLine,
  RiSaveLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiArrowUpLine,
  RiArrowDownLine,
  RiAddLine
} from '@remixicon/react';
import {
  ResourceLibrary,
  analyticsPageClass,
  WorkspaceHeader,
  SectionHeading,
  ParameterDefinitions,
  ParameterValues,
  ResultTable,
  controlClass
} from './AnalyticsWorkspace.jsx';
import { Button } from '../ui/button.jsx';
import PipelineStepFlow, { savePipelineLayout } from './PipelineStepFlow.jsx';
import PipelineStepPreview from './PipelineStepPreview.jsx';
import DatasetPicker from './DatasetPicker.jsx';
import { JsonEditorDetails } from './JsonEditor.jsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs.jsx';
import { Input } from '../ui/input.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.jsx';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '../ui/dialog.jsx';
import { newId } from '../dashboards/builder/model.js';

const pretty = (value) => JSON.stringify(value || {}, null, 2);
const blank = () => ({
  name: '',
  parameters: {},
  steps: [{ id: 'step_1', type: 'dataset', dataset_id: '', parameters: {} }],
  outputs: [{ step: 'step_1', name: 'result' }]
});

function PipelineDatasetPicker({ datasets, value, client, onChange }) {
  const options = datasets.map((dataset) => ({
    key: dataset.id,
    label: dataset.name,
    source: { type: 'dataset' },
    fields: dataset.fields || [],
    detailLabel:
      dataset.definition?.kind === 'sql'
        ? 'Custom query'
        : dataset.definition?.provider
          ? 'Built-in statistics'
          : undefined,
    description:
      dataset.definition?.kind === 'sql'
        ? 'Saved custom SQL query.'
        : dataset.definition?.provider
          ? `Saved statistics source: ${dataset.definition.provider}.`
          : 'Saved dataset query.'
  }));
  const preview = client?.analytics?.previewSaved
    ? async (option) => {
        const response = await client.analytics.previewSaved(option.key, {});
        return response.result;
      }
    : undefined;
  return (
    <DatasetPicker
      options={options}
      value={value}
      onChange={onChange}
      onPreview={preview}
      description="Inspect a saved dataset before using it as a pipeline step. Changing it clears the step parameter mappings."
      previewHint="Preview with default parameters. Use the step Preview tab to test mapped run parameters."
    />
  );
}

function parseObject(text) {
  try {
    const value = JSON.parse(text || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function StepIdInput({ value, onChange }) {
  const [text, setText] = useState(value);
  return (
    <Input
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => {
        const next = text.trim();
        if (next && next !== value) {
          setText(next);
          if (onChange(next) === false) setText(value);
        } else setText(value);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }}
    />
  );
}

function StepInputs({ value, earlier, onChange }) {
  const inputs = parseObject(value);
  const commit = (next) => onChange(JSON.stringify(next, null, 2));
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Input tables</p>
      <p className="text-xs text-muted-foreground">Give earlier results an alias to use in SQL.</p>
      {Object.entries(inputs).map(([alias, source]) => (
        <div key={alias} className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <label className="grid gap-1 text-xs">
            SQL alias
            <Input
              defaultValue={alias}
              onBlur={(event) => {
                const nextAlias = event.target.value.trim();
                if (!nextAlias || nextAlias === alias || inputs[nextAlias]) {
                  event.target.value = alias;
                  return;
                }
                const next = Object.fromEntries(
                  Object.entries(inputs).map(([key, entry]) => [
                    key === alias ? nextAlias : key,
                    entry
                  ])
                );
                commit(next);
              }}
            />
          </label>
          <label className="grid gap-1 text-xs">
            Earlier step
            <select
              className={controlClass}
              value={source}
              onChange={(event) => commit({ ...inputs, [alias]: event.target.value })}
            >
              {earlier.map((step) => (
                <option key={step.id} value={step.id}>
                  {step.id}
                </option>
              ))}
            </select>
          </label>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const next = { ...inputs };
              delete next[alias];
              commit(next);
            }}
          >
            Remove
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        disabled={!earlier.length}
        onClick={() => {
          let index = 1;
          while (inputs['input_' + index]) index += 1;
          commit({ ...inputs, ['input_' + index]: earlier[0].id });
        }}
      >
        <RiAddLine aria-hidden="true" />
        Add input table
      </Button>
      <JsonEditorDetails
        summary="Edit input mapping as JSON"
        label="SQL input aliases to earlier step IDs (JSON)"
        value={value}
        onChange={onChange}
        requireObject
      />
    </div>
  );
}

function StepParameters({ step, dataset, parameters, onChange }) {
  const values = parseObject(step.parameterText);
  const pipelineParams = parseObject(parameters);
  const definitions = dataset?.parameters || {};
  const update = (name, value) => {
    const next = { ...values };
    if (value === undefined) delete next[name];
    else next[name] = value;
    onChange(JSON.stringify(next, null, 2));
  };
  return (
    <div className="space-y-2">
      {step.type === 'dataset' &&
        Object.entries(definitions).map(([name, definition]) => {
          const compatible = Object.entries(pipelineParams).filter(
            ([, param]) => param.type === definition.type
          );
          const current = values[name];
          return (
            <label key={name} className="grid gap-1 text-sm font-medium">
              {name}
              <select
                className={controlClass}
                value={
                  current === undefined
                    ? ''
                    : typeof current === 'string' && current.startsWith('$params.')
                      ? current
                      : '__literal'
                }
                onChange={(event) =>
                  update(
                    name,
                    event.target.value === '__literal'
                      ? definition.type === 'number'
                        ? 0
                        : definition.type === 'boolean'
                          ? false
                          : ''
                      : event.target.value === ''
                        ? undefined
                        : event.target.value
                  )
                }
              >
                <option value="">Use dataset default</option>
                {compatible.map(([key]) => (
                  <option key={key} value={'$params.' + key}>
                    Run parameter: {key}
                  </option>
                ))}
                <option value="__literal">Custom value</option>
              </select>
              {current !== undefined &&
                !(typeof current === 'string' && current.startsWith('$params.')) &&
                (definition.type === 'boolean' ? (
                  <select
                    className={controlClass}
                    value={String(current)}
                    onChange={(event) => update(name, event.target.value === 'true')}
                  >
                    <option value="true">True</option>
                    <option value="false">False</option>
                  </select>
                ) : (
                  <Input
                    value={String(current)}
                    type={
                      definition.type === 'number'
                        ? 'number'
                        : definition.type === 'month'
                          ? 'month'
                          : 'text'
                    }
                    onChange={(event) =>
                      update(
                        name,
                        definition.type === 'number'
                          ? Number(event.target.value)
                          : event.target.value
                      )
                    }
                  />
                ))}
            </label>
          );
        })}
      <JsonEditorDetails
        summary="Advanced step parameters"
        label="Step parameters (JSON)"
        value={step.parameterText}
        onChange={onChange}
        requireObject
      />
    </div>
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
  const [selectedStep, setSelectedStep] = useState(0);
  const [stepTab, setStepTab] = useState('settings');
  const [canvasExpanded, setCanvasExpanded] = useState(false);
  const outputsRef = useRef(null);
  const canvasLayout = useRef(null);
  const [runs, setRuns] = useState([]);
  const [activeRun, setActiveRun] = useState(null);
  const [runParameters, setRunParameters] = useState('{}');
  const [savedParameters, setSavedParameters] = useState({});
  const [runDialogOpen, setRunDialogOpen] = useState(false);
  const [runError, setRunError] = useState('');
  const [validation, setValidation] = useState(null);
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
    setRunDialogOpen(false);
    setRunError('');
    setSavedParameters({});
    if (!selectedId) {
      if (!creating) setDraft(null);
      return () => {
        live = false;
      };
    }
    setCreating(false);
    setDraft(null);
    client.analytics
      .getPipeline(selectedId)
      .then((pipeline) => {
        if (live) {
          setDraft(toDraft(pipeline));
          canvasLayout.current = null;
          setSelectedStep(0);
          setRevision(pipeline.revision);
          setSavedParameters(pipeline.parameters || {});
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
    setDraft((current) => {
      const previousId = current.steps[index].id;
      const renamed = patch.id && previousId && patch.id !== previousId;
      return {
        ...current,
        steps: current.steps.map((step, i) => {
          let next = i === index ? { ...step, ...patch } : step;
          if (renamed && next.type === 'sql') {
            try {
              const inputs = JSON.parse(next.inputText || '{}');
              if (Object.values(inputs).includes(previousId)) {
                next = {
                  ...next,
                  inputText: pretty(
                    Object.fromEntries(
                      Object.entries(inputs).map(([alias, id]) => [
                        alias,
                        id === previousId ? patch.id : id
                      ])
                    )
                  )
                };
              }
            } catch {
              // Preserve incomplete advanced JSON while editing.
            }
          }
          return next;
        }),
        outputs: renamed
          ? current.outputs.map((output) =>
              output.step === previousId ? { ...output, step: patch.id } : output
            )
          : current.outputs
      };
    });
  const connectSteps = (source, target) => {
    const sourceId = draft.steps[source]?.id;
    const step = draft.steps[target];
    if (!sourceId || !step || step.type !== 'sql' || source >= target) return false;
    let inputs;
    try {
      inputs = JSON.parse(step.inputText || '{}');
      if (!inputs || Array.isArray(inputs) || typeof inputs !== 'object') throw new Error();
    } catch {
      setError('Fix the SQL input mapping before adding a connection.');
      return false;
    }
    if (Object.values(inputs).includes(sourceId)) {
      setError('This step already uses that input.');
      return false;
    }
    const base = sourceId.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^(?=\d)/, '_') || 'input';
    let alias = base;
    let suffix = 2;
    while (Object.hasOwn(inputs, alias)) alias = base + '_' + suffix++;
    setError('');
    updateStep(target, { inputText: pretty({ ...inputs, [alias]: sourceId }) });
    setSelectedStep(target);
    return true;
  };
  const moveStep = (index, direction) => {
    setSelectedStep(index + direction);
    setDraft((current) => {
      const steps = [...current.steps];
      [steps[index], steps[index + direction]] = [steps[index + direction], steps[index]];
      return { ...current, steps };
    });
  };
  const removeStep = (index) => {
    setDraft((current) => ({ ...current, steps: current.steps.filter((_, i) => i !== index) }));
    setSelectedStep(Math.max(0, index - 1));
  };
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
      savePipelineLayout(saved.id, canvasLayout.current);
      setDraft(toDraft(saved));
      setRevision(saved.revision);
      setSavedParameters(saved.parameters || {});
      setCreating(false);
      setRefresh((n) => n + 1);
      onSelect(saved.id);
    });
  const run = async () => {
    setBusy(true);
    setRunError('');
    try {
      const parameters = JSON.parse(runParameters);
      if (!parameters || typeof parameters !== 'object' || Array.isArray(parameters)) {
        throw new Error('Run parameters must be a JSON object.');
      }
      const result = await client.analytics.runPipeline(selectedId, {
        parameters,
        idempotency_key: requestKey
      });
      setActiveRun(result);
      setRequestKey(newId());
      setRefresh((n) => n + 1);
      setRunDialogOpen(false);
    } catch (failure) {
      setRunError(failure.message);
    } finally {
      setBusy(false);
    }
  };
  const create = () => {
    if (selectedId) onSelect(null);
    setCreating(true);
    setDraft(toDraft(blank()));
    canvasLayout.current = null;
    setSelectedStep(0);
    setRevision(0);
    setError('');
  };
  const addStep = (type) => {
    setSelectedStep(draft.steps.length);
    setDraft((current) => {
      let number = 1;
      while (current.steps.some((step) => step.id === `step_${number}`)) number += 1;
      return {
        ...current,
        steps: [
          ...current.steps,
          {
            id: `step_${number}`,
            type,
            ...(type === 'sql' ? { query: '' } : { dataset_id: '' }),
            parameterText: '{}',
            inputText: '{}'
          }
        ]
      };
    });
  };

  const validate = async () => {
    setBusy(true);
    setValidation(null);
    try {
      await client.analytics.validatePipeline(toRequest(draft));
      setValidation({ draft, message: 'Pipeline definition is valid.' });
    } catch (failure) {
      setValidation({ draft, failed: true, message: failure.message });
    } finally {
      setBusy(false);
    }
  };
  const openRun = () => {
    setRunError('');
    setRunDialogOpen(true);
  };
  const remove = () => {
    if (window.confirm('Delete this pipeline permanently?'))
      action(async () => {
        await client.analytics.deletePipeline(selectedId, revision);
        setDraft(null);
        onSelect(null);
        setRefresh((n) => n + 1);
      });
  };
  if (!draft)
    return (
      <ResourceLibrary
        title="Pipelines"
        description="Compose datasets and SQL into reusable, multi-step analyses."
        createLabel="New pipeline"
        onCreate={create}
        items={items}
        renderIcon={RiGitBranchLine}
        searchLabel="Search pipelines"
        onOpen={(item) => {
          setCreating(false);
          onSelect(item.id);
        }}
        describe={(item) => ({
          description: 'Ordered analytics pipeline',
          tags: [
            `${item.steps?.length || 0} steps`,
            `${item.outputs?.length || 0} outputs`,
            `Revision ${item.revision}`
          ]
        })}
      />
    );

  return (
    <main className={analyticsPageClass}>
      <WorkspaceHeader
        backLabel="All pipelines"
        onBack={() => {
          setDraft(null);
          setCreating(false);
          onSelect(null);
        }}
        title={draft.name || 'New pipeline'}
        icon={RiGitBranchLine}
        description={creating ? 'Create a reusable workflow' : `Pipeline · Revision ${revision}`}
      >
        {!creating && selectedId && (
          <Button variant="outline" disabled={busy} onClick={openRun}>
            <RiPlayLine aria-hidden="true" />
            Run pipeline
          </Button>
        )}
        <Button variant="outline" disabled={busy} onClick={validate}>
          <RiCheckLine aria-hidden="true" />
          Validate
        </Button>
        <Button disabled={busy} onClick={save}>
          <RiSaveLine aria-hidden="true" />
          Save pipeline
        </Button>
        {!creating && (
          <Button
            variant="destructiveOutline"
            size="icon"
            aria-label="Delete pipeline"
            disabled={busy}
            onClick={remove}
          >
            <RiDeleteBinLine aria-hidden="true" />
          </Button>
        )}
      </WorkspaceHeader>
      <Dialog
        open={runDialogOpen}
        onOpenChange={(open) => {
          if (!busy) setRunDialogOpen(open);
        }}
      >
        <DialogContent data-size="medium">
          <div className="configuration-dialog-header">
            <div className="pr-8">
              <DialogTitle>Run pipeline</DialogTitle>
              <DialogDescription>
                Run the last saved revision ({revision}) with the parameters below.
              </DialogDescription>
            </div>
          </div>
          <div className="configuration-dialog-content space-y-4">
            <ParameterValues
              label="Run parameters"
              definitions={savedParameters}
              value={runParameters}
              onChange={(value) => {
                setRunParameters(value);
                setRequestKey(newId());
              }}
            />
            {runError && (
              <p role="alert" className="text-sm text-destructive">
                {runError}
              </p>
            )}
          </div>
          <div className="configuration-dialog-footer">
            <Button variant="outline" disabled={busy} onClick={() => setRunDialogOpen(false)}>
              Cancel
            </Button>
            <Button disabled={busy} onClick={run}>
              <RiPlayLine aria-hidden="true" />
              Run pipeline
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {error && (
        <p
          role={error === 'Definition is valid.' ? 'status' : 'alert'}
          className="rounded-md border border-border bg-muted/40 p-3 text-sm"
        >
          {error}
        </p>
      )}
      <div className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>Pipeline definition</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="grid gap-1 text-sm">
              Name
              <Input
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              />
            </label>
            <details className="space-y-3 border-t border-border pt-4">
              <summary className="cursor-pointer text-sm font-semibold">Run parameters</summary>
              <p className="text-sm text-muted-foreground">
                Define values that callers can supply when starting a run.
              </p>
              <ParameterDefinitions
                value={draft.parameterText}
                onChange={(parameterText) => setDraft({ ...draft, parameterText })}
              />
            </details>
            <div className="border-t border-border pt-5">
              <SectionHeading
                title="Execution steps"
                description="Select a node to configure its inputs and behavior."
              />
            </div>
            <div className="space-y-5">
              <PipelineStepFlow
                key={creating ? 'draft' : selectedId}
                pipelineId={creating ? null : selectedId}
                steps={draft.steps}
                outputs={draft.outputs}
                datasets={datasets}
                selected={selectedStep}
                expanded={canvasExpanded}
                onToggleExpand={() => setCanvasExpanded((value) => !value)}
                onRun={openRun}
                onValidate={validate}
                canRun={!creating && !!selectedId}
                busy={busy}
                validation={validation?.draft === draft ? validation : null}
                onSelect={setSelectedStep}
                onEditOutputs={() =>
                  outputsRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
                }
                onAddSQL={() => addStep('sql')}
                onAddDataset={() => addStep('dataset')}
                onConnect={connectSteps}
                onLayoutChange={(layout) => {
                  canvasLayout.current = layout;
                }}
              />
              <div className="space-y-3">
                <h3 className="font-semibold">Selected step</h3>
                {draft.steps.map(
                  (step, index) =>
                    index === selectedStep && (
                      <section
                        key={index}
                        className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="flex size-9 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-sm font-semibold text-primary">
                              {index + 1}
                            </span>
                            <div>
                              <h3 className="font-semibold">Step {index + 1}</h3>
                              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                {step.type === 'dataset' ? (
                                  <RiDatabase2Line className="size-3.5" aria-hidden="true" />
                                ) : (
                                  <RiCodeSSlashLine className="size-3.5" aria-hidden="true" />
                                )}
                                {step.type === 'dataset'
                                  ? 'Saved dataset'
                                  : 'SQLite transformation'}
                              </p>
                            </div>
                          </div>
                        </div>
                        <Tabs value={stepTab} onValueChange={setStepTab}>
                          <TabsList aria-label="Selected step views">
                            <TabsTrigger value="settings">Settings</TabsTrigger>
                            <TabsTrigger value="preview">Preview</TabsTrigger>
                          </TabsList>
                          <TabsContent value="settings" className="space-y-4">
                            <div className="grid gap-3 sm:grid-cols-2">
                              <label className="grid gap-1 text-sm">
                                Step ID
                                <StepIdInput
                                  value={step.id}
                                  onChange={(id) => {
                                    if (
                                      draft.steps.some((other, i) => i !== index && other.id === id)
                                    ) {
                                      setError('Step IDs must be unique.');
                                      return false;
                                    }
                                    updateStep(index, { id });
                                    return true;
                                  }}
                                />
                              </label>
                              <label className="grid gap-1 text-sm">
                                Step type
                                <select
                                  className={controlClass}
                                  value={step.type}
                                  onChange={(event) =>
                                    updateStep(index, { type: event.target.value })
                                  }
                                >
                                  <option value="dataset">Dataset</option>
                                  <option value="sql">SQL</option>
                                </select>
                              </label>
                            </div>
                            {step.type === 'dataset' ? (
                              <div className="grid gap-1 text-sm">
                                <span className="font-medium">Dataset</span>
                                <PipelineDatasetPicker
                                  datasets={datasets}
                                  value={step.dataset_id || ''}
                                  client={client}
                                  onChange={(dataset_id) =>
                                    updateStep(index, { dataset_id, parameterText: '{}' })
                                  }
                                />
                              </div>
                            ) : (
                              <>
                                <StepInputs
                                  value={step.inputText}
                                  earlier={draft.steps.slice(0, index)}
                                  onChange={(inputText) => updateStep(index, { inputText })}
                                />
                                <label className="grid gap-1 text-sm">
                                  SQL query
                                  <textarea
                                    className="min-h-24 rounded border border-input bg-background p-2 font-mono"
                                    value={step.query || ''}
                                    onChange={(event) =>
                                      updateStep(index, { query: event.target.value })
                                    }
                                  />
                                </label>
                              </>
                            )}
                            <StepParameters
                              step={step}
                              dataset={datasets.find((item) => item.id === step.dataset_id)}
                              parameters={draft.parameterText}
                              onChange={(parameterText) => updateStep(index, { parameterText })}
                            />
                            <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                              <Button
                                variant="outline"
                                size="sm"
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
                              <Button variant="outline" onClick={() => removeStep(index)}>
                                Remove step
                              </Button>
                            </div>
                          </TabsContent>
                          <TabsContent value="preview">
                            <PipelineStepPreview
                              key={step.id}
                              client={client}
                              stepId={step.id}
                              definitions={parseObject(draft.parameterText)}
                              draft={draft}
                              makeRequest={() => toRequest(draft)}
                            />
                          </TabsContent>
                        </Tabs>
                      </section>
                    )
                )}
                {!draft.steps.length && (
                  <p className="text-sm text-muted-foreground">Add a step to begin editing.</p>
                )}
              </div>
            </div>
            <div ref={outputsRef} className="scroll-mt-4 border-t border-border pt-5">
              <SectionHeading
                title="Published outputs"
                description="Choose which step results become named snapshot tables."
              />
            </div>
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
                    className={controlClass}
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
          </CardContent>
        </Card>
        {!creating && selectedId && (
          <Card className="space-y-3">
            <CardHeader>
              <CardTitle>Run history</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Inspect execution status and published snapshots.
              </p>
              {!runs.length && <p className="text-sm text-muted-foreground">No runs yet.</p>}
              {runs.map((item) => (
                <Button
                  key={item.id}
                  variant="outline"
                  className="w-full justify-start"
                  disabled={busy}
                  onClick={() =>
                    action(async () => setActiveRun(await client.analytics.getRun(item.id)))
                  }
                >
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
                      {step.preview && <ResultTable result={step.preview} />}
                    </details>
                  ))}
                  {activeRun.snapshot_id && (
                    <a className="underline" href={`#analytics/snapshots/${activeRun.snapshot_id}`}>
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
    </main>
  );
}
