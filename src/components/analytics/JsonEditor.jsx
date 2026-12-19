import React, { useState } from 'react';
import { RiCodeSSlashLine } from '@remixicon/react';
import MonacoViewer from '../payload/MonacoViewer.jsx';
import { CodeBlockCopyButton } from '../ui/code-block.jsx';
import { Button } from '../ui/button.jsx';

export default function JsonEditor({
  value,
  onChange,
  label,
  height,
  requireObject = false,
  validate = isJsonObject
}) {
  const lines = Math.max(1, (value || '').split('\n').length);
  const editorHeight = height || `${Math.min(260, Math.max(76, lines * 20 + 24))}px`;
  return (
    <section className="overflow-hidden rounded-lg border border-border" aria-label={label}>
      <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-3 py-2 text-sm font-medium">
        <RiCodeSSlashLine className="size-4 text-primary" aria-hidden="true" />
        {label}
        <span className="ml-auto rounded bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
          JSON
        </span>
        <CodeBlockCopyButton value={value || ''} label={'Copy ' + label} />
      </div>
      <MonacoViewer
        profile="editor"
        height={editorHeight}
        language="json"
        value={value || ''}
        onChange={(next) => onChange(next ?? '')}
        loading={<div className="p-4 text-sm text-muted-foreground">Loading JSON editor...</div>}
        options={{
          ariaLabel: label,
          readOnly: false,
          automaticLayout: true,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          lineNumbers: 'on',
          wordWrap: 'on',
          tabSize: 2,
          lineHeight: 20,
          renderLineHighlight: 'none',
          padding: { top: 10, bottom: 10 },
          formatOnPaste: true
        }}
      />
      {requireObject && !validate(value) && (
        <p role="alert" className="border-t border-border px-3 py-2 text-sm text-destructive">
          Enter a valid JSON object with the expected fields.
        </p>
      )}
    </section>
  );
}

export function isJsonObject(value) {
  try {
    const parsed = JSON.parse(value || '{}');
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed);
  } catch {
    return false;
  }
}

export function isParameterDefinitions(value) {
  if (!isJsonObject(value)) return false;
  return Object.values(JSON.parse(value || '{}')).every(
    (definition) =>
      definition !== null && typeof definition === 'object' && !Array.isArray(definition)
  );
}

export function JsonModeButton({ mode, onChange, value, label, validate = isJsonObject }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={mode === 'json' && !validate(value)}
      aria-label={`Edit ${label} as ${mode === 'json' ? 'form' : 'JSON'}`}
      onClick={() => onChange(mode === 'json' ? 'form' : 'json')}
    >
      <RiCodeSSlashLine aria-hidden="true" />
      {mode === 'json' ? 'Form' : 'JSON'}
    </Button>
  );
}

export function JsonEditorDetails({ summary, ...props }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="space-y-2 text-sm" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer font-medium text-muted-foreground">{summary}</summary>
      {open && <JsonEditor {...props} />}
    </details>
  );
}
