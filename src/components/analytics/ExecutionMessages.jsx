import React from 'react';
import {
  RiMessage3Line,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiTimeLine,
  RiErrorWarningLine,
  RiInformationLine
} from '@remixicon/react';

export default function ExecutionMessages({ execution, status }) {
  if (!execution) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-dashed border-border bg-muted/30 p-4">
        <RiMessage3Line
          className="mt-0.5 size-5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-medium">No execution messages yet</p>
          <p className="text-sm text-muted-foreground">
            Run a preview to see its status and timing.
          </p>
        </div>
      </div>
    );
  }
  const failed = status === 'failed';
  const running = status === 'running';
  const Icon = failed ? RiCloseCircleLine : running ? RiTimeLine : RiCheckboxCircleLine;
  const metrics = [
    execution.startedAt && {
      label: 'Started',
      value: new Date(execution.startedAt).toLocaleString()
    },
    execution.elapsedMs != null && { label: 'Elapsed', value: `${execution.elapsedMs} ms` },
    execution.rowCount != null && { label: 'Rows shown', value: execution.rowCount },
    execution.fieldCount != null && { label: 'Fields', value: execution.fieldCount }
  ].filter(Boolean);
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-lg border border-border">
        <div className="flex items-start gap-3 p-4">
          <span
            className={
              'flex size-9 shrink-0 items-center justify-center rounded-full ' +
              (failed
                ? 'bg-destructive/10 text-destructive'
                : running
                  ? 'bg-muted text-muted-foreground'
                  : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400')
            }
          >
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold">
              {failed ? 'Preview failed' : running ? 'Preview running' : 'Preview completed'}
            </p>
            {execution.message && (
              <p
                role={failed ? 'alert' : 'status'}
                className={
                  'break-words text-sm ' + (failed ? 'text-destructive' : 'text-muted-foreground')
                }
              >
                {execution.message}
              </p>
            )}
          </div>
        </div>
        {metrics.length > 0 && (
          <dl className="grid gap-x-5 gap-y-3 border-t border-border bg-muted/30 px-4 py-3 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((metric) => (
              <div key={metric.label}>
                <dt className="text-xs text-muted-foreground">{metric.label}</dt>
                <dd className="mt-0.5 text-sm font-medium tabular-nums">{metric.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {execution.stale && (
        <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">
          <RiErrorWarningLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            The query or inputs changed since this run. Run a new preview to update the results.
          </p>
        </div>
      )}
      {execution.truncated && (
        <div className="flex items-start gap-2 text-sm text-muted-foreground">
          <RiInformationLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            The preview contains a limited sample of the result.
            {execution.totalRows != null && ` Total rows: ${execution.totalRows}.`}
          </p>
        </div>
      )}
    </div>
  );
}
