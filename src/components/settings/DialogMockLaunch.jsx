import React, { useEffect, useId, useState } from 'react';
import { useInspectr } from '../../context/InspectrContext';
import ConfigurationDialog from '../ui/configuration-dialog.jsx';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Field, FieldLabel } from '../ui/field';
import { InspectionCopyButton } from '../ui/inspection-details';
import '../../styles/settings.css';

const quoteArgument = (value) => `'${String(value).replaceAll("'", "'\\''")}'`;
export default function DialogMockLaunch() {
  const { client, setToast } = useInspectr();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [serviceMode, setServiceMode] = useState(null);
  useEffect(() => {
    const openapi = new URLSearchParams(window.location.search).get('openapi');
    if (!openapi) return;
    let active = true;
    setUrl(openapi);
    setOpen(true);
    setChecking(true);
    Promise.resolve()
      .then(() => client?.service?.getHealth?.())
      .then((info) => {
        if (active) setServiceMode(info?.mode || null);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to read service mode.');
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [client]);
  const close = () => {
    if (!loading) setOpen(false);
  };
  const submit = async () => {
    setLoading(true);
    setError('');
    try {
      await client.mock.launch(url);
      setToast?.({
        message: 'Mock launched',
        subMessage: 'Serving mock from OpenAPI spec',
        type: 'success'
      });
      setOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to launch mock');
    } finally {
      setLoading(false);
    }
  };
  const proxyMode = serviceMode === 'proxy';
  const command = `npx @inspectr/inspectr --mock-backend=${quoteArgument(url)}`;
  return (
    <ConfigurationDialog
      open={open}
      title="Configure Inspectr Mock"
      description="Serve mock responses generated from an OpenAPI specification."
      onClose={close}
      size="medium"
      busy={loading || checking}
      dismissible={!loading}
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={close} disabled={loading}>
            Cancel
          </Button>
          {!proxyMode && !checking && (
            <Button
              type="submit"
              form={`${id}-form`}
              size="sm"
              disabled={loading || !client?.mock?.launch}
            >
              {loading ? 'Loading…' : 'Confirm'}
            </Button>
          )}
        </>
      }
    >
      {checking ? (
        <p className="settings-state" role="status">
          Checking service mode…
        </p>
      ) : proxyMode ? (
        <div>
          <p className="settings-notice">
            Inspectr is currently running in proxy mode. Restart it with the following command to
            switch to mock mode.
          </p>
          <div className="settings-command">
            <pre>{command}</pre>
            <InspectionCopyButton value={command} label="Copy mock launch command" />
          </div>
        </div>
      ) : (
        <form
          id={`${id}-form`}
          className="settings-dialog-form"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <p className="settings-notice">
            This replaces the existing mock configuration or catch-mode settings.
          </p>
          <Field>
            <FieldLabel htmlFor={`${id}-url`}>OpenAPI Spec URL</FieldLabel>
            <Input
              id={`${id}-url`}
              type="url"
              required
              value={url}
              onChange={(event) => {
                setUrl(event.target.value);
                setError('');
              }}
              disabled={loading || !client?.mock?.launch}
              placeholder="https://example.com/openapi.yaml"
            />
          </Field>
          {error && (
            <p role="alert" className="settings-error">
              {error}
            </p>
          )}
        </form>
      )}
    </ConfigurationDialog>
  );
}
