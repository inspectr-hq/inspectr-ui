import { Textarea } from '../ui/textarea';
import React, { useId, useRef, useState } from 'react';
import { RiUpload2Line } from '@remixicon/react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Field, FieldGroup, FieldLabel, FieldDescription } from '../ui/field';
import mapLicenseError from '../../utils/mapLicenseError';

export default function LicenseKeyForm({ onSubmit, onCancel, onPending, upload = false }) {
  const id = useId();
  const field = useRef(null),
    fileInput = useRef(null),
    errorRef = useRef(null),
    pending = useRef(false);
  const [text, setText] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const changeBusy = (value) => {
    pending.current = value;
    setBusy(value);
    onPending?.(value);
  };
  const submit = async (e) => {
    e.preventDefault();
    if (pending.current) return;
    if (!text.trim()) {
      setError('Please enter a license key.');
      field.current?.focus();
      return;
    }
    setError('');
    changeBusy(true);
    try {
      await onSubmit(text.trim());
      setText('');
    } catch (err) {
      setError(mapLicenseError(err));
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      changeBusy(false);
    }
  };
  const readFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || pending.current) return;
    changeBusy(true);
    try {
      setText((await file.text()).trim());
      setError('');
    } catch {
      setError('Failed to read license file.');
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      e.target.value = '';
      changeBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="usage-license-form">
      <FieldGroup>
        <Field data-invalid={!!error || undefined}>
          <FieldLabel htmlFor={id}>License key</FieldLabel>
          {upload ? (
            <Textarea
              id={id}
              ref={field}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setError('');
              }}
              disabled={busy}
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-error` : `${id}-hint`}
              autoComplete="off"
              spellCheck={false}
              className="usage-key-textarea"
              placeholder="Paste your license key"
            />
          ) : (
            <Input
              id={id}
              ref={field}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setError('');
              }}
              disabled={busy}
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-error` : `${id}-hint`}
              autoComplete="off"
              spellCheck={false}
              placeholder="INSPECTR-..."
            />
          )}
          <FieldDescription id={`${id}-hint`}>
            {upload
              ? 'Paste the key or upload a .txt, .key or .license file.'
              : 'Enter a key to refresh the license details.'}
          </FieldDescription>
          {error && (
            <p
              id={`${id}-error`}
              ref={errorRef}
              tabIndex={-1}
              role="alert"
              className="configuration-dialog-error"
            >
              {error}
            </p>
          )}
        </Field>
        {upload && (
          <div>
            <input
              ref={fileInput}
              type="file"
              accept=".txt,.key,.license,application/octet-stream,text/plain,application/json"
              onChange={readFile}
              className="hidden"
              tabIndex={-1}
              disabled={busy}
              aria-label="License file"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => fileInput.current?.click()}
            >
              <RiUpload2Line data-icon="inline-start" />
              Upload key file
            </Button>
          </div>
        )}
      </FieldGroup>
      <div className="usage-license-actions">
        {onCancel && (
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? 'Applying…' : upload ? 'Apply license' : 'Refresh license'}
        </Button>
      </div>
    </form>
  );
}
