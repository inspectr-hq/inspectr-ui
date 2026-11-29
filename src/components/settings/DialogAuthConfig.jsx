// src/components/settings/DialogAuthConfig.jsx
import ConfigurationDialog from '../ui/configuration-dialog.jsx';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Field, FieldLabel, FieldGroup } from '../ui/field';
import '../../styles/settings.css';
import React, { useState, useEffect, useId, useRef } from 'react';

export default function DialogAuthConfig({
  open,
  onClose,
  initialSecret = '',
  initialTtl = '',
  onSubmit
}) {
  const id = useId();
  const errorRef = useRef(null);
  const [secret, setSecret] = useState(initialSecret);
  const [ttl, setTtl] = useState(initialTtl);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  useEffect(() => {
    if (open) {
      setSecret(initialSecret);
      setTtl(initialTtl);
      setError(null);
      setLoading(false);
    }
  }, [open, initialSecret, initialTtl]);

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      await onSubmit(secret, ttl);
      onClose();
    } catch (err) {
      console.error('Authentication save error', err);
      setError(err.message || 'Failed to save');
      setLoading(false);
    }
  };

  return (
    <ConfigurationDialog
      open={open}
      title="Authentication Guard Settings"
      description="Configure the shared secret and token lifetime."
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
            {loading ? 'Saving…' : 'Save'}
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
              <FieldLabel htmlFor={`${id}-secret`}>Secret</FieldLabel>
              <Input
                id={`${id}-secret`}
                value={secret}
                onChange={(event) => {
                  setSecret(event.target.value);
                  setError(null);
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-ttl`}>TTL (hours, optional)</FieldLabel>
              <Input
                id={`${id}-ttl`}
                type="number"
                value={ttl}
                onChange={(event) => {
                  setTtl(event.target.value);
                  setError(null);
                }}
                placeholder="24"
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
