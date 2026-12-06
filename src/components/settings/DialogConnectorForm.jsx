// src/components/settings/DialogConnectorForm.jsx
import { Textarea } from '../ui/textarea';
import ConfigurationDialog from '../ui/configuration-dialog.jsx';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Field, FieldLabel, FieldGroup } from '../ui/field';
import '../../styles/settings.css';
import React, { useEffect, useMemo, useState, useId, useRef } from 'react';

const defaultFormState = {
  name: '',
  server_url: '',
  description: '',
  enabled: true,
  headers: {}
};

const headersToPairs = (headers = {}) => {
  if (!headers || typeof headers !== 'object') return [{ key: '', value: '' }];
  const entries = Object.entries(headers);
  if (entries.length === 0) return [{ key: '', value: '' }];
  return entries.map(([key, value]) => ({ key, value: String(value ?? '') }));
};

const pairsToHeaders = (pairs) => {
  return pairs.reduce((acc, { key, value }) => {
    const trimmedKey = key.trim();
    if (trimmedKey) {
      acc[trimmedKey] = value ?? '';
    }
    return acc;
  }, {});
};

const extractAuthFromHeaders = (headers = {}) => {
  const entries = Object.entries(headers || {});
  if (entries.length === 0) {
    return {
      authName: 'Authorization',
      authToken: '',
      restHeaders: {}
    };
  }

  const lowered = entries.map(([key, value]) => [key, value, key.toLowerCase()]);
  let authEntry = lowered.find(([, , lowerKey]) => lowerKey === 'authorization');
  if (!authEntry) {
    authEntry = lowered.find(
      ([, value]) => typeof value === 'string' && /^\s*Bearer\s+/i.test(value)
    );
  }

  if (!authEntry) {
    return {
      authName: 'Authorization',
      authToken: '',
      restHeaders: headers
    };
  }

  const [key, value] = authEntry;
  const token =
    typeof value === 'string' ? value.replace(/^\s*Bearer\s+/i, '') : String(value ?? '');
  const restHeaders = entries
    .filter(([entryKey]) => entryKey !== key)
    .reduce((acc, [entryKey, entryValue]) => {
      acc[entryKey] = entryValue;
      return acc;
    }, {});

  return {
    authName: key,
    authToken: token,
    restHeaders
  };
};

