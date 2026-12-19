import React from 'react';
import {
  RiTableLine,
  RiListSettingsLine,
  RiMessage3Line,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiTimeLine,
  RiErrorWarningLine,
  RiInformationLine
} from '@remixicon/react';
import { Card } from '../ui/card.jsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs.jsx';
import { ResultTable } from './AnalyticsWorkspace.jsx';
import FieldTypeBadge from './FieldTypeBadge.jsx';

function ExecutionMessages({ execution, status }) {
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
          <p>The preview contains a limited sample of the result.</p>
        </div>
      )}
    </div>
  );
}

export default function DatasetQueryPane({ preview, fields, execution, tab, onTabChange }) {
  const status = execution?.status || 'idle';
  const statusText = {
    idle: 'Not run',
    running: 'Running',
    succeeded: execution?.stale ? 'Previous run' : 'Succeeded',
    failed: 'Failed'
  }[status];
  const schema = preview?.fields || fields || [];
  return (
    <Card className="space-y-4" aria-label="Query output">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Query output</h2>
          <p className="text-sm text-muted-foreground">
            Inspect the latest preview and its output schema.
          </p>
        </div>
        <span
          className={
            'rounded-full border px-3 py-1 text-xs font-medium ' +
            (status === 'failed'
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : status === 'succeeded' && !execution?.stale
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                : 'border-border bg-muted text-muted-foreground')
          }
        >
          {statusText}
        </span>
      </div>
      <Tabs value={tab} onValueChange={onTabChange}>
        <TabsList aria-label="Query output views">
          <TabsTrigger value="results">
            <RiTableLine className="mr-1.5 inline size-4" aria-hidden="true" />
            Results
          </TabsTrigger>
          <TabsTrigger value="schema">
            <RiListSettingsLine className="mr-1.5 inline size-4" aria-hidden="true" />
            Schema
          </TabsTrigger>
          <TabsTrigger value="messages">
            <RiMessage3Line className="mr-1.5 inline size-4" aria-hidden="true" />
            Messages
          </TabsTrigger>
        </TabsList>
        <TabsContent value="results" hidden={tab !== 'results'} className="space-y-3">
          {preview ? (
            <>
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground" role="status">
                <span>{preview.rows?.length || 0} rows shown</span>
                {preview.truncated && <span>Preview limited</span>}
                {execution?.elapsedMs != null && <span>{execution.elapsedMs} ms elapsed</span>}
              </div>
              <ResultTable result={preview} />
            </>
          ) : (
            <p className="rounded-lg border border-dashed border-border bg-muted/30 p-5 text-sm text-muted-foreground">
              {execution?.stale
                ? 'The query or inputs changed. Run the preview again to see updated results.'
                : 'Run a preview to display result rows here.'}
            </p>
          )}
        </TabsContent>
        <TabsContent value="schema" hidden={tab !== 'schema'} className="space-y-3">
          {schema.length ? (
            <div className="overflow-auto rounded-md border border-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/60">
                  <tr>
                    {['Field', 'Type', 'Unit', 'Nullable'].map((label) => (
                      <th key={label} className="px-3 py-2 font-medium">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {schema.map((field) => (
                    <tr key={field.name} className="border-t border-border">
                      <td className="px-3 py-2 font-medium">{field.name}</td>
                      <td className="px-3 py-2">
                        <FieldTypeBadge type={field.type} />
                      </td>
                      <td className="px-3 py-2">{field.unit || 'None'}</td>
                      <td className="px-3 py-2">
                        {field.nullable == null ? 'Unknown' : field.nullable ? 'Yes' : 'No'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border bg-muted/30 p-5 text-sm text-muted-foreground">
              Run a preview to infer the output schema.
            </p>
          )}
        </TabsContent>
        <TabsContent value="messages" hidden={tab !== 'messages'} className="space-y-3">
          <ExecutionMessages execution={execution} status={status} />
        </TabsContent>
      </Tabs>
    </Card>
  );
}
