import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AnalyticsSnapshots from '../../src/components/analytics/AnalyticsSnapshots.jsx';
import SaveSnapshotDialog from '../../src/components/analytics/SaveSnapshotDialog.jsx';

describe('Snapshots', () => {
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
    fireEvent.change(screen.getByLabelText('SQL over snapshot_data (optional)'), {
      target: { value: 'SELECT sum(requests) FROM snapshot_data' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Query table' }));
    await waitFor(() =>
      expect(analytics.querySnapshot).toHaveBeenCalledWith('s1', {
        table: 'usage',
        sql: 'SELECT sum(requests) FROM snapshot_data',
        limit: 100
      })
    );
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
