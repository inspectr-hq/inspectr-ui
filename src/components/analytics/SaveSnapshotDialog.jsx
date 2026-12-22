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
  const pendingRun = useRef(null);
  const uncertainRequest = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [retrying, setRetrying] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      let requestKey = key;
      let run;
      if (pendingRun.current) {
        run = await client.analytics.getRun(pendingRun.current);
        if (run.status === 'failed' || run.status === 'cancelled') {
          pendingRun.current = null;
          requestKey = newId();
          setKey(requestKey);
          run = null;
        }
      }
      const request = {
        name,
        source,
        parameters: parameters || {},
        filters,
        idempotency_key: requestKey
      };
      if (!run) {
        const wasUncertain = uncertainRequest.current;
        try {
          run = await client.analytics.createSnapshot(request);
        } catch (failure) {
          uncertainRequest.current = true;
          setRetrying(true);
          throw failure;
        }
        uncertainRequest.current = false;
        // A lost response can hide a failed run. Retry it once with a fresh key
        // after confirming failure, while preserving the key for unknown outcomes.
        if (wasUncertain && ['failed', 'cancelled'].includes(run.status)) {
          const nextKey = newId();
          setKey(nextKey);
          pendingRun.current = null;
          try {
            run = await client.analytics.createSnapshot({ ...request, idempotency_key: nextKey });
          } catch (failure) {
            uncertainRequest.current = true;
            throw failure;
          }
        }
      }
      pendingRun.current = run.id || null;
      for (
        let attempt = 0;
        ['queued', 'running'].includes(run.status) && attempt < 60;
        attempt += 1
      ) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        run = await client.analytics.getRun(run.id);
      }
      if (run.status === 'failed' || run.status === 'cancelled') {
        pendingRun.current = null;
        setKey(newId());
        setRetrying(true);
        throw new Error(run.error || 'Snapshot creation failed. Retry to start a new run.');
      }
      if (run.status !== 'succeeded' || !run.snapshot_id) {
        throw new Error(run.error || 'Snapshot is still running. Retry to check its status.');
      }
      onSaved(run.snapshot_id);
      onClose();
    } catch (failure) {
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
            {busy ? 'Saving…' : retrying ? 'Retry snapshot' : 'Save snapshot'}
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
              setRetrying(false);
              uncertainRequest.current = false;
              pendingRun.current = null;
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
