import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RiCodeSSlashLine, RiDatabase2Line, RiPlayLine, RiTableLine } from '@remixicon/react';
import MonacoViewer from '../payload/MonacoViewer.jsx';
import { Button } from '../ui/button.jsx';
import { InspectionCopyButton } from '../ui/inspection-details.jsx';
import FieldTypeBadge from './FieldTypeBadge.jsx';
import { createSqlCompletions } from './sqlCompletions.js';

function useQuerySources(analytics) {
  const [discovery, setDiscovery] = useState({ status: 'loading' });
  useEffect(() => {
    if (!analytics?.discover) return undefined;
    const controller = new AbortController();
    setDiscovery({ status: 'loading' });
    analytics.discover({ signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setDiscovery({ status: 'ready', data });
      },
      () => {
        if (!controller.signal.aborted) setDiscovery({ status: 'error' });
      }
    );
    return () => controller.abort();
  }, [analytics]);

  return discovery;
}

function QuerySources({ analytics, discovery }) {
  if (!analytics?.discover) return null;
  const fields = discovery.data?.operation_metadata;
  return (
    <aside className="space-y-3 rounded-lg border border-border bg-muted/20 p-3 lg:w-64 lg:shrink-0">
      <div className="flex items-center gap-2 text-sm font-medium">
        <RiDatabase2Line className="size-4 text-primary" aria-hidden="true" />
        Available tables
      </div>
      {discovery.status === 'loading' && (
        <p className="text-xs text-muted-foreground">Loading tables...</p>
      )}
      {discovery.status === 'error' && (
        <p className="text-xs text-muted-foreground">Could not load available tables.</p>
      )}
      {discovery.status === 'ready' &&
        (Array.isArray(fields) && fields.length > 0 ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 border-b border-border pb-2">
              <RiTableLine className="size-4 text-muted-foreground" aria-hidden="true" />
              <code className="min-w-0 flex-1 text-xs font-medium">operation_metadata</code>
              <InspectionCopyButton
                value="operation_metadata"
                label="Copy table name operation_metadata"
                className="size-6 shrink-0 text-muted-foreground hover:text-foreground"
              />
            </div>
            <ul className="space-y-1.5">
              {fields.map((field) => (
                <li key={field.name} className="flex items-center justify-between gap-2">
                  <code className="min-w-0 flex-1 text-xs text-foreground">{field.name}</code>
                  <FieldTypeBadge type={field.type} />
                  <InspectionCopyButton
                    value={field.name}
                    label={`Copy column name ${field.name}`}
                    className="size-6 shrink-0 text-muted-foreground hover:text-foreground"
                  />
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">Read-only operation metadata.</p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">No tables available.</p>
        ))}
    </aside>
  );
}

export default function SqlQueryEditor({
  value,
  onChange,
  onRun,
  running = false,
  analytics,
  showRunButton = true
}) {
  const discovery = useQuerySources(analytics);
  const fieldsRef = useRef([]);
  fieldsRef.current = Array.isArray(discovery.data?.operation_metadata)
    ? discovery.data.operation_metadata.filter((field) => typeof field?.name === 'string')
    : [];
  const runRef = useRef(null);
  runRef.current = () => {
    if (!running && value?.trim()) onRun();
  };

  const handleMount = useCallback((editor, monaco) => {
    const completions = monaco.languages.registerCompletionItemProvider(
      'sql',
      createSqlCompletions(
        monaco,
        () => editor.getModel(),
        () => fieldsRef.current
      )
    );
    editor.onDidDispose(() => completions.dispose());
    editor.addAction({
      id: 'inspectr.runSqlQuery',
      label: 'Run query',
      keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
      run: () => runRef.current()
    });
  }, []);

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
      <div className="min-w-0 flex-1">
        <section
          className="overflow-hidden rounded-lg border border-border"
          aria-label="SQL query editor"
        >
          <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-3 py-2 text-sm font-medium">
            <RiCodeSSlashLine className="size-4 text-primary" aria-hidden="true" />
            SQL
            <span className="ml-auto rounded bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
              SQLite
            </span>
          </div>
          <MonacoViewer
            profile="editor"
            height="240px"
            language="sql"
            value={value || ''}
            onChange={(next) => onChange(next ?? '')}
            onMount={handleMount}
            loading={<div className="p-4 text-sm text-muted-foreground">Loading SQL editor...</div>}
            options={{
              ariaLabel: 'SQL query',
              readOnly: false,
              automaticLayout: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              lineNumbers: 'on',
              wordWrap: 'on',
              tabSize: 2,
              padding: { top: 12, bottom: 12 }
            }}
          />
          <div className="flex flex-wrap items-center gap-3 border-t border-border bg-muted/30 px-3 py-2">
            <span className="text-xs text-muted-foreground">Ctrl / Cmd + Enter</span>
            {showRunButton && (
              <Button
                className="ml-auto"
                type="button"
                disabled={running || !value?.trim()}
                onClick={() => runRef.current()}
              >
                <RiPlayLine aria-hidden="true" />
                {running ? 'Running...' : 'Run query'}
              </Button>
            )}
          </div>
        </section>
      </div>
      <QuerySources analytics={analytics} discovery={discovery} />
    </div>
  );
}
