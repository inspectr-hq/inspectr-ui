import React from 'react';
import { RiArrowRightBoxLine, RiCloseLine, RiAddCircleLine } from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select.jsx';
import { inputsFor } from './pipelineCanvasLayout.js';

function PipelineStepSelect({ value, steps, label, placeholder, onChange }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="font-mono text-xs">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {steps.map((step) => (
          <SelectItem key={step.id} value={step.id} className="font-mono text-xs">
            {step.id}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function PipelineCanvasInputs({
  inputTarget,
  setInputTarget,
  snapshotInputsOpen,
  setSnapshotInputsOpen,
  pendingSnapshotSource,
  setPendingSnapshotSource,
  addingInput,
  setAddingInput,
  steps,
  outputs,
  aliasWarnings,
  onSqlInputsChange,
  onConnect,
  onSnapshotInputChange,
  onEditOutputs,
  expanded
}) {
  return inputTarget || snapshotInputsOpen ? (
    <aside
      aria-label="Connection inputs"
      className={
        'pipeline-canvas-inputs space-y-3 overflow-y-auto border-border bg-card p-4 ' +
        (expanded ? 'max-h-[min(65vh,680px)]' : 'max-h-[430px]')
      }
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="flex min-w-0 items-center gap-2 break-words font-semibold">
          <RiArrowRightBoxLine
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          {snapshotInputsOpen ? 'Snapshot inputs' : `Inputs for ${inputTarget}`}
        </h4>
        <Button
          variant="ghost"
          size="icon-sm"
          className="shrink-0"
          aria-label="Close connection inputs"
          title="Close connection inputs"
          onClick={() => {
            setInputTarget(null);
            setSnapshotInputsOpen(false);
            setPendingSnapshotSource(null);
          }}
        >
          <RiCloseLine aria-hidden="true" />
        </Button>
      </div>
      {inputTarget && (
        <p className="text-xs text-muted-foreground">
          Configure incoming canvas connections and SQL aliases.
        </p>
      )}
      {inputTarget &&
        steps.some((step) => step.id === inputTarget && step.type === 'sql') &&
        (() => {
          const index = steps.findIndex((step) => step.id === inputTarget);
          const inputs = inputsFor(steps[index]);
          const availableSteps = steps
            .slice(0, index)
            .filter((step) => !Object.values(inputs).includes(step.id));
          const updateInput = (alias, source) => {
            const next = { ...inputs };
            if (source) next[alias] = source;
            else delete next[alias];
            onSqlInputsChange?.(index, next);
          };
          return (
            <div className="space-y-3">
              {Object.entries(inputs).map(([alias, source]) => (
                <div
                  key={alias}
                  className={
                    'grid items-start gap-2 ' +
                    (alias !== source
                      ? 'grid-cols-[minmax(0,1fr)_auto_2rem]'
                      : 'grid-cols-[minmax(0,1fr)_2rem]')
                  }
                >
                  <PipelineStepSelect
                    label={`Input step for ${alias}`}
                    value={source}
                    steps={steps.slice(0, index)}
                    onChange={(stepId) => updateInput(alias, stepId)}
                  />
                  {alias !== source && (
                    <span
                      className="self-center truncate font-mono text-xs"
                      title={`SQL alias: ${alias}`}
                    >
                      AS {alias}
                    </span>
                  )}
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="self-center text-muted-foreground hover:text-destructive"
                    aria-label={`Disconnect ${alias}`}
                    title={`Disconnect ${alias}`}
                    onClick={() => updateInput(alias, null)}
                  >
                    <RiCloseLine aria-hidden="true" />
                  </Button>
                </div>
              ))}
              {aliasWarnings?.[inputTarget] && (
                <p role="status" className="text-xs text-amber-700 dark:text-amber-300">
                  Review the SQL query for references to the previous alias{' '}
                  {aliasWarnings[inputTarget]}.
                </p>
              )}
              {!!availableSteps.length && Object.keys(inputs).length < 32 && (
                <div className="space-y-2 border-t border-border pt-3">
                  {addingInput ? (
                    <label className="grid gap-1 text-xs text-muted-foreground">
                      Connect another step
                      <PipelineStepSelect
                        label="Connect another step"
                        value=""
                        placeholder="Select a step"
                        steps={availableSteps}
                        onChange={(stepId) => {
                          const sourceIndex = steps.findIndex((step) => step.id === stepId);
                          if (onConnect?.(sourceIndex, index) !== false) setAddingInput(false);
                        }}
                      />
                    </label>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => setAddingInput(true)}>
                      <RiAddCircleLine aria-hidden="true" /> Connect another step
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })()}
      {snapshotInputsOpen && (
        <div className="space-y-3">
          <Button variant="outline" size="sm" onClick={onEditOutputs}>
            Edit published outputs
          </Button>
          {pendingSnapshotSource && (
            <p className="text-sm text-muted-foreground">
              Choose where to connect {pendingSnapshotSource}.
            </p>
          )}
          {outputs.map((output, index) => (
            <div key={index} className="flex flex-wrap items-end gap-2">
              <label className="grid min-w-40 flex-1 gap-1 text-sm">
                {output.name || `Output ${index + 1}`}
                <select
                  className="rounded-md border border-border bg-background px-3 py-2"
                  value={output.step}
                  onChange={(event) => {
                    onSnapshotInputChange?.(index, event.target.value);
                    setPendingSnapshotSource(null);
                  }}
                >
                  {steps.map((step) => (
                    <option key={step.id} value={step.id}>
                      {step.id}
                    </option>
                  ))}
                </select>
              </label>
              {pendingSnapshotSource && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onSnapshotInputChange?.(index, pendingSnapshotSource);
                    setPendingSnapshotSource(null);
                  }}
                >
                  Replace input
                </Button>
              )}
            </div>
          ))}
          {pendingSnapshotSource && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onSnapshotInputChange?.(outputs.length, pendingSnapshotSource);
                setPendingSnapshotSource(null);
              }}
            >
              Add output
            </Button>
          )}
        </div>
      )}
    </aside>
  ) : null;
}
