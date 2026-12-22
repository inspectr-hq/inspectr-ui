import React, { useEffect, useState } from 'react';
import { RiDatabase2Line, RiCodeSSlashLine, RiEyeLine, RiDeleteBinLine } from '@remixicon/react';
import { controlClass } from './AnalyticsWorkspace.jsx';
import { Button } from '../ui/button.jsx';
import PipelineStepPreview from './PipelineStepPreview.jsx';
import SqlQueryEditor from './SqlQueryEditor.jsx';
import DatasetPicker from './DatasetPicker.jsx';
import { JsonEditorDetails } from './JsonEditor.jsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs.jsx';
import { Input } from '../ui/input.jsx';
import { sourceFingerprint, pipelineRequest as toRequest } from './pipelineDraft.js';

function PipelineDatasetPicker({ datasets, value, client, onChange }) {
  const options = datasets.map((dataset) => ({
    key: dataset.id,
    label: dataset.name,
    source: { type: 'dataset', parameters: { dataset_id: dataset.id } },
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

function StepIdInput({ value, onChange }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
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

function StepParameters({ step, dataset, parameters, onChange }) {
  const values = step.parameters || {};
  const pipelineParams = parameters || {};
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
                {typeof current === 'string' &&
                  current.startsWith('$params.') &&
                  !compatible.some(([key]) => current === '$params.' + key) && (
                    <option value={current}>
                      Missing or incompatible run parameter: {current.slice(8)}
                    </option>
                  )}
                {compatible.map(([key]) => (
                  <option key={key} value={'$params.' + key}>
                    Run parameter: {key}
                  </option>
                ))}
                <option value="__literal">Custom value</option>
              </select>
              {typeof current === 'string' &&
                current.startsWith('$params.') &&
                !compatible.some(([key]) => current === '$params.' + key) && (
                  <span role="alert" className="text-sm text-destructive">
                    Choose a compatible run parameter or a new value for {name}.
                  </span>
                )}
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

export default function PipelineStepSettings({
  draft,
  selectedStep,
  datasets,
  client,
  stepTab,
  setStepTab,
  setPreviewRequest,
  removeStep,
  setError,
  updateStep,
  renameInputAlias,
  clearAliasWarning,
  aliasWarnings,
  previewStep,
  previewSchemas,
  moveStep,
  clientPreviewRequest,
  cachePreviewSchema
}) {
  return (
    <div className="min-w-0 space-y-3">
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
              key={step.uiKey}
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
                    <Button variant="outline" size="sm" onClick={() => setStepTab('preview')}>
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
                        if (draft.steps.some((other, i) => i !== index && other.id === id)) {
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
                          onChange={(query) => {
                            clearAliasWarning(step.id);
                            updateStep(index, { query });
                          }}
                          onRun={() => previewStep(index)}
                          inputMapping={{
                            inputs: step.inputs || {},
                            warning: aliasWarnings[step.id],
                            onRename: (previous, next) => renameInputAlias(index, previous, next)
                          }}
                          tables={Object.entries(step.inputs || {}).map(([name, id]) => {
                            const source = draft.steps.find((entry) => entry.id === id);
                            const dataset =
                              source?.type === 'dataset'
                                ? datasets.find((entry) => entry.id === source.dataset_id)
                                : null;
                            const cached = previewSchemas[id];
                            const fields = dataset?.fields?.length
                              ? dataset.fields
                              : cached?.fingerprint === sourceFingerprint(draft, id)
                                ? cached.fields
                                : [];
                            return { name, stepId: id, fields };
                          })}
                        />
                      </section>
                    </>
                  )}
                  <StepParameters
                    step={step}
                    dataset={datasets.find((item) => item.id === step.dataset_id)}
                    parameters={draft.parameters || {}}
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
                    definitions={draft.parameters || {}}
                    draft={draft}
                    onPreviewResult={cachePreviewSchema}
                    autoRunKey={
                      clientPreviewRequest?.stepId === step.id
                        ? clientPreviewRequest.sequence
                        : null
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
  );
}
