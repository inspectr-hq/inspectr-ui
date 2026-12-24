import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  RiCodeSSlashLine,
  RiDatabase2Line,
  RiPlayLine,
  RiSearchLine,
  RiTableLine
} from '@remixicon/react';
import MonacoViewer from '../payload/MonacoViewer.jsx';
import { Button } from '../ui/button.jsx';
import PipelineAliasControl from './PipelineAliasControl.jsx';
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

function IdentifierButton({ name, onInsert, ready, table = false, wrap = false }) {
  return (
    <button
      type="button"
      className={`min-w-0 flex-1 cursor-pointer rounded text-left font-mono text-xs text-foreground hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default ${wrap ? 'break-all' : 'truncate'}`}
      aria-label={`Insert ${table ? 'table' : 'column'} name ${name}`}
      title={`Insert ${name} into SQL`}
      disabled={!ready}
      onClick={() => onInsert(name)}
    >
      {name}
    </button>
  );
}

function QuerySources({ analytics, discovery, onInsert, ready }) {
  const [search, setSearch] = useState('');
  if (!analytics?.discover) return null;
  const fields = Array.isArray(discovery.data?.operation_metadata)
    ? discovery.data.operation_metadata.filter((field) => typeof field?.name === 'string')
    : [];
  const term = search.trim().toLowerCase();
  const visibleFields = fields.filter(
    (field) =>
      !term || `${field.name} ${field.type || ''} ${field.unit || ''}`.toLowerCase().includes(term)
  );
  return (
    <aside className="w-full overflow-hidden rounded-lg border border-border lg:w-80 lg:shrink-0 xl:w-[360px]">
      <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-3 py-2 text-sm font-medium">
        <RiDatabase2Line className="size-4 text-primary" aria-hidden="true" />
        Available tables
      </div>
      {discovery.status === 'loading' && (
        <p className="p-3 text-xs text-muted-foreground">Loading tables...</p>
      )}
      {discovery.status === 'error' && (
        <p className="p-3 text-xs text-muted-foreground">Could not load available tables.</p>
      )}
      {discovery.status === 'ready' &&
        (fields.length > 0 ? (
          <div className="space-y-2 p-3">
            <div className="flex items-center gap-2">
              <RiTableLine className="size-4 text-muted-foreground" aria-hidden="true" />
              <IdentifierButton name="operation_metadata" table onInsert={onInsert} ready={ready} />
              <InspectionCopyButton
                value="operation_metadata"
                label="Copy table name operation_metadata"
                className="size-6 shrink-0 text-muted-foreground hover:text-foreground"
              />
            </div>
            <p className="text-xs text-muted-foreground">Read-only · {fields.length} columns</p>
            <div className="relative">
              <RiSearchLine
                className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search columns"
                placeholder="Search columns"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-primary"
              />
            </div>
            <div
              role="region"
              aria-label="Operation metadata columns"
              tabIndex={0}
              className="max-h-52 overflow-y-auto rounded-md border border-border focus-visible:outline-2 focus-visible:outline-primary"
            >
              <ul className="divide-y divide-border">
                {visibleFields.map((field) => (
                  <li
                    key={field.name}
                    className="flex items-center gap-2 px-2 py-1 hover:bg-muted/40"
                  >
                    <IdentifierButton name={field.name} onInsert={onInsert} ready={ready} wrap />
                    <FieldTypeBadge type={field.type} />
                    <InspectionCopyButton
                      value={field.name}
                      label={`Copy column name ${field.name}`}
                      className="size-6 shrink-0 text-muted-foreground hover:text-foreground"
                    />
                  </li>
                ))}
              </ul>
              {!visibleFields.length && (
                <p className="p-3 text-xs text-muted-foreground">No matching columns.</p>
              )}
            </div>
          </div>
        ) : (
          <p className="p-3 text-xs text-muted-foreground">No tables available.</p>
        ))}
    </aside>
  );
}

