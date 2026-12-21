import React, { useEffect, useRef, useState } from 'react';
import { RiPlayLine, RiTableLine, RiListSettingsLine, RiMessage3Line } from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import PreviewStatusBadge from './PreviewStatusBadge.jsx';
import ExecutionMessages from './ExecutionMessages.jsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs.jsx';
import { ParameterValues } from './AnalyticsWorkspace.jsx';
import SpreadsheetResults from './SpreadsheetResults.jsx';
import AnalyticsSchemaTable from './AnalyticsSchemaTable.jsx';

export default function PipelineStepPreview({
  client,
  stepId,
  definitions,
  draft,
  makeRequest,
  outputName,
  autoRunKey,
  onAutoRunComplete,
  onPreviewResult
}) {
  const [parameters, setParameters] = useState('{}');
  const [execution, setExecution] = useState({ status: 'idle' });
  const [view, setView] = useState('results');
  const controller = useRef(null);
  const fingerprint = JSON.stringify([draft, parameters]);
  const stale = execution.fingerprint != null && execution.fingerprint !== fingerprint;
  const result = execution.result?.step?.preview;

  useEffect(() => () => controller.current?.abort(), []);

  const run = async () => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    const started = performance.now();
    const startedAt = new Date().toISOString();
    setExecution({ status: 'running', fingerprint, startedAt });
    try {
      const values = JSON.parse(parameters || '{}');
      if (!values || typeof values !== 'object' || Array.isArray(values)) {
        throw new Error('Run parameters must be a JSON object.');
      }
      const result = await client.analytics.previewPipeline(makeRequest(), stepId, values, {
        signal: current.signal
      });
      if (!current.signal.aborted) {
        if (result.status === 'failed') setView('messages');
        if (result.status === 'succeeded') onPreviewResult?.(stepId, result);
        setExecution({
          status: result.status,
          result,
          fingerprint,
          startedAt,
          rowCount: result.step?.preview?.rows?.length ?? 0,
          fieldCount: result.step?.preview?.fields?.length ?? 0,
          totalRows: result.row_count,
          truncated: result.step?.truncated,
          message:
            result.status === 'failed'
              ? result.error || 'Preview failed.'
              : result.step?.truncated
                ? 'Preview completed with a limited result sample.'
                : 'Preview completed successfully.',
          elapsedMs: Math.round(performance.now() - started)
        });
      }
    } catch (error) {
      if (!current.signal.aborted) {
        setView('messages');
        setExecution({
          status: 'failed',
          error: error.message,
          message: error.message,
          startedAt,
          fingerprint,
          elapsedMs: Math.round(performance.now() - started)
        });
      }
    } finally {
      if (controller.current === current) controller.current = null;
      onAutoRunComplete?.();
    }
  };

  useEffect(() => {
    if (autoRunKey == null) return undefined;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void run();
    });
    return () => {
      cancelled = true;
    };
  }, [autoRunKey]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-semibold">{outputName ? 'Output preview' : 'Step preview'}</h4>
          <p className="text-sm text-muted-foreground">
            {outputName
              ? `Execute the draft step for ${outputName} and its dependencies without publishing a snapshot.`
              : 'Execute this draft step and its dependencies without publishing a snapshot.'}
          </p>
        </div>
        {execution.status === 'running' ? (
          <Button
            variant="outline"
            onClick={() => {
              controller.current?.abort();
              setExecution({ status: 'cancelled' });
            }}
          >
            Cancel preview
          </Button>
        ) : (
          <Button onClick={run}>
            <RiPlayLine aria-hidden="true" />
            Run preview
          </Button>
        )}
      </div>
      {Object.keys(definitions || {}).length > 0 && (
        <ParameterValues
          label="Preview parameters"
          definitions={definitions}
          value={parameters}
          onChange={setParameters}
        />
      )}
      <section aria-label="Preview results" className="space-y-4 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-lg font-semibold">Preview results</h4>
            <p className="text-sm text-muted-foreground">Results from the draft step.</p>
          </div>
          {execution.status !== 'idle' && (
            <PreviewStatusBadge
              status={execution.status}
              stale={stale}
              staleLabel="Draft changed since preview"
            />
          )}
        </div>
        <Tabs value={view} onValueChange={setView}>
          <TabsList aria-label="Step preview views">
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
          <TabsContent value="results" className="space-y-3">
            {result ? (
              <>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground" role="status">
                  <span>
                    {result.rows?.length || 0} {result.rows?.length === 1 ? 'row' : 'rows'} shown
                  </span>
                  {execution.elapsedMs != null && <span>{execution.elapsedMs} ms elapsed</span>}
                  {execution.result?.step?.truncated && <span>Preview limited</span>}
                </div>
                <SpreadsheetResults result={result} />
              </>
            ) : (
              <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                Run a preview to display result rows.
              </p>
            )}
          </TabsContent>
          <TabsContent value="messages" hidden={view !== 'messages'} className="space-y-3">
            <ExecutionMessages
              execution={
                execution.status === 'idle' || execution.status === 'cancelled'
                  ? null
                  : { ...execution, stale }
              }
              status={execution.status}
            />
          </TabsContent>
          <TabsContent value="schema">
            {result?.fields?.length ? (
              <AnalyticsSchemaTable fields={result.fields} label="Preview schema fields" />
            ) : (
              <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                Run a preview to infer the schema.
              </p>
            )}
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
}
