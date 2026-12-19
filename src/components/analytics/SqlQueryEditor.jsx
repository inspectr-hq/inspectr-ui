import React, { useCallback, useRef } from 'react';
import { RiCodeSSlashLine, RiPlayLine } from '@remixicon/react';
import MonacoViewer from '../payload/MonacoViewer.jsx';
import { Button } from '../ui/button.jsx';

export default function SqlQueryEditor({ value, onChange, onRun, running = false }) {
  const runRef = useRef(null);
  runRef.current = () => {
    if (!running && value?.trim()) onRun();
  };

  const handleMount = useCallback((editor, monaco) => {
    editor.addAction({
      id: 'inspectr.runSqlQuery',
      label: 'Run query',
      keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
      run: () => runRef.current()
    });
  }, []);

  return (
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
        <Button
          className="ml-auto"
          type="button"
          disabled={running || !value?.trim()}
          onClick={() => runRef.current()}
        >
          <RiPlayLine aria-hidden="true" />
          {running ? 'Running...' : 'Run query'}
        </Button>
      </div>
    </section>
  );
}
