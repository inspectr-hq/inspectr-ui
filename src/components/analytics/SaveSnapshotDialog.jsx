import React, { useState } from 'react';
import { Button } from '../ui/button.jsx';
import { newId } from '../dashboards/builder/model.js';
import { Input } from '../ui/input.jsx';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '../ui/dialog.jsx';

export default function SaveSnapshotDialog({
  client,
  source,
  parameters,
  filters,
  defaultName,
  onClose,
  onSaved
}) {
  const [name, setName] = useState(defaultName || '');
  const [key, setKey] = useState(() => newId());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      let run = await client.analytics.createSnapshot({
        name,
        source,
        parameters: parameters || {},
        filters,
        idempotency_key: key
      });
      for (let attempt = 0; run.status === 'running' && attempt < 60; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        run = await client.analytics.getRun(run.id);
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
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle>Save snapshot</DialogTitle>
        <DialogDescription>
          Save the current results as a fixed historical snapshot.
        </DialogDescription>
        <form className="space-y-4" onSubmit={save}>
          <label className="grid gap-1 text-sm">
            Snapshot name
            <Input
              required
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setKey(newId());
              }}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Save snapshot'}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