export default function DialogConnectorForm({
  open,
  mode = 'create',
  initialData = defaultFormState,
  onClose,
  onSubmit
}) {
  const id = useId();
  const errorRef = useRef(null);
  const [name, setName] = useState(initialData.name || '');
  const [serverUrl, setServerUrl] = useState(initialData.server_url || '');
  const [description, setDescription] = useState(initialData.description || '');
  const [enabled, setEnabled] = useState(
    typeof initialData.enabled === 'boolean' ? initialData.enabled : true
  );
  const [headerPairs, setHeaderPairs] = useState(headersToPairs(initialData.headers));
  const [authHeaderName, setAuthHeaderName] = useState('Authorization');
  const [authBearerToken, setAuthBearerToken] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  useEffect(() => {
    if (open) {
      setName(initialData.name || '');
      setServerUrl(initialData.server_url || '');
      setDescription(initialData.description || '');
      setEnabled(typeof initialData.enabled === 'boolean' ? initialData.enabled : true);
      const { authName, authToken, restHeaders } = extractAuthFromHeaders(initialData.headers);
      setAuthHeaderName(authName || 'Authorization');
      setAuthBearerToken(authToken || '');
      setHeaderPairs(headersToPairs(restHeaders));
      const hasAdditionalHeaders = Object.keys(restHeaders || {}).length > 0;
      setShowAdvanced(Boolean(authToken) || hasAdditionalHeaders);
      setError(null);
      setSaving(false);
    }
  }, [open, initialData]);

  const isDisabled = useMemo(() => {
    return saving || !name.trim() || !serverUrl.trim();
  }, [saving, name, serverUrl]);

  const updateHeaderPair = (index, field, value) => {
    setHeaderPairs((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const addHeaderPair = () => {
    setHeaderPairs((prev) => [...prev, { key: '', value: '' }]);
  };

  const removeHeaderPair = (index) => {
    setHeaderPairs((prev) => {
      if (prev.length === 1) return [{ key: '', value: '' }];
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const handleSubmit = async () => {
    if (isDisabled) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        server_url: serverUrl.trim(),
        description: description.trim(),
        enabled: Boolean(enabled)
      };
      const headers = pairsToHeaders(headerPairs);
      const trimmedAuthName = authHeaderName.trim();
      const trimmedToken = authBearerToken.trim();
      if (trimmedAuthName && trimmedToken) {
        headers[trimmedAuthName] = /^Bearer\s+/i.test(trimmedToken)
          ? trimmedToken
          : `Bearer ${trimmedToken}`;
      }
      payload.headers = headers;
      await onSubmit(payload);
      onClose();
    } catch (err) {
      console.error('Connector save error', err);
      setError(err?.message || 'Failed to save connector');
      setSaving(false);
    }
  };

  const handleToggleAdvanced = () => setShowAdvanced((prev) => !prev);

  return (
    <ConfigurationDialog
      open={open}
      title={mode === 'edit' ? 'Edit Connector' : 'Create Connector'}
      description="Configure an outbound destination for Inspectr events."
      onClose={onClose}
      size="medium"
      busy={saving}
      dismissible={!saving}
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={`${id}-form`} size="sm" disabled={isDisabled}>
            {saving ? 'Saving…' : mode === 'edit' ? 'Save changes' : 'Create connector'}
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
        <fieldset disabled={saving}>
          <legend className="sr-only">Connector configuration</legend>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
              <Input
                id={`${id}-name`}
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-url`}>Server URL</FieldLabel>
              <Input
                id={`${id}-url`}
                required
                type="url"
                value={serverUrl}
                onChange={(event) => setServerUrl(event.target.value)}
                placeholder="https://service.example.com/events"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-description`}>Description</FieldLabel>
              <Textarea
                id={`${id}-description`}
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </Field>
            <label className="settings-checkbox">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(event) => setEnabled(event.target.checked)}
              />
              Enabled
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={showAdvanced}
              aria-controls={`${id}-advanced`}
              onClick={handleToggleAdvanced}
            >
              Configure authentication &amp; headers
            </Button>
            {showAdvanced && (
              <div id={`${id}-advanced`} className="settings-advanced">
                <h3>API Token Authentication</h3>
                <div className="settings-form-columns">
                  <Field>
                    <FieldLabel htmlFor={`${id}-auth-name`}>Header Name</FieldLabel>
                    <Input
                      id={`${id}-auth-name`}
                      value={authHeaderName}
                      onChange={(event) => setAuthHeaderName(event.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`${id}-token`}>Bearer Token</FieldLabel>
                    <Input
                      id={`${id}-token`}
                      value={authBearerToken}
                      onChange={(event) => setAuthBearerToken(event.target.value)}
                    />
                  </Field>
                </div>
                <div className="settings-form-heading">
                  <h3>Additional Headers</h3>
                  <Button type="button" variant="ghost" size="sm" onClick={addHeaderPair}>
                    Add header
                  </Button>
                </div>
                {headerPairs.map((pair, index) => (
                  <div key={index} className="settings-header-pair">
                    <Input
                      aria-label={`Header name ${index + 1}`}
                      placeholder="Header name"
                      value={pair.key}
                      onChange={(event) => updateHeaderPair(index, 'key', event.target.value)}
                    />
                    <Input
                      aria-label={`Header value ${index + 1}`}
                      placeholder="Header value"
                      value={pair.value}
                      onChange={(event) => updateHeaderPair(index, 'value', event.target.value)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove header ${index + 1}`}
                      onClick={() => removeHeaderPair(index)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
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
