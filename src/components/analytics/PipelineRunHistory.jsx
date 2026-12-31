import React, { useEffect, useState } from 'react';
import {
  RiArrowDownSLine,
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiTimeLine,
  RiStackLine,
  RiExternalLinkLine
} from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { ResultTable } from './AnalyticsWorkspace.jsx';
import MetadataTable from '../operations/MetadataTable.jsx';

const statusStyles = {
  succeeded: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  failed: 'border-destructive/30 bg-destructive/10 text-destructive',
  running: 'border-primary/30 bg-primary/10 text-primary',
  queued: 'border-border bg-muted text-muted-foreground',
  cancelled: 'border-border bg-muted text-muted-foreground',
  skipped: 'border-border bg-muted text-muted-foreground'
};

function StatusBadge({ status }) {
  const label = status ? status[0].toUpperCase() + status.slice(1) : 'Unknown';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium ${statusStyles[status] || statusStyles.queued}`}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {label}
    </span>
  );
}

function timestamp(value) {
  if (!value || value.startsWith('0001-')) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function timing(run) {
  const start = timestamp(run.context?.started_at || run.started_at);
  const end = timestamp(run.finished_at);
  const timezone = run.origin?.timezone || 'UTC';
  let date = null;
  if (start) {
    const options = {
      timeZone: timezone,
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    };
    try {
      date = new Intl.DateTimeFormat('en-GB', options).format(start) + ' ' + timezone;
    } catch {
      date =
        new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(start) + ' UTC';
    }
  }
  const elapsed = start && end ? end.getTime() - start.getTime() : null;
  const duration =
    elapsed != null && elapsed >= 0
      ? elapsed < 1000
        ? `${elapsed}ms`
        : `${(elapsed / 1000).toFixed(2)}s`
      : null;
  const origin =
    run.origin?.type === 'schedule'
      ? 'Schedule · ' + (run.origin.name || 'Scheduled') + (run.origin.late ? ' · Late' : '')
      : run.origin?.type === 'mcp'
        ? 'MCP'
        : run.origin?.type === 'manual'
          ? 'Manual'
          : null;
  return [date, duration, origin || run.trigger || run.triggered_by].filter(
    (value) => typeof value === 'string' && value
  );
}

function elapsedTime(startValue, endValue) {
  const start = timestamp(startValue);
  const end = timestamp(endValue);
  if (!start || !end || end < start) return null;
  const elapsed = end - start;
  return elapsed < 1000 ? `${elapsed}ms` : `${(elapsed / 1000).toFixed(2)}s`;
}

function definitionOf(run) {
  if (typeof run.definition !== 'string') return run.definition || {};
  try {
    return JSON.parse(run.definition);
  } catch {
    return {};
  }
}

function StepHistory({ step, index, definition }) {
  const Icon =
    step.status === 'succeeded'
      ? RiCheckboxCircleLine
      : step.status === 'failed'
        ? RiErrorWarningLine
        : RiTimeLine;
  const count = step.preview?.rows?.length;
  const duration = elapsedTime(step.started_at, step.finished_at);
  const type = definition?.type;
  return (
    <li className="rounded-md border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Icon
          className={`size-4 shrink-0 ${step.status === 'failed' ? 'text-destructive' : step.status === 'succeeded' ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}
          aria-hidden="true"
        />
        <span className="font-medium">
          Step {index + 1}: {step.id}
        </span>
        {type && (
          <span className="text-xs text-muted-foreground">
            {type === 'sql' ? 'SQL' : type === 'dataset' ? 'Dataset' : type}
          </span>
        )}
        <span className="ml-auto text-xs text-muted-foreground">
          <span className="sr-only">{step.status}. </span>
          {count != null
            ? `${count}${step.truncated ? '+' : ''} ${count === 1 && !step.truncated ? 'row' : 'rows'}`
            : step.status}
        </span>
        {duration && <span className="text-xs text-muted-foreground">{duration}</span>}
      </div>
      {step.error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {step.error}
        </p>
      )}
      {step.preview && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
            Preview rows
          </summary>
          <div className="mt-2">
            <ResultTable result={step.preview} />
          </div>
          {step.truncated && (
            <p className="mt-1 text-xs text-muted-foreground">Preview is limited.</p>
          )}
        </details>
      )}
    </li>
  );
}

