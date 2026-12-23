import React, { useEffect, useRef, useState } from 'react';
import {
  RiPlayLine,
  RiDatabase2Line,
  RiStackLine,
  RiTableLine,
  RiDownloadLine,
  RiCodeSSlashLine
} from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card.jsx';
import AnalyticsMetric from './AnalyticsMetric.jsx';
import AnalyticsSchemaTable from './AnalyticsSchemaTable.jsx';
import { ParameterValues } from './AnalyticsWorkspace.jsx';
import SpreadsheetResults from './SpreadsheetResults.jsx';
import { downloadResultCsv } from './analyticsCsv.js';

export default function DatasetResultViewer({
  dataset,
  analytics,
  values,
  onValuesChange,
  children
}) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const [stale, setStale] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const request = useRef(0);
  const initialValues = useRef(values);
  const definitions = dataset.parameters || {};
  const run = async (input) => {
    const current = ++request.current;
    setRunning(true);
    setError('');
    try {
      const parameters = JSON.parse(input || '{}');
      const response = analytics.previewSaved
        ? await analytics.previewSaved(dataset.id, parameters)
        : await analytics.preview(
            {
              name: dataset.name,
              definition: dataset.definition,
              parameters: definitions,
              fields: dataset.fields
            },
            parameters
          );
      if (current === request.current) {
        setResult({ ...response.result, truncated: response.truncated });
        setStale(false);
      }
    } catch (failure) {
      if (current === request.current) {
        setError(failure.message);
        setStale(true);
      }
    } finally {
      if (current === request.current) setRunning(false);
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    setExportError('');
    try {
      const data = await analytics.query(dataset.id, JSON.parse(values || '{}'));
      downloadResultCsv(dataset.name, data);
    } catch (failure) {
      setExportError(failure.message || 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    const input = JSON.parse(initialValues.current || '{}');
    const missing = Object.entries(definitions).some(
      ([name, definition]) =>
        definition.required && input[name] == null && definition.default == null
    );
    if (!missing) run(initialValues.current);
    return () => {
      request.current += 1;
    };
  }, [analytics, dataset.id, dataset.revision]);

  const fields = result?.fields || dataset.fields || [];
  const source = dataset.definition?.kind === 'sql' ? 'Custom Query' : 'Built-in statistics';
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AnalyticsMetric icon={RiCodeSSlashLine} label="Query source" value={source} />
        <AnalyticsMetric icon={RiStackLine} label="Revision" value={dataset.revision} />
        <AnalyticsMetric icon={RiTableLine} label="Output fields" value={fields.length} />
        <AnalyticsMetric
          icon={RiDatabase2Line}
          label="Rows shown"
          value={result ? result.rows?.length || 0 : 'Pending'}
        />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(17rem,1fr)]">
        <div className="space-y-5">
          {Object.keys(definitions).length > 0 && (
            <Card className="space-y-3">
              <h2 className="font-semibold">Query inputs</h2>
              <ParameterValues
                definitions={definitions}
                value={values}
                mode="form"
                onChange={(next) => {
                  onValuesChange(next);
                  request.current += 1;
                  setRunning(false);
                  setStale(true);
                }}
              />
            </Card>
          )}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Dataset results</h2>
                <p className="text-sm text-muted-foreground">Results from the saved query.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  disabled={!result || stale || running || exporting}
                  onClick={exportCsv}
                  title="Export the full live query with the current inputs"
                >
                  <RiDownloadLine aria-hidden="true" /> {exporting ? 'Exporting...' : 'Export CSV'}
                </Button>
                <Button variant="outline" disabled={running} onClick={() => run(values)}>
                  <RiPlayLine aria-hidden="true" /> {running ? 'Running...' : 'Run dataset'}
                </Button>
              </div>
            </div>
            {exportError && (
              <p role="alert" className="text-sm text-destructive">
                {exportError}
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {stale && (
              <p role="status" className="text-sm text-muted-foreground">
                Inputs changed. Run the dataset to refresh results.
              </p>
            )}
            {result ? (
              <>
                <p className="text-xs text-muted-foreground">
                  {result.rows?.length || 0} rows shown
                  {result.truncated ? ' · Preview limited' : ''}
                </p>
                <SpreadsheetResults result={result} />
              </>
            ) : (
              <p role="status" className="text-sm text-muted-foreground">
                {running ? 'Loading results...' : 'Run the dataset to display results.'}
              </p>
            )}
          </Card>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-4">
          <Card className="space-y-3">
            <CardHeader>
              <CardTitle>Table schema</CardTitle>
              <CardDescription>Dataset output</CardDescription>
            </CardHeader>
            <CardContent>
              <AnalyticsSchemaTable fields={fields} label="Dataset schema fields" />
            </CardContent>
          </Card>
          {children}
        </aside>
      </div>
    </>
  );
}
