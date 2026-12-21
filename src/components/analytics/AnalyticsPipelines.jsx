import React, { useEffect, useRef, useState } from 'react';
import {
  RiGitBranchLine,
  RiDatabase2Line,
  RiCodeSSlashLine,
  RiPlayLine,
  RiEyeLine,
  RiSaveLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiFileCopyLine,
  RiArrowRightBoxLine,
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
  controlClass
} from './AnalyticsWorkspace.jsx';
import { Button } from '../ui/button.jsx';
import PipelineStepFlow, { readPipelineLayout, savePipelineLayout } from './PipelineStepFlow.jsx';
import PipelineStepPreview from './PipelineStepPreview.jsx';
import SqlQueryEditor from './SqlQueryEditor.jsx';
import PipelineOutputs from './PipelineOutputs.jsx';
import PipelineRunHistory from './PipelineRunHistory.jsx';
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
  const editedAliases = useRef(new Set());
  const automaticAliases = useRef(new Set());
  const commit = (next) => onChange(JSON.stringify(next, null, 2));
  const uniqueAlias = (base, current) => {
    const safeBase = /^(sqlite_|operation_metadata$|snapshot_data$)/i.test(base) ? 'input' : base;
    const taken = new Set(
      Object.keys(inputs)
        .filter((key) => key !== current)
        .map((key) => key.toLowerCase())
    );
    let candidate = safeBase;
    let suffix = 2;
    while (taken.has(candidate.toLowerCase())) {
      const ending = `_${suffix++}`;
      candidate = safeBase.slice(0, 64 - ending.length) + ending;
    }
    return candidate;
  };
  const rename = (oldAlias, nextAlias, stepId) =>
    Object.fromEntries(
      Object.entries(inputs).map(([key, source]) => [
        key === oldAlias ? nextAlias : key,
        key === oldAlias ? stepId : source
      ])
    );
  return (
    <div className="space-y-2">
      <h4 className="flex items-center gap-2 text-sm font-medium">
        <RiArrowRightBoxLine className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        Input tables
      </h4>
      <p className="text-xs text-muted-foreground">Give earlier results an alias to use in SQL.</p>
      {Object.entries(inputs).map(([alias, source]) => (
        <div
          key={alias}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto]"
        >
          <label className="col-span-2 grid min-w-0 gap-1 text-xs sm:col-span-1">
            Input step
            <select
              className={controlClass}
              value={source}
              onChange={(event) => {
                const stepId = event.target.value;
                const isAutomatic =
                  !editedAliases.current.has(alias) &&
                  (alias === source || automaticAliases.current.has(alias));
                if (!isAutomatic) {
                  commit({ ...inputs, [alias]: stepId });
                  return;
                }
                const nextAlias = uniqueAlias(stepId, alias);
                automaticAliases.current.delete(alias);
                automaticAliases.current.add(nextAlias);
                commit(rename(alias, nextAlias, stepId));
              }}
            >
              {earlier.map((step) => (
                <option key={step.id} value={step.id}>
                  {step.id}
                </option>
              ))}
            </select>
          </label>
          <span
            className="col-span-2 text-xs font-medium text-muted-foreground sm:col-span-1 sm:flex sm:h-9 sm:items-center"
            aria-hidden="true"
          >
            AS
          </span>
          <label className="grid min-w-0 gap-1 text-xs">
            SQL alias
            <Input
              defaultValue={alias}
              onChange={() => editedAliases.current.add(alias)}
              onBlur={(event) => {
                const nextAlias = event.target.value.trim();
                const duplicate = Object.keys(inputs).some(
                  (key) => key !== alias && key.toLowerCase() === nextAlias.toLowerCase()
                );
                if (!nextAlias || nextAlias === alias || duplicate) {
                  event.target.value = alias;
                  return;
                }
                editedAliases.current.delete(alias);
                editedAliases.current.add(nextAlias);
                automaticAliases.current.delete(alias);
                commit(rename(alias, nextAlias, source));
              }}
            />
          </label>
          <Button
            variant="destructiveOutline"
            size="icon-sm"
            aria-label={`Remove input table ${alias}`}
            title={`Remove input table ${alias}`}
            onClick={() => {
              const next = { ...inputs };
              delete next[alias];
              editedAliases.current.delete(alias);
              automaticAliases.current.delete(alias);
              commit(next);
            }}
          >
            <RiDeleteBinLine aria-hidden="true" />
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        disabled={!earlier.length}
        onClick={() => {
          const stepId = earlier[0].id;
          const alias = uniqueAlias(stepId);
          editedAliases.current.delete(alias);
          automaticAliases.current.add(alias);
          commit({ ...inputs, [alias]: stepId });
        }}
      >
        <RiAddLine aria-hidden="true" />
        Add input step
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
  const [previewRequest, setPreviewRequest] = useState(null);
  const previewSequence = useRef(0);
  const [canvasExpanded, setCanvasExpanded] = useState(false);
  const outputsRef = useRef(null);
  const canvasLayout = useRef(null);
  const [draftLayout, setDraftLayout] = useState(null);
  const [runs, setRuns] = useState([]);
  const [activeRun, setActiveRun] = useState(null);
  const [expandedRunId, setExpandedRunId] = useState(null);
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
    setExpandedRunId(null);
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
          setDraftLayout(null);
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
      setExpandedRunId(result.id);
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
    setDraftLayout(null);
    setSelectedStep(0);
    setRevision(0);
    setError('');
  };
  const duplicate = () => {
    const base = `${draft.name || 'Pipeline'} copy`;
    const names = new Set(items.map((item) => item.name.toLowerCase()));
    let name = base;
    let suffix = 2;
    while (names.has(name.toLowerCase())) name = `${base} ${suffix++}`;
    const layout = canvasLayout.current || readPipelineLayout(selectedId);
    canvasLayout.current = layout;
    setDraftLayout(layout);
    setDraft({ ...draft, name });
    setCreating(true);
    setRevision(0);
    setSelectedStep(0);
    setStepTab('settings');
    setValidation(null);
    setError('');
    onSelect(null);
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
  const previewStep = (index) => {
    setSelectedStep(index);
    setStepTab('preview');
    setPreviewRequest({
      stepId: draft.steps[index].id,
      sequence: ++previewSequence.current
    });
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
        description={
          creating
            ? draftLayout
              ? 'Pipeline copy · Save to create a new pipeline'
              : 'Create a reusable workflow'
            : `Pipeline · Revision ${revision}`
        }
      >
        {!creating && selectedId && (
          <Button variant="outline" disabled={busy} onClick={duplicate}>
            <RiFileCopyLine aria-hidden="true" />
            Duplicate pipeline
          </Button>
        )}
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
                initialPositions={creating ? draftLayout : null}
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
                onSelect={(index) => {
                  setPreviewRequest(null);
                  setSelectedStep(index);
                }}
                onPreview={previewStep}
                onEditOutputs={() =>
                  outputsRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
                }
                onAddSQL={() => addStep('sql')}
                onAddDataset={() => addStep('dataset')}
                onConnect={connectSteps}
                onSqlInputsChange={(index, inputs) => {
                  updateStep(index, { inputText: pretty(inputs) });
                }}
                onSnapshotInputChange={(index, stepId) => {
                  setDraft((current) => {
                    if (!current || !current.steps.some((step) => step.id === stepId))
                      return current;
                    const outputs = [...current.outputs];
                    if (index < outputs.length) {
                      outputs[index] = { ...outputs[index], step: stepId };
                    } else if (outputs.length < 32) {
                      const base = stepId || 'output';
                      let name = base;
                      let suffix = 2;
                      while (outputs.some((output) => output.name === name))
                        name = base + '_' + suffix++;
                      outputs.push({ step: stepId, name });
                    }
                    return { ...current, outputs };
                  });
                }}
                onLayoutChange={(layout) => {
                  canvasLayout.current = layout;
                }}
              />
              <div className="space-y-3">
                <h3 className="font-semibold">
                  {selectedStep === -1 ? 'Selected snapshot' : 'Selected step'}
                </h3>
                {selectedStep === -1 && (
                  <p className="text-sm text-muted-foreground">
                    Configure the snapshot tables in Published outputs below.
                  </p>
                )}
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
                                {step.type === 'dataset' ? 'Saved dataset' : 'SQL transformation'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {stepTab !== 'preview' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setStepTab('preview')}
                              >
                                <RiEyeLine aria-hidden="true" />
                                Preview step
                              </Button>
                            )}
                            <Button
                              variant="destructiveOutline"
                              size="icon-sm"
                              aria-label={`Remove step ${step.id}`}
                              title="Remove step"
                              onClick={() => removeStep(index)}
                            >
                              <RiDeleteBinLine aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                        <Tabs
                          value={stepTab}
                          onValueChange={(tab) => {
                            if (tab === 'settings') setPreviewRequest(null);
                            setStepTab(tab);
                          }}
                        >
                          <TabsList aria-label="Selected step views">
                            <TabsTrigger value="settings">Settings</TabsTrigger>
                            <TabsTrigger value="preview">Preview</TabsTrigger>
                          </TabsList>
                          <TabsContent value="settings" className="space-y-4">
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
                                <section
                                  aria-label="SQL transformation query"
                                  className="space-y-3 border-t border-border pt-4"
                                >
                                  <div>
                                    <h4 className="text-sm font-semibold">SQL query</h4>
                                    <p className="text-xs text-muted-foreground">
                                      Transform the input tables using SQL.
                                    </p>
                                  </div>
                                  <SqlQueryEditor
                                    value={step.query || ''}
                                    onChange={(query) => updateStep(index, { query })}
                                    onRun={() => previewStep(index)}
                                    tables={Object.entries(parseObject(step.inputText)).map(
                                      ([name, id]) => {
                                        const source = draft.steps.find((entry) => entry.id === id);
                                        const dataset =
                                          source?.type === 'dataset'
                                            ? datasets.find(
                                                (entry) => entry.id === source.dataset_id
                                              )
                                            : null;
                                        return { name, stepId: id, fields: dataset?.fields || [] };
                                      }
                                    )}
                                  />
                                </section>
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
                                size="sm"
                                disabled={index === draft.steps.length - 1}
                                onClick={() => moveStep(index, 1)}
                              >
                                Move down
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
                              autoRunKey={
                                previewRequest?.stepId === step.id ? previewRequest.sequence : null
                              }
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
            <section
              ref={outputsRef}
              className="scroll-mt-4 border-t border-border pt-5"
              aria-label="Published outputs"
            >
              <PipelineOutputs
                outputs={draft.outputs}
                steps={draft.steps}
                renderPreview={(stepId, outputName) => (
                  <PipelineStepPreview
                    client={client}
                    stepId={stepId}
                    outputName={outputName}
                    definitions={parseObject(draft.parameterText)}
                    draft={draft}
                    makeRequest={() => toRequest(draft)}
                  />
                )}
                onChange={(outputs) => setDraft((current) => ({ ...current, outputs }))}
              />
            </section>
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
              <PipelineRunHistory
                runs={runs}
                activeRun={activeRun}
                expandedId={expandedRunId}
                analytics={client.analytics}
                busy={busy}
                onToggle={(id, expanded) => {
                  if (expanded) {
                    setExpandedRunId(null);
                    return;
                  }
                  action(async () => {
                    const run = await client.analytics.getRun(id);
                    setActiveRun(run);
                    setExpandedRunId(id);
                  });
                }}
                onCancel={() =>
                  action(async () => setActiveRun(await client.analytics.cancelRun(activeRun.id)))
                }
              />
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