function RunDetails({ run, onCancel, busy, analytics }) {
  const [snapshotResult, setSnapshotResult] = useState(null);
  const snapshot =
    snapshotResult && snapshotResult.id === run.snapshot_id ? snapshotResult.data : null;
  const snapshotUnavailable =
    snapshotResult && snapshotResult.id === run.snapshot_id && snapshotResult.failed;
  useEffect(() => {
    let live = true;
    if (run.snapshot_id && analytics?.getSnapshot) {
      analytics.getSnapshot(run.snapshot_id).then(
        (data) => {
          if (live) setSnapshotResult({ id: run.snapshot_id, data });
        },
        () => {
          if (live) setSnapshotResult({ id: run.snapshot_id, failed: true });
        }
      );
    }
    return () => {
      live = false;
    };
  }, [analytics, run.snapshot_id]);
  const pinned = definitionOf(run);
  const definition = pinned.pipeline || pinned;
  const tables = snapshot?.tables ? Object.values(snapshot.tables) : null;
  const rowCount = tables?.every((table) => Number.isFinite(table.row_count))
    ? tables.reduce((sum, table) => sum + table.row_count, 0)
    : null;
  const steps = run.steps || [];
  const stepError = steps.some((step) => step.error === run.error);
  return (
    <div className="space-y-4 border-t border-border p-3 sm:p-4">
      {(Object.keys(run.parameters || {}).length > 0 || run.context?.period_start) && (
        <details>
          <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
            Run parameters and context
          </summary>
          <div className="mt-2">
            <MetadataTable
              label="Run parameters and context"
              firstHeading="Field"
              items={[
                ...Object.entries(run.parameters || {}).map(([name, value]) => ({
                  name: `Parameter: ${name}`,
                  value
                })),
                ...['timezone', 'period_start', 'period_end'].flatMap((name) =>
                  run.context?.[name] ? [{ name, value: run.context[name] }] : []
                )
              ]}
            />
          </div>
        </details>
      )}
      {run.error && !stepError && (
        <p role="alert" className="text-sm text-destructive">
          {run.error}
        </p>
      )}
      {steps.length > 0 && (
        <section>
          <h4 className="mb-2 text-sm font-semibold">Execution steps</h4>
          <ol className="space-y-2">
            {steps.map((step, index) => (
              <StepHistory
                key={step.id}
                step={step}
                index={index}
                definition={definition.steps?.find((entry) => entry.id === step.id)}
              />
            ))}
          </ol>
        </section>
      )}
      {run.snapshot_id && (
        <section>
          <h4 className="mb-2 text-sm font-semibold">Published outputs</h4>
          <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-muted/30 p-3">
            <RiStackLine className="size-5 text-primary" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-sm font-medium">
              {snapshot?.name || run.snapshot?.name || 'Snapshot'}
            </span>
            {rowCount != null && (
              <span className="text-xs text-muted-foreground">
                {rowCount} {rowCount === 1 ? 'row' : 'rows'}
              </span>
            )}
            {snapshot && (
              <Button asChild variant="outline" size="sm">
                <a href={`#analytics/snapshots/${run.snapshot_id}`}>
                  Open snapshot <RiExternalLinkLine aria-hidden="true" />
                </a>
              </Button>
            )}
            {snapshotUnavailable && (
              <span className="text-xs text-muted-foreground">Snapshot unavailable</span>
            )}
          </div>
        </section>
      )}
      {['queued', 'running'].includes(run.status) && (
        <Button variant="outline" disabled={busy} onClick={onCancel}>
          Cancel run
        </Button>
      )}
      {!steps.length &&
        !run.snapshot_id &&
        !run.error &&
        !['queued', 'running'].includes(run.status) && (
          <p className="text-sm text-muted-foreground">
            No step details are available for this run.
          </p>
        )}
    </div>
  );
}

export default function PipelineRunHistory({
  runs,
  activeRun,
  expandedId,
  onToggle,
  onCancel,
  busy,
  analytics
}) {
  const entries =
    activeRun && !runs.some((run) => run.id === activeRun.id) ? [activeRun, ...runs] : runs;
  return (
    <div className="space-y-2">
      {!entries.length && <p className="text-sm text-muted-foreground">No runs yet.</p>}
      {entries.map((item) => {
        const run = activeRun?.id === item.id ? activeRun : item;
        const expanded = expandedId === run.id;
        const metadata = timing(run);
        return (
          <div key={run.id} className="overflow-hidden rounded-lg border border-border">
            <button
              type="button"
              aria-expanded={expanded}
              disabled={busy && !expanded}
              className="flex w-full cursor-pointer flex-wrap items-center gap-2 px-3 py-3 text-left hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-primary"
              onClick={() => onToggle(run.id, expanded)}
            >
              <StatusBadge status={run.status} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium" title={run.id}>
                {run.id.slice(0, 8)}
              </span>
              {metadata.length > 0 && (
                <span className="text-xs text-muted-foreground">{metadata.join(' · ')}</span>
              )}
              <RiArrowDownSLine
                className={`size-4 text-muted-foreground ${expanded ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {expanded && activeRun?.id === run.id && (
              <RunDetails run={run} onCancel={onCancel} busy={busy} analytics={analytics} />
            )}
          </div>
        );
      })}
    </div>
  );
}