function InputTables({ tables, onInsert, ready, mapping, onRename }) {
  return (
    <aside className="min-w-0 flex-[1_1_240px] space-y-3 rounded-lg border border-border bg-muted/20 p-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <RiDatabase2Line className="size-4 text-primary" aria-hidden="true" />
        Available tables
      </div>
      {!tables.length && (
        <p className="text-xs text-muted-foreground">
          Connect an input step to use its results in SQL.
        </p>
      )}
      {tables.map((table) => (
        <div key={table.name} className="space-y-2">
          <div className="flex items-center gap-2 border-b border-border pb-2">
            <RiTableLine className="size-4 text-muted-foreground" aria-hidden="true" />
            {mapping ? (
              <PipelineAliasControl
                name={table.name}
                source={table.stepId}
                inputs={mapping.inputs}
                onRename={onRename}
              >
                <IdentifierButton name={table.name} table onInsert={onInsert} ready={ready} />
              </PipelineAliasControl>
            ) : (
              <IdentifierButton name={table.name} table onInsert={onInsert} ready={ready} />
            )}
          </div>
          <p className="text-xs text-muted-foreground">Input step: {table.stepId}</p>
          {table.fields?.map((field) => (
            <div key={field.name} className="flex items-center justify-between gap-2">
              <IdentifierButton name={field.name} onInsert={onInsert} ready={ready} />
              <FieldTypeBadge type={field.type} />
              <InspectionCopyButton
                value={field.name}
                label={`Copy column name ${field.name}`}
                className="size-6 shrink-0 text-muted-foreground hover:text-foreground"
              />
            </div>
          ))}
          {!table.fields?.length && (
            <p className="text-xs text-muted-foreground">Schema available after preview.</p>
          )}
        </div>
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
  showRunButton = true,
  tables,
  inputMapping
}) {
  const discovery = useQuerySources(analytics);
  const renameAlias = (previous, next) => inputMapping.onRename(previous, next);
  const fieldsRef = useRef([]);
  fieldsRef.current = Array.isArray(discovery.data?.operation_metadata)
    ? discovery.data.operation_metadata.filter((field) => typeof field?.name === 'string')
    : [];
  const editorRef = useRef(null);
  const [editorReady, setEditorReady] = useState(false);
  const insertIdentifier = (name) => {
    const editor = editorRef.current;
    const selection = editor?.getSelection();
    if (!selection) return;
    editor.pushUndoStop();
    editor.executeEdits('insert-sql-identifier', [
      { range: selection, text: name, forceMoveMarkers: true }
    ]);
    editor.pushUndoStop();
    editor.focus();
  };
  const tablesRef = useRef(tables);
  tablesRef.current = tables;
  const runRef = useRef(null);
  runRef.current = () => {
    if (!running && value?.trim()) onRun?.();
  };

  const hasRun = Boolean(onRun);
  const handleMount = useCallback(
    (editor, monaco) => {
      editorRef.current = editor;
      setEditorReady(true);
      const completions = monaco.languages.registerCompletionItemProvider(
        'sql',
        createSqlCompletions(
          monaco,
          () => editor.getModel(),
          () => fieldsRef.current,
          () => tablesRef.current
        )
      );
      editor.onDidDispose(() => {
        completions.dispose();
        if (editorRef.current === editor) editorRef.current = null;
      });
      if (hasRun)
        editor.addAction({
          id: 'inspectr.runSqlQuery',
          label: 'Run query',
          keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
          run: () => runRef.current()
        });
    },
    [hasRun]
  );

  return (
    <div className={`flex flex-wrap gap-3 ${tables ? 'items-start' : 'items-stretch'}`}>
      <div className="flex min-w-0 flex-[2_1_360px] flex-col">
        <section
          className="flex flex-1 flex-col overflow-hidden rounded-lg border border-border"
          aria-label="SQL query editor"
        >
          <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-3 py-2 text-sm font-medium">
            <RiCodeSSlashLine className="size-4 text-primary" aria-hidden="true" />
            SQL
            {showRunButton && onRun && (
              <Button
                className="ml-auto"
                type="button"
                size="sm"
                aria-label="Run query"
                disabled={running || !value?.trim()}
                onClick={() => runRef.current()}
              >
                <RiPlayLine aria-hidden="true" />
                {running ? 'Running...' : 'Run'}
              </Button>
            )}
          </div>
          <div className="relative min-h-[240px] flex-1">
            <div className="absolute inset-0">
              <MonacoViewer
                profile="editor"
                height="100%"
                language="sql"
                value={value || ''}
                onChange={(next) => {
                  onChange(next ?? '');
                }}
                onMount={handleMount}
                loading={
                  <div className="p-4 text-sm text-muted-foreground">Loading SQL editor...</div>
                }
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
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-border bg-muted/30 px-3 py-2">
            {onRun && <span className="text-xs text-muted-foreground">Ctrl / Cmd + Enter</span>}
            {!onRun && <span className="text-xs text-muted-foreground">SQL transformation</span>}
          </div>
        </section>
        {inputMapping?.warning && (
          <p role="status" className="mt-2 text-sm text-amber-700 dark:text-amber-300">
            Review the SQL query for references to the previous alias {inputMapping.warning}.
          </p>
        )}
      </div>
      {tables ? (
        <InputTables
          tables={tables}
          onInsert={insertIdentifier}
          ready={editorReady}
          mapping={inputMapping}
          onRename={renameAlias}
        />
      ) : (
        <QuerySources
          analytics={analytics}
          discovery={discovery}
          onInsert={insertIdentifier}
          ready={editorReady}
        />
      )}
    </div>
  );
}
