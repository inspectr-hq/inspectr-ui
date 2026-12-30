import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AnalyticsSnapshots from '../../src/components/analytics/AnalyticsSnapshots.jsx';
import SaveSnapshotDialog from '../../src/components/analytics/SaveSnapshotDialog.jsx';

vi.mock('../../src/components/payload/MonacoViewer.jsx', () => ({
  default: ({ value, onChange, options }) => (
    <textarea
      aria-label={options.ariaLabel}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}));

describe('Snapshots', () => {
  it('ignores a pin response after switching snapshots', async () => {
    let finishPin;
    const pin = new Promise((resolve) => {
      finishPin = resolve;
    });
    const snapshots = {
      s1: { id: 's1', name: 'First snapshot', tables: {} },
      s2: { id: 's2', name: 'Second snapshot', tables: {} }
    };
    const analytics = {
      listSnapshots: async () => Object.values(snapshots),
      getSnapshot: async (id) => snapshots[id],
      snapshotUsage: async () => [],
      setSnapshotPinned: vi.fn(() => pin),
      deleteSnapshot: vi.fn()
    };
    const client = { analytics };
    const onSelect = vi.fn();
    const { rerender } = render(
      <AnalyticsSnapshots client={client} selectedId="s1" onSelect={onSelect} />
    );
    await screen.findByText('First snapshot');
    fireEvent.click(screen.getByRole('button', { name: 'Pin snapshot' }));
    rerender(<AnalyticsSnapshots client={client} selectedId="s2" onSelect={onSelect} />);
    await screen.findByText('Second snapshot');
    finishPin();
    await waitFor(() => expect(screen.queryByText('First snapshot')).not.toBeInTheDocument());
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'Delete snapshot' }));
    await waitFor(() => expect(analytics.deleteSnapshot).toHaveBeenCalledWith('s2'));
    confirm.mockRestore();
  });
  it('starts a new run after confirming that the previous snapshot run failed', async () => {
    const analytics = {
      createSnapshot: vi
        .fn()
        .mockResolvedValueOnce({ id: 'r1', status: 'failed', error: 'Query failed' })
        .mockResolvedValueOnce({ status: 'succeeded', snapshot_id: 's2' })
    };
    const onSaved = vi.fn();
    render(
      <SaveSnapshotDialog
        client={{ analytics }}
        source={{ kind: 'dataset', id: 'd1' }}
        defaultName="Usage"
        onClose={() => {}}
        onSaved={onSaved}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save snapshot' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Query failed');
    fireEvent.click(screen.getByRole('button', { name: 'Retry snapshot' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('s2'));
    const keys = analytics.createSnapshot.mock.calls.map(([request]) => request.idempotency_key);
    expect(keys[1]).not.toBe(keys[0]);
  });

  it('reuses the key when a network error leaves the outcome unknown', async () => {
    const analytics = {
      createSnapshot: vi
        .fn()
        .mockRejectedValueOnce(new Error('Connection lost'))
        .mockResolvedValueOnce({ status: 'succeeded', snapshot_id: 's1' })
    };
    const onSaved = vi.fn();
    render(
      <SaveSnapshotDialog
        client={{ analytics }}
        source={{ kind: 'dataset', id: 'd1' }}
        defaultName="Usage"
        onClose={() => {}}
        onSaved={onSaved}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save snapshot' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Connection lost');
    fireEvent.click(screen.getByRole('button', { name: 'Retry snapshot' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('s1'));
    expect(analytics.createSnapshot.mock.calls[1][0].idempotency_key).toBe(
      analytics.createSnapshot.mock.calls[0][0].idempotency_key
    );
  });

  it('starts a fresh run in the same retry when a lost response hid a failed run', async () => {
    const analytics = {
      createSnapshot: vi
        .fn()
        .mockRejectedValueOnce(new Error('HTTP error'))
        .mockResolvedValueOnce({ id: 'failed', status: 'failed', error: 'Query failed' })
        .mockResolvedValueOnce({ id: 'new', status: 'succeeded', snapshot_id: 's2' })
    };
    const onSaved = vi.fn();
    render(
      <SaveSnapshotDialog
        client={{ analytics }}
        source={{ kind: 'dataset', id: 'd1' }}
        defaultName="Usage"
        onClose={() => {}}
        onSaved={onSaved}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save snapshot' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('HTTP error');
    fireEvent.click(screen.getByRole('button', { name: 'Retry snapshot' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('s2'));
    const keys = analytics.createSnapshot.mock.calls.map(([request]) => request.idempotency_key);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[1]);
  });
  it('checks a known run after a polling error and rotates its key after failure', async () => {
    const analytics = {
      createSnapshot: vi
        .fn()
        .mockResolvedValueOnce({ id: 'r1', status: 'queued' })
        .mockResolvedValueOnce({ status: 'succeeded', snapshot_id: 's2' }),
      getRun: vi
        .fn()
        .mockRejectedValueOnce(new Error('Connection lost'))
        .mockResolvedValueOnce({ id: 'r1', status: 'failed', error: 'Query failed' })
    };
    const onSaved = vi.fn();
    render(
      <SaveSnapshotDialog
        client={{ analytics }}
        source={{ kind: 'dataset', id: 'd1' }}
        defaultName="Usage"
        onClose={() => {}}
        onSaved={onSaved}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save snapshot' }));
    expect(await screen.findByRole('alert', {}, { timeout: 3000 })).toHaveTextContent(
      'Connection lost'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save snapshot' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('s2'));
    expect(analytics.createSnapshot.mock.calls[1][0].idempotency_key).not.toBe(
      analytics.createSnapshot.mock.calls[0][0].idempotency_key
    );
  });
  it('browses a fixed output and queries it', async () => {
    const snapshot = {
      id: 's1',
      name: 'Monthly usage',
      created_at: '2026-12-01T00:00:00Z',
      tables: { usage: { fields: [{ name: 'requests', type: 'number' }] } },
      provenance: {}
    };
    const analytics = {
      listSnapshots: async () => [snapshot],
      getSnapshot: async () => snapshot,
      snapshotUsage: async () => [],
      querySnapshot: vi.fn().mockResolvedValue({
        result: { fields: snapshot.tables.usage.fields, rows: [[42]] },
        truncated: false
      })
    };
    render(<AnalyticsSnapshots client={{ analytics }} selectedId="s1" onSelect={() => {}} />);
    await screen.findByText('42');
    const schema = within(screen.getByRole('table', { name: 'Table schema fields' }));
    expect(schema.getByRole('columnheader', { name: 'Field' })).toBeVisible();
    expect(
      schema
        .getByRole('cell', { name: 'number' })
        .querySelector('[data-slot="badge"][data-variant="outline"]')
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'View table metadata' }));
    expect(screen.getByRole('table', { name: 'Table metadata' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Query', exact: true }));
    fireEvent.change(screen.getByRole('textbox', { name: 'SQL query' }), {
      target: { value: 'SELECT sum(requests) FROM snapshot_data' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Run query' }));
    await waitFor(() =>
      expect(analytics.querySnapshot).toHaveBeenCalledWith('s1', {
        table: 'usage',
        sql: 'SELECT sum(requests) FROM snapshot_data',
        offset: 0,
        limit: 100
      })
    );
  });

  it('switches outputs, pages results and protects referenced snapshots', async () => {
    const snapshot = {
      id: 's1',
      name: 'Monthly usage',
      created_at: '2026-12-01T00:00:00Z',
      tables: {
        usage: {
          fields: [{ name: 'requests', type: 'number' }],
          row_count: 101,
          coverage: 'partial'
        },
        errors: { fields: [{ name: 'errors', type: 'number' }], row_count: 1, coverage: 'complete' }
      },
      provenance: { source_kind: 'dataset' }
    };
    const analytics = {
      listSnapshots: async () => [snapshot],
      getSnapshot: async () => snapshot,
      snapshotUsage: async () => [{ dashboard_id: 'd1', name: 'Overview dashboard' }],
      querySnapshot: vi.fn().mockImplementation(async (_, { table, offset }) => ({
        result: { fields: snapshot.tables[table].fields, rows: [[offset || 42]] },
        truncated: table === 'usage' && offset === 0,
        next_offset: 100
      }))
    };
    render(<AnalyticsSnapshots client={{ analytics }} selectedId="s1" onSelect={() => {}} />);
    await screen.findByText('42');
    const references = within(screen.getByRole('complementary', { name: 'Snapshot details' }));
    expect(references.getByRole('link', { name: 'Overview dashboard' }).getAttribute('href')).toBe(
      '#dashboards/d1'
    );
    expect(screen.getByRole('button', { name: 'Delete snapshot' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'View full data origin' }));
    const provenance = within(screen.getByRole('table', { name: 'Snapshot data origin' }));
    expect(provenance.getByRole('cell', { name: 'source_kind' })).toBeVisible();
    expect(provenance.getByRole('cell', { name: 'dataset' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await screen.findByText('100');
    fireEvent.click(screen.getByRole('button', { name: /errors/ }));
    await waitFor(() =>
      expect(analytics.querySnapshot).toHaveBeenLastCalledWith('s1', {
        table: 'errors',
        offset: 0,
        sql: '',
        limit: 100
      })
    );
    expect(await screen.findByText('Complete')).toBeTruthy();
  });

  it('uses an idempotency key when saving', async () => {
    const analytics = {
      createSnapshot: vi.fn().mockResolvedValue({ status: 'succeeded', snapshot_id: 's1' })
    };
    const onSaved = vi.fn();
    render(
      <SaveSnapshotDialog
        client={{ analytics }}
        source={{ kind: 'dataset', id: 'd1' }}
        defaultName="Usage"
        onClose={() => {}}
        onSaved={onSaved}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save snapshot' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('s1'));
    expect(analytics.createSnapshot.mock.calls[0][0].idempotency_key).toBeTruthy();
  });
});
