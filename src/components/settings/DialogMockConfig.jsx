// src/components/settings/DialogMockConfig.jsx

import ConfigurationDialog from '../ui/configuration-dialog.jsx';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Field, FieldLabel, FieldGroup } from '../ui/field';
import '../../styles/settings.css';
import React, { useState, useEffect, useId, useRef } from 'react';

export default function DialogMockConfig({ open, onClose, initialUrl = '', onSubmit }) {
  const id = useId();
  const errorRef = useRef(null);
  const [url, setUrl] = useState(initialUrl);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // reset input whenever the dialog is opened
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  useEffect(() => {
    if (open) {
      setUrl(initialUrl);
      setError(null);
      setLoading(false);
    }
  }, [open, initialUrl]);

  // wrap submission to catch errors
  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      await onSubmit(url);
      onClose();
    } catch (err) {
      console.error('Mock launch error', err);
      setError(err.message || 'Failed to launch mock');
      setLoading(false);
    }
  };

  return (
    <ConfigurationDialog
      open={open}
      title="Set OpenAPI URL"
      description="Choose the OpenAPI specification used to generate mock responses."
      onClose={onClose}
      size="medium"
      busy={loading}
      dismissible={!loading}
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form={`${id}-form`} size="sm" disabled={loading}>
            {loading ? 'Saving…' : 'Launch Mock'}
          </Button>
        </>
      }
    >
      <form
        id={`${id}-form`}
        className="settings-dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
      >
        <fieldset disabled={loading}>
          <legend className="sr-only">Configuration</legend>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={`${id}-url`}>OpenAPI Spec URL</FieldLabel>
              <Input
                id={`${id}-url`}
                type="url"
                required
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  setError(null);
                }}
                placeholder="https://example.com/openapi.yaml"
                aria-invalid={Boolean(error)}
              />
            </Field>
          </FieldGroup>
        </fieldset>
        {error && (
          <p ref={errorRef} tabIndex={-1} role="alert" className="settings-error">
            {error}
          </p>
        )}
      </form>
    </ConfigurationDialog>
  );
}
