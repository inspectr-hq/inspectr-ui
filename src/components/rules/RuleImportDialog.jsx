// src/components/rules/RuleImportDialog.jsx
import { Textarea } from '../ui/textarea';
import React, { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../ui/button';
import { FieldGroup, Field, FieldLabel, FieldDescription } from '../ui/field';
import { RiUploadLine } from '@remixicon/react';
import RuleDialog from './RuleDialog.jsx';
import { useInspectr } from '../../context/InspectrContext.jsx';

export default function RuleImportDialog({ open, onCancel, onImport, onImported }) {
  const { client, setToast } = useInspectr();
  const id = useId();
  const fileInput = useRef(null);
  const errorRef = useRef(null);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);
  const [overwrite, setOverwrite] = useState(false);

  useEffect(() => {
    if (!open) {
      setText('');
      setFile(null);
      setError('');
      setImporting(false);
      setOverwrite(false);
    }
  }, [open]);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  const handleFileChange = (e) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
    setError('');
  };

  const handleImport = async () => {
    if (!client?.rules?.importRules) return;
    if (!file && !text.trim()) {
      setError('Select a YAML file or paste YAML content.');
      return;
    }

    setImporting(true);
    setError('');

    try {
      let payload = text;
      if (file) {
        try {
          // Using Response(file) is more resilient than File.text() in some browsers
          payload = await new Response(file).text();
        } catch (e) {
          console.error('Failed to read file', e);
          setError('Could not read the selected file. Please reselect it or paste the YAML.');
          setImporting(false);
          return;
        }
      }
      const res = await client.rules.importRules(payload, { overwrite });

      // Try to surface a created/updated rule back to parent if they want to open the builder
      const rule = res?.rule || (Array.isArray(res?.rules) ? res.rules[0] : null);

      setToast?.({ type: 'success', message: 'Import completed' });

      if (onImported) {
        try {
          await onImported();
        } catch (e) {
          console.warn('Imported rules, but refreshing the list failed', e);
        }
      }

      if (rule && onImport) {
        onImport(rule);
      }

      onCancel?.();
    } catch (err) {
      console.error('Import failed', err);
      setError(err?.message || 'Failed to import rules');
    } finally {
      setImporting(false);
    }
  };

  return (
    <RuleDialog
      open={open}
      title="Import rules"
      description="Upload a YAML export or paste its contents."
      closeLabel="Close import dialog"
      onClose={onCancel}
      size="medium"
      busy={importing}
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={importing}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleImport}
            disabled={importing || !client?.rules?.importRules}
          >
            <RiUploadLine />
            {importing ? 'Importing…' : 'Import'}
          </Button>
        </>
      }
    >
      {error && (
        <p ref={errorRef} className="rules-validation" role="alert" tabIndex={-1}>
          {error}
        </p>
      )}
      <fieldset className="rule-import-fields" disabled={importing}>
        <legend className="sr-only">Import source</legend>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${id}-file`}>YAML file</FieldLabel>
            <input
              ref={fileInput}
              id={`${id}-file`}
              type="file"
              accept=".yaml,.yml,text/yaml,application/x-yaml,application/yaml"
              onChange={handleFileChange}
              onClick={(event) => {
                event.currentTarget.value = '';
              }}
            />
            {file && (
              <div className="rule-file-selection">
                <span>{file.name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setFile(null);
                    if (fileInput.current) fileInput.current.value = '';
                  }}
                >
                  Clear file
                </Button>
              </div>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-yaml`}>Or paste YAML</FieldLabel>
            <Textarea
              id={`${id}-yaml`}
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={8}
              spellCheck={false}
              placeholder={
                'name: Example rule\nevent: operation.received\nexpression:\n  op: and\n  args: []'
              }
              aria-describedby={file ? `${id}-source-help` : undefined}
            />
            {file && (
              <FieldDescription id={`${id}-source-help`}>
                The selected file takes precedence over pasted YAML. Clear the file to use the text.
              </FieldDescription>
            )}
          </Field>
          <label className="rule-active-field">
            <input
              type="checkbox"
              checked={overwrite}
              onChange={(event) => setOverwrite(event.target.checked)}
            />
            Overwrite existing rules
          </label>
        </FieldGroup>
      </fieldset>
    </RuleDialog>
  );
}
