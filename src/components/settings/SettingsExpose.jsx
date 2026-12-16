import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useInspectr } from '../../context/InspectrContext';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Switch } from '../ui/switch';
import { Field, FieldLabel, FieldGroup } from '../ui/field';
import { SettingsSection, SettingsRows, SettingRow, SettingsUrl } from './SettingsSection.jsx';

export default function SettingsExpose() {
  const id = React.useId();
  const { client } = useInspectr();
  const channelRef = React.useRef(null);
  const errorRef = React.useRef(null);
  const feedbackRef = React.useRef(null);
  const [feedback, setFeedback] = useState('');
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    enabled: false,
    channel: '',
    channel_code: ''
  });

  useEffect(() => {
    if (error) errorRef.current?.focus();
    else if (feedback) feedbackRef.current?.focus();
  }, [error, feedback]);
  const edit = (patch) => {
    setFeedback('');
    setError('');
    setForm((previous) => ({ ...previous, ...patch }));
  };
  const loadSettings = useCallback(async () => {
    if (!client?.expose?.getExposeSettings) {
      setSettings(null);
      setLoading(false);
      return;
    }
    try {
      setError('');
      setLoading(true);
      const data = await client.expose.getExposeSettings();
      setSettings(data);
      setForm({
        enabled: Boolean(data?.enabled),
        channel: data?.channel || '',
        channel_code: data?.channel_code || ''
      });
    } catch (err) {
      console.error('Failed to load expose settings', err);
      setError(err.message || 'Failed to load expose settings');
      setSettings(null);
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async () => {
    if (!client?.expose?.putExposeSettings) return;
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const payload = {
        enabled: Boolean(form.enabled),
        channel: form.channel || undefined,
        channel_code: form.channel_code || undefined
      };
      const updated = await client.expose.putExposeSettings(payload);
      setSettings(updated);
      setForm({
        enabled: Boolean(updated?.enabled),
        channel: updated?.channel || '',
        channel_code: updated?.channel_code || ''
      });
      setFeedback('Expose settings saved.');
    } catch (err) {
      console.error('Failed to save expose settings', err);
      setError(err.message || 'Failed to save expose settings');
    } finally {
      setSaving(false);
    }
  };

  const persistedEnabled = Boolean(settings?.enabled);
  const isDirty = useMemo(() => {
    if (!settings) return false;
    return (
      Boolean(form.enabled) !== Boolean(settings?.enabled) ||
      form.channel !== (settings?.channel || '') ||
      form.channel_code !== (settings?.channel_code || '')
    );
  }, [form.channel, form.channel_code, form.enabled, settings]);
  const saveLabel =
    form.enabled !== persistedEnabled
      ? form.enabled
        ? 'Enable expose'
        : 'Disable expose'
      : 'Save changes';
  return (
    <SettingsSection
      title="Expose settings"
      description="Publish your proxy through an Inspectr channel and manage its credentials."
    >
      {loading && (
        <p role="status" className="settings-state">
          Loading expose settings…
        </p>
      )}
      {error && (
        <div className="settings-state">
          <p ref={errorRef} tabIndex={-1} role="alert" className="settings-error">
            {error}
          </p>
          {!settings && (
            <Button type="button" variant="outline" size="sm" onClick={loadSettings}>
              Retry
            </Button>
          )}
        </div>
      )}
      {!loading && settings && (
        <>
          <SettingsRows>
            <SettingRow label="Status">
              <Badge variant={persistedEnabled ? 'success' : 'secondary'}>
                {persistedEnabled ? 'Enabled' : 'Disabled'}
              </Badge>
            </SettingRow>
            <SettingRow label="Local URL">
              <SettingsUrl value={settings.local_url} label="local expose URL" />
            </SettingRow>
            <SettingRow label="Public URL">
              <SettingsUrl value={settings.public_url} label="public expose URL" />
            </SettingRow>
          </SettingsRows>
          <form
            className="settings-configuration-form"
            onSubmit={(event) => {
              event.preventDefault();
              handleSave();
            }}
          >
            <fieldset disabled={saving || !client?.expose?.putExposeSettings}>
              <legend>Channel configuration</legend>
              <FieldGroup>
                <div className="settings-form-toggle">
                  <div>
                    <h3>Enable expose</h3>
                    <p>Share the proxy through a public Inspectr channel.</p>
                  </div>
                  <Switch
                    aria-label="Toggle expose"
                    checked={form.enabled}
                    onCheckedChange={(value) => edit({ enabled: value })}
                  />
                </div>
                <div className="settings-form-columns">
                  <Field>
                    <FieldLabel htmlFor={`${id}-channel`}>Channel</FieldLabel>
                    <Input
                      ref={channelRef}
                      id={`${id}-channel`}
                      value={form.channel}
                      onChange={(event) => edit({ channel: event.target.value })}
                      placeholder="hello-world"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`${id}-code`}>Channel code</FieldLabel>
                    <Input
                      id={`${id}-code`}
                      value={form.channel_code}
                      onChange={(event) => edit({ channel_code: event.target.value })}
                      placeholder="12345ABC"
                    />
                  </Field>
                </div>
              </FieldGroup>
            </fieldset>
            <footer>
              {isDirty && <span className="settings-muted">Unsaved changes</span>}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setFeedback('');
                  setError('');
                  setForm({
                    enabled: persistedEnabled,
                    channel: settings.channel || '',
                    channel_code: settings.channel_code || ''
                  });
                  channelRef.current?.focus();
                }}
                disabled={saving || !isDirty}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant={
                  form.enabled !== persistedEnabled && !form.enabled ? 'destructive' : 'default'
                }
                size="sm"
                disabled={saving || !isDirty || !client?.expose?.putExposeSettings}
              >
                {saving ? 'Saving…' : saveLabel}
              </Button>
            </footer>
            {feedback && (
              <p ref={feedbackRef} tabIndex={-1} role="status" className="settings-feedback">
                {feedback}
              </p>
            )}
          </form>
        </>
      )}
      {!loading && !settings && !error && (
        <p className="settings-state">Expose settings are unavailable for this installation.</p>
      )}
    </SettingsSection>
  );
}
