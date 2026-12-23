import usePipelineRuns from './usePipelineRuns.js';
import useScheduleRuns from './useScheduleRuns.js';
import React, { useEffect, useRef, useState } from 'react';
import {
  RiGitBranchLine,
  RiPlayLine,
  RiSaveLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiFileCopyLine
} from '@remixicon/react';
import {
  ResourceLibrary,
  analyticsPageClass,
  WorkspaceHeader,
  SectionHeading,
  ParameterDefinitions,
  ParameterValues
} from './AnalyticsWorkspace.jsx';
import { Button } from '../ui/button.jsx';
import PipelineStepFlow, { readPipelineLayout, savePipelineLayout } from './PipelineStepFlow.jsx';
import PipelineStepPreview from './PipelineStepPreview.jsx';
import PipelineOutputs from './PipelineOutputs.jsx';
import PipelineRunHistory from './PipelineRunHistory.jsx';
import { Input } from '../ui/input.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.jsx';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '../ui/dialog.jsx';
import { newId } from '../dashboards/builder/model.js';
import useUnsavedChanges from '../../hooks/useUnsavedChanges.js';
import {
  pretty,
  parseObject,
  requireObject,
  sourceFingerprint,
  patchStepDraft,
  blankPipeline as blank,
  toPipelineDraft as toDraft,
  pipelineRequest as toRequest
} from './pipelineDraft.js';
import PipelineStepSettings from './PipelineStepSettings.jsx';
import PipelineTriggers, { scheduleLabel } from './PipelineTriggers.jsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs.jsx';

