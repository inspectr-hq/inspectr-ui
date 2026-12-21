import React, { useState } from 'react';
import {
  RiAddLine,
  RiArrowRightLine,
  RiDeleteBinLine,
  RiStackLine,
  RiEyeLine
} from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import { Badge } from '../ui/badge.jsx';
import { SectionHeading, controlClass } from './AnalyticsWorkspace.jsx';

function OutputPreview({ output, renderPreview }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-3">
      <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        <RiEyeLine aria-hidden="true" />
        {open ? 'Hide output preview' : 'Preview output'}
      </Button>
      {open && (
        <div className="rounded-md border border-border bg-background p-3">
          {renderPreview(output.step, output.name || output.step)}
        </div>
      )}
    </div>
  );
}

export default function PipelineOutputs({ outputs, steps, onChange, renderPreview }) {
  const update = (index, patch) =>
    onChange(outputs.map((output, i) => (i === index ? { ...output, ...patch } : output)));

  return (
    <div className="space-y-4">
      <SectionHeading
        title="Published outputs"
        description="Each selected step result becomes a named table in the snapshot."
      >
        <Button
          variant="outline"
          size="sm"
          disabled={!steps.length || outputs.length >= 32}
          onClick={() => onChange([...outputs, { step: steps[0]?.id || '', name: '' }])}
        >
          <RiAddLine aria-hidden="true" /> Add output
        </Button>
      </SectionHeading>
      {!outputs.length && (
        <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          Add an output to publish a step result.
        </p>
      )}
      <div className="grid gap-3">
        {outputs.map((output, index) => {
          const step = steps.find((item) => item.id === output.step);
          return (
            <section
              key={index}
              aria-label={`Snapshot table ${index + 1}`}
              className="space-y-3 rounded-lg border border-border bg-muted/20 p-3 sm:p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <RiStackLine aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold">Snapshot table {index + 1}</span>
                  {step && (
                    <Badge variant="outline">{step.type === 'sql' ? 'SQL' : 'Dataset'}</Badge>
                  )}
                </div>
                <Button
                  variant="destructiveOutline"
                  size="icon-sm"
                  aria-label={`Remove output ${output.name || index + 1}`}
                  onClick={() => onChange(outputs.filter((_, i) => i !== index))}
                >
                  <RiDeleteBinLine aria-hidden="true" />
                </Button>
              </div>
              <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                <label className="grid min-w-0 gap-1 text-sm font-medium">
                  Output step
                  <select
                    className={controlClass}
                    value={output.step}
                    onChange={(event) => update(index, { step: event.target.value })}
                  >
                    {!step && (
                      <option value={output.step}>
                        {output.step ? `Missing step: ${output.step}` : 'Select a step'}
                      </option>
                    )}
                    {steps.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.id}
                      </option>
                    ))}
                  </select>
                </label>
                <RiArrowRightLine
                  className="mb-2 hidden text-muted-foreground sm:block"
                  aria-hidden="true"
                />
                <label className="grid min-w-0 gap-1 text-sm font-medium">
                  Output name
                  <Input
                    value={output.name}
                    placeholder="e.g. monthly_usage"
                    onChange={(event) => update(index, { name: event.target.value })}
                  />
                </label>
              </div>
              {renderPreview && step && (
                <OutputPreview key={output.step} output={output} renderPreview={renderPreview} />
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
