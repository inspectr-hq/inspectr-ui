import React, { useId, useRef, useState } from 'react';
import { Button } from '../ui/button.jsx';
import { newId } from '../dashboards/builder/model.js';
import { Input } from '../ui/input.jsx';
import ConfigurationDialog from '../ui/configuration-dialog.jsx';

export default function SaveSnapshotDialog({
  client,
  source,
  parameters,
  filters,
  defaultName,
  onClose,
  onSaved
}) {
  const formId = useId();
  const [name, setName] = useState(defaultName || '');
  const [key, setKey] = useState(() => newId());
  const retrying = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const request = {
        name,
        source,
        parameters: parameters || {},
        filters,
        idempotency_key: key
      };
      let run = await client.analytics.createSnapshot(request);
      if (retrying.current && (run.status === 'failed' || run.status === 'cancelled')) {
        const nextKey = newId();
        setKey(nextKey);
        run = await client.analytics.createSnapshot({ ...request, idempotency_key: nextKey });
      }
      for (let attempt = 0; run.status === 'running' && attempt < 60; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        run = await client.analytics.getRun(run.id);
      }
      if (run.status === 'failed' || run.status === 'cancelled') {
        setKey(newId());
        throw new Error(run.error || 'Snapshot creation failed. Retry to start a new run.');
      }
      if (run.status !== 'succeeded' || !run.snapshot_id) {
        throw new Error(run.error || 'Snapshot is still running. Retry to check its status.');
      }
      onSaved(run.snapshot_id);
      onClose();
    } catch (failure) {
      retrying.current = true;
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfigurationDialog
      open
      title="Save snapshot"
      description="Save the current results as a fixed historical snapshot."
      size="compact"
      busy={busy}
      dismissible={!busy}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={busy}>
            {busy ? 'Saving…' : 'Save snapshot'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={save}>
        <label className="grid gap-1 text-sm">
          Snapshot name
          <Input
            required
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setKey(newId());
              retrying.current = false;
            }}
          />
        </label>
        {error && (
          <p role="alert" className="configuration-dialog-error mt-2">
            {error}
          </p>
        )}
      </form>
    </ConfigurationDialog>
  );
}
