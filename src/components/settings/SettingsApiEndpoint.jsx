import React, { useId, useState } from 'react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Field, FieldLabel } from '../ui/field';
import { useInspectr } from '../../context/InspectrContext';
import { SettingsSection } from './SettingsSection.jsx';

export default function SettingsApiEndpoint() {
  const { apiEndpoint, setApiEndpoint, client } = useInspectr();
  const id = useId();
  const [localEndpoint, setLocalEndpoint] = useState(apiEndpoint || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const handleSaveEndpoint = async (event) => {
    event.preventDefault();
    const cleaned = localEndpoint.trim().replace(/\/+$/, '');
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      setApiEndpoint(cleaned);
      client.configure({ apiEndpoint: cleaned });
      await client.service.getHealth();
      setSaved(true);
    } catch (err) {
      setError(err.message || 'Connection failed');
    } finally {
      setSaving(false);
    }
  };
  return (
    <SettingsSection title="API Endpoint" description="Set the base URL for the Inspectr API.">
      <form onSubmit={handleSaveEndpoint} className="settings-endpoint-form">
        <Field>
          <FieldLabel className="sr-only" htmlFor={id}>
            API endpoint
          </FieldLabel>
          <Input
            id={id}
            type="url"
            required
            value={localEndpoint}
            placeholder="https://localhost:4004/api"
            onChange={(event) => {
              setLocalEndpoint(event.target.value);
              setSaved(false);
              setError('');
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            disabled={saving}
          />
        </Field>
        <Button type="submit" size="sm" disabled={saving || !client?.service || !setApiEndpoint}>
          {saving ? 'Checking…' : 'Save API Endpoint'}
        </Button>
      </form>
      {error && (
        <p id={`${id}-error`} role="alert" className="settings-error">
          Cannot connect to {localEndpoint}. {error}
        </p>
      )}
      {saved && (
        <p className="settings-feedback" role="status">
          Endpoint saved and reachable.
        </p>
      )}
    </SettingsSection>
  );
}
