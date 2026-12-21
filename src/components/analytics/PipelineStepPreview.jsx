import React, { useEffect, useRef, useState } from 'react';
import { RiPlayLine, RiTableLine, RiListSettingsLine } from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs.jsx';
import { ParameterValues, ResultTable } from './AnalyticsWorkspace.jsx';
import FieldTypeBadge from './FieldTypeBadge.jsx';

export default function PipelineStepPreview({
  client,
  stepId,
  definitions,
  draft,
  makeRequest,
  outputName,
  autoRunKey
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
    setExecution({ status: 'running', fingerprint });
    try {
      const values = JSON.parse(parameters || '{}');
      if (!values || typeof values !== 'object' || Array.isArray(values)) {
        throw new Error('Run parameters must be a JSON object.');
      }
      const result = await client.analytics.previewPipeline(makeRequest(), stepId, values, {
        signal: current.signal
      });
      if (!current.signal.aborted) setExecution({ status: result.status, result, fingerprint });
    } catch (error) {
      if (!current.signal.aborted)
        setExecution({ status: 'failed', error: error.message, fingerprint });
    } finally {
      if (controller.current === current) controller.current = null;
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
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground" role="status">
        <span className="font-medium text-foreground">
          {stale
            ? 'Draft changed since preview'
            : {
                idle: 'Not run',
                running: 'Running',
                succeeded: 'Succeeded',
                failed: 'Failed',
                cancelled: 'Cancelled'
              }[execution.status] || execution.status}
        </span>
        {execution.result?.run_id && <span>Preview run {execution.result.run_id}</span>}
        {execution.result && (
          <span>
            {execution.result.row_count} total {execution.result.row_count === 1 ? 'row' : 'rows'}
          </span>
        )}
        {result && (
          <span>
            {result.rows?.length || 0} {result.rows?.length === 1 ? 'row' : 'rows'} shown
          </span>
        )}
        {execution.result?.step?.truncated && <span>Preview limited</span>}
      </div>
      {execution.error && (
        <p role="alert" className="text-sm text-destructive">
          {execution.error}
        </p>
      )}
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
        </TabsList>
        <TabsContent value="results">
          {result ? (
            <ResultTable result={result} />
          ) : (
            <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              Run a preview to display result rows.
            </p>
          )}
        </TabsContent>
        <TabsContent value="schema">
          {result?.fields?.length ? (
            <div className="overflow-auto rounded-md border border-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/60">
                  <tr>
                    <th className="px-3 py-2">Field</th>
                    <th className="px-3 py-2">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {result.fields.map((field) => (
                    <tr key={field.name} className="border-t border-border">
                      <td className="px-3 py-2 font-medium">{field.name}</td>
                      <td className="px-3 py-2">
                        <FieldTypeBadge type={field.type} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              Run a preview to infer the schema.
            </p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
