import React, { useEffect, useState } from 'react';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card.jsx';

export default function AnalyticsSnapshots({ client, selectedId, onSelect }) {
  const [items, setItems] = useState([]);
  const [manifest, setManifest] = useState(null);
  const [usage, setUsage] = useState([]);
  const [table, setTable] = useState('');
  const [sql, setSQL] = useState('');
  const [appliedSQL, setAppliedSQL] = useState('');
  const [result, setResult] = useState(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!client?.analytics) return undefined;
    let active = true;
    client.analytics
      .listSnapshots()
      .then((data) => {
        if (active) setItems(data);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [client, refresh]);

  useEffect(() => {
    setManifest(null);
    setResult(null);
    setUsage([]);
    setTable('');
    setSQL('');
    setAppliedSQL('');
    setOffset(0);
    setError('');
    if (!selectedId || !client?.analytics) return undefined;
    let active = true;
    Promise.all([
      client.analytics.getSnapshot(selectedId),
      client.analytics.snapshotUsage(selectedId)
    ])
      .then(([snapshot, references]) => {
        if (!active) return;
        setManifest(snapshot);
        setUsage(references || []);
        setTable(Object.keys(snapshot.tables)[0] || '');
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [client, selectedId]);

  useEffect(() => {
    if (!selectedId || !table) return undefined;
    let active = true;
    client.analytics
      .querySnapshot(selectedId, { table, offset, sql: appliedSQL, limit: 100 })
      .then((data) => {
        if (active) setResult(data);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [client, selectedId, table, offset, appliedSQL]);

  const query = async () => {
    setBusy(true);
    setError('');
    try {
      const data = await client.analytics.querySnapshot(selectedId, { table, sql, limit: 100 });
      setResult(data);
      setOffset(0);
      setAppliedSQL(sql);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!window.confirm('Delete this snapshot permanently?')) return;
    try {
      await client.analytics.deleteSnapshot(selectedId);
      onSelect(null);
      setRefresh((value) => value + 1);
    } catch (failure) {
      setError(failure.message);
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 overflow-auto p-6 text-foreground">
      <h1 className="text-2xl font-semibold">Snapshots</h1>
      {error && <p role="alert">{error}</p>}
      <div className="grid gap-5 md:grid-cols-[minmax(12rem,1fr)_minmax(0,3fr)]">
        <section className="space-y-2" aria-label="Saved snapshots">
          {!items.length && <p>No snapshots yet.</p>}
          {items.map((item) => (
            <Button
              key={item.id}
              variant={selectedId === item.id ? 'secondary' : 'outline'}
              className="w-full justify-start"
              onClick={() => onSelect(item.id)}
            >
              {item.name}
            </Button>
          ))}
        </section>
        {manifest && (
          <Card>
            <CardHeader>
              <CardTitle>{manifest.name}</CardTitle>
              <CardDescription>{new Date(manifest.created_at).toLocaleString()}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="grid gap-1 text-sm">
                Output table
                <select
                  value={table}
                  className="rounded border border-input bg-background p-2"
                  onChange={(event) => {
                    setTable(event.target.value);
                    setOffset(0);
                    setSQL('');
                    setAppliedSQL('');
                  }}
                >
                  {Object.keys(manifest.tables).map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                SQL over snapshot_data (optional)
                <Input value={sql} onChange={(event) => setSQL(event.target.value)} />
              </label>
              <Button variant="outline" disabled={busy} onClick={query}>
                Query table
              </Button>
              {result && (
                <div className="overflow-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr>
                        {result.result.fields.map((field) => (
                          <th key={field.name}>{field.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.result.rows.map((row, index) => (
                        <tr key={index}>
                          {row.map((value, i) => (
                            <td key={i} className="border-t border-border py-1">
                              {String(value ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {result.truncated && (
                    <Button variant="outline" onClick={() => setOffset(result.next_offset)}>
                      Next page
                    </Button>
                  )}
                </div>
              )}
              <section>
                <h3 className="font-semibold">Dashboard references</h3>
                {usage.length ? (
                  usage.map((item) => <p key={item.dashboard_id}>{item.name}</p>)
                ) : (
                  <p>None</p>
                )}
              </section>
              <details>
                <summary>Provenance and coverage</summary>
                <pre className="overflow-auto text-xs">
                  {JSON.stringify(
                    { provenance: manifest.provenance, tables: manifest.tables },
                    null,
                    2
                  )}
                </pre>
              </details>
              <Button variant="destructiveOutline" disabled={usage.length > 0} onClick={remove}>
                Delete snapshot
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