export default function AnalyticsPipelines({ client, selectedId, onSelect }) {
  const [items, setItems] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [draft, setDraft] = useState(null);
  const [revision, setRevision] = useState(0);
  const [creating, setCreating] = useState(false);
  const [selectedStep, setSelectedStep] = useState(0);
  const [stepTab, setStepTab] = useState('settings');
  const [previewRequest, setPreviewRequest] = useState(null);
  const [snapshotPreviewRequest, setSnapshotPreviewRequest] = useState(null);
  const [aliasWarnings, setAliasWarnings] = useState({});
  const [previewSchemas, setPreviewSchemas] = useState({});
  const cachePreviewSchema = (stepId, result) => {
    const fields = result.step?.preview?.fields;
    if (result.status !== 'succeeded' || !Array.isArray(fields)) return;
    const fingerprint = sourceFingerprint(draft, stepId);
    setPreviewSchemas((current) => ({ ...current, [stepId]: { fingerprint, fields } }));
  };
  const previewSequence = useRef(0);
  const [canvasExpanded, setCanvasExpanded] = useState(false);
  const outputsRef = useRef(null);
  const canvasLayout = useRef(null);
  const [draftLayout, setDraftLayout] = useState(null);
  const [activeRun, setActiveRun] = useState(null);
  const [expandedRunId, setExpandedRunId] = useState(null);
  const [runParameters, setRunParameters] = useState('{}');
  const [savedParameters, setSavedParameters] = useState({});
  const [runDialogOpen, setRunDialogOpen] = useState(false);
  const [runError, setRunError] = useState('');
  const [validation, setValidation] = useState(null);
  const [requestKey, setRequestKey] = useState(() => newId());
  const [error, setError] = useState('');
  const [routeError, setRouteError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [pageTab, setPageTab] = useState('build');
  const [triggers, setTriggers] = useState([]);
  const [submittedRunId, setSubmittedRunId] = useState(null);
  const scheduleRuns = useScheduleRuns(client.analytics, triggers, refresh);
  const attentionTriggers = triggers.filter(
    (item) =>
      item.validation_error ||
      item.last_outcome === 'failed' ||
      scheduleRuns[item.last_run_id]?.status === 'failed'
  );
  useEffect(() => {
    setPageTab('build');
    setTriggers([]);
  }, [selectedId]);
  useEffect(() => {
    if (!selectedId || !client.analytics.listPipelineTriggers) return undefined;
    let active = true;
    let timer;
    const load = async () => {
      try {
        const items = await client.analytics.listPipelineTriggers(selectedId);
        if (active) setTriggers(items || []);
      } catch {
        // The Triggers tab reports load errors when opened.
      }
      if (active) timer = setTimeout(load, 30000);
    };
    load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [client, selectedId, refresh]);
  const { runs, setRuns } = usePipelineRuns({
    client,
    selectedId,
    refresh,
    setError,
    activeRun,
    setActiveRun
  });
  const baseline = useRef('');
  const { confirmDiscard, allowNavigation } = useUnsavedChanges(
    !!draft && (creating || JSON.stringify(draft) !== baseline.current)
  );
  const loadDraft = (pipeline) => {
    const next = toDraft(pipeline);
    baseline.current = JSON.stringify(next);
    setDraft(next);
  };

  useEffect(() => {
    let live = true;
    const load = (request, apply) =>
      request
        .then((data) => {
          if (live) apply(data || []);
        })
        .catch((failure) => {
          if (live) setError(failure.message);
        });
    load(client.analytics.listPipelines(), setItems);
    load(client.analytics.list(), setDatasets);
    return () => {
      live = false;
    };
  }, [client, refresh]);

  useEffect(() => {
    let live = true;
    setError('');
    setRouteError('');
    setActiveRun(null);
    setSubmittedRunId(null);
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
          loadDraft(pipeline);
          canvasLayout.current = null;
          setDraftLayout(null);
          setSelectedStep(0);
          setRevision(pipeline.revision);
          setSavedParameters(pipeline.parameters || {});
        }
      })
      .catch((failure) => {
        if (live) setRouteError(failure.message);
      });
    return () => {
      live = false;
    };
  }, [client, selectedId]);

  const updateStep = (index, patch) =>
    setDraft((current) => {
      const previousId = current.steps[index].id;
      const renamed = patch.id && previousId && patch.id !== previousId;
      return {
        ...current,
        steps: current.steps.map((step, i) => {
          let next = i === index ? patchStepDraft(step, patch) : step;
          if (renamed && next.type === 'sql') {
            try {
              const inputs = requireObject(next.inputText);
              if (Object.values(inputs).includes(previousId)) {
                next = patchStepDraft(next, {
                  inputText: pretty(
                    Object.fromEntries(
                      Object.entries(inputs).map(([alias, id]) => [
                        alias,
                        id === previousId ? patch.id : id
                      ])
                    )
                  )
                });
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
  const renameInputAlias = (index, previous, next) => {
    const step = draft.steps[index];
    const inputs = step.inputs || {};
    const renamed = Object.fromEntries(
      Object.entries(inputs).map(([name, source]) => [name === previous ? next : name, source])
    );
    updateStep(index, { inputText: pretty(renamed) });
    if (step.query?.trim()) {
      setAliasWarnings((current) => ({ ...current, [step.id]: previous }));
    }
  };
  const clearAliasWarning = (stepId) => {
    setAliasWarnings((current) => {
      if (!current[stepId]) return current;
      const next = { ...current };
      delete next[stepId];
      return next;
    });
  };
  const connectSteps = (source, target) => {
    const sourceId = draft.steps[source]?.id;
    const step = draft.steps[target];
    if (!sourceId || !step || step.type !== 'sql' || source >= target) return false;
    let inputs;
    try {
      inputs = requireObject(step.inputText);
      if (!inputs || Array.isArray(inputs) || typeof inputs !== 'object') throw new Error();
    } catch {
      setError('Fix the SQL input mapping before adding a connection.');
      return false;
    }
    if (Object.keys(inputs).length >= 32) {
      setError('A SQL step can have at most 32 input tables.');
      return false;
    }
    if (Object.values(inputs).includes(sourceId)) {
      setError('This step already uses that input.');
      return false;
    }
    const normalized = sourceId.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^(?=\d)/, '_');
    const base = /^(sqlite_|operation_metadata$|snapshot_data$)/i.test(normalized)
      ? 'input'
      : normalized.slice(0, 64) || 'input';
    const taken = new Set(Object.keys(inputs).map((name) => name.toLowerCase()));
    let alias = base;
    let suffix = 2;
    while (taken.has(alias.toLowerCase())) {
      const ending = '_' + suffix++;
      alias = base.slice(0, 64 - ending.length) + ending;
    }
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
  const requireName = () => {
    if (draft.name?.trim()) return true;
    setError('Enter a pipeline name before saving or validating.');
    return false;
  };
  const save = () => {
    if (!requireName()) return;
    return action(async () => {
      const request = toRequest(draft);
      const saved = creating
        ? await client.analytics.createPipeline(request)
        : await client.analytics.updatePipeline(selectedId, revision, request);
      savePipelineLayout(saved.id, canvasLayout.current);
      loadDraft(saved);
      setRevision(saved.revision);
      setSavedParameters(saved.parameters || {});
      setCreating(false);
      setRefresh((n) => n + 1);
      allowNavigation();
      onSelect(saved.id);
    });
  };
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
      setSubmittedRunId(result.id);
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
    allowNavigation({ pendingHashOnly: true });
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
            uiKey: newId(),
            type,
            ...(type === 'sql' ? { query: '' } : { dataset_id: '' }),
            parameterText: '{}',
            parameters: {},
            inputText: '{}',
            inputs: {}
          }
        ]
      };
    });
  };

  const validate = async () => {
    if (!requireName()) return;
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
        allowNavigation();
        setDraft(null);
        onSelect(null);
        setRefresh((n) => n + 1);
      });
  };
  if (!draft && selectedId && !creating)
    return (
      <main className={analyticsPageClass}>
        <Button variant="outline" onClick={() => onSelect(null)}>
          All pipelines
        </Button>
        {routeError ? <p role="alert">{routeError}</p> : <p role="status">Loading pipeline…</p>}
      </main>
    );
  if (!draft)
    return (
      <ResourceLibrary
        title="Pipelines"
        description="Compose datasets and SQL into reusable, multi-step analyses."
        createLabel="New pipeline"
        onCreate={create}
        items={items}
        error={error}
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
          if (!confirmDiscard()) return;
          allowNavigation();
          setDraft(null);
          setCreating(false);
          setError('');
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
        {pageTab === 'build' && (
          <Button variant="outline" disabled={busy} onClick={validate}>
            <RiCheckLine aria-hidden="true" />
            Validate
          </Button>
        )}
        {pageTab === 'build' && (
          <Button disabled={busy} onClick={save}>
            <RiSaveLine aria-hidden="true" />
            Save pipeline
          </Button>
        )}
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
        {!creating &&
          selectedId &&
          (attentionTriggers.length > 0 || triggers.some((item) => item.enabled)) && (
            <div
              className={
                attentionTriggers.length
                  ? 'flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm'
                  : 'flex flex-wrap items-center justify-between gap-2 text-sm'
              }
            >
              <span
                className={attentionTriggers.length ? 'text-destructive' : 'text-muted-foreground'}
              >
                {attentionTriggers.length
                  ? attentionTriggers.length +
                    ' scheduled ' +
                    (attentionTriggers.length === 1 ? 'trigger needs' : 'triggers need') +
                    ' attention'
                  : triggers.filter((item) => item.enabled).length === 1
                    ? scheduleLabel(triggers.find((item) => item.enabled))
                    : triggers.filter((item) => item.enabled).length + ' active schedules'}
              </span>
              <Button variant="outline" size="sm" onClick={() => setPageTab('triggers')}>
                View triggers
              </Button>
            </div>
          )}
        <Tabs value={pageTab} onValueChange={setPageTab}>
          {!creating && selectedId && (
            <TabsList aria-label="Pipeline sections">
              <TabsTrigger value="build">Build</TabsTrigger>
              <TabsTrigger value="triggers">Triggers</TabsTrigger>
              <TabsTrigger value="runs">Runs</TabsTrigger>
            </TabsList>
          )}
          <TabsContent value="build">
            {submittedRunId &&
              (() => {
                const run =
                  runs.find((item) => item.id === submittedRunId) ||
                  (activeRun?.id === submittedRunId ? activeRun : null);
                return (
                  <div
                    role="status"
                    className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-muted/40 p-3 text-sm"
                  >
                    <span>
                      Pipeline run{' '}
                      {run?.status
                        ? run.status[0].toUpperCase() + run.status.slice(1)
                        : 'submitted'}
                      {run?.error && <span className="block text-destructive">{run.error}</span>}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setPageTab('runs');
                        setExpandedRunId(submittedRunId);
                        action(async () =>
                          setActiveRun(await client.analytics.getRun(submittedRunId))
                        );
                      }}
                    >
                      View run
                    </Button>
                  </div>
                );
              })()}
            <Card>
              <CardContent className="space-y-4">
                <label className="grid gap-1 text-sm font-medium">
                  Pipeline name
                  <Input
                    required
                    value={draft.name}
                    placeholder="e.g. Monthly API usage"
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
                    onChange={(parameterText) =>
                      setDraft({ ...draft, parameterText, parameters: parseObject(parameterText) })
                    }
                  />
                </details>
                <div className="border-t border-border pt-5">
                  <SectionHeading
                    title="Execution steps"
                    description="Select a node to configure its inputs and behavior."
                  />
                </div>
                <div className="space-y-5">
                  <div className="min-w-0">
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
                      validation={validation?.draft === draft ? validation : null}
                      onSelect={(index) => {
                        setPreviewRequest(null);
                        setSelectedStep(index);
                      }}
                      onPreview={previewStep}
                      onPreviewSnapshot={() => {
                        setCanvasExpanded(false);
                        setSelectedStep(-1);
                        setSnapshotPreviewRequest(++previewSequence.current);
                        outputsRef.current?.scrollIntoView?.({
                          block: 'start',
                          behavior: 'smooth'
                        });
                      }}
                      onEditOutputs={() =>
                        outputsRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
                      }
                      onAddSQL={() => addStep('sql')}
                      onAddDataset={() => addStep('dataset')}
                      onConnect={connectSteps}
                      aliasWarnings={aliasWarnings}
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
                  </div>
                  <PipelineStepSettings
                    draft={draft}
                    selectedStep={selectedStep}
                    datasets={datasets}
                    client={client}
                    stepTab={stepTab}
                    setStepTab={setStepTab}
                    setPreviewRequest={setPreviewRequest}
                    removeStep={removeStep}
                    setError={setError}
                    updateStep={updateStep}
                    renameInputAlias={renameInputAlias}
                    clearAliasWarning={clearAliasWarning}
                    aliasWarnings={aliasWarnings}
                    previewStep={previewStep}
                    previewSchemas={previewSchemas}
                    moveStep={moveStep}
                    clientPreviewRequest={previewRequest}
                    cachePreviewSchema={cachePreviewSchema}
                  />
                </div>
                <section
                  ref={outputsRef}
                  className="scroll-mt-4 border-t border-border pt-5"
                  aria-label="Published outputs"
                >
                  <PipelineOutputs
                    outputs={draft.outputs}
                    steps={draft.steps}
                    previewRequest={snapshotPreviewRequest}
                    renderPreview={(stepId, outputName, previewOptions) => (
                      <PipelineStepPreview
                        client={client}
                        stepId={stepId}
                        outputName={outputName}
                        onPreviewResult={cachePreviewSchema}
                        {...previewOptions}
                        definitions={draft.parameters || {}}
                        draft={draft}
                        makeRequest={() => toRequest(draft)}
                      />
                    )}
                    onChange={(outputs) => setDraft((current) => ({ ...current, outputs }))}
                  />
                </section>
              </CardContent>
            </Card>
          </TabsContent>
          {!creating && selectedId && (
            <TabsContent value="triggers">
              {pageTab === 'triggers' && (
                <PipelineTriggers
                  analytics={client.analytics}
                  pipelineId={selectedId}
                  definitions={savedParameters}
                  items={triggers}
                  scheduleRuns={scheduleRuns}
                  onChange={setTriggers}
                  onOpenRun={(id) => {
                    setPageTab('runs');
                    action(async () => {
                      setActiveRun(await client.analytics.getRun(id));
                      setExpandedRunId(id);
                    });
                  }}
                />
              )}
            </TabsContent>
          )}
          {!creating && selectedId && (
            <TabsContent value="runs">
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
                      action(async () =>
                        setActiveRun(await client.analytics.cancelRun(activeRun.id))
                      )
                    }
                  />
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </main>
  );
}
