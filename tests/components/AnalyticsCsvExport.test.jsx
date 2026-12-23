import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DatasetResultViewer from '../../src/components/analytics/DatasetResultViewer.jsx';
import AnalyticsSnapshots from '../../src/components/analytics/AnalyticsSnapshots.jsx';
import { downloadResultCsv } from '../../src/components/analytics/analyticsCsv.js';

vi.mock('../../src/components/analytics/analyticsCsv.js', async (importOriginal) => ({
  ...(await importOriginal()),
  downloadResultCsv: vi.fn()
}));

describe('analytics CSV export', () => {
  it('exports the full dataset query rather than the bounded preview', async () => {
    const fields = [{ name: 'requests', type: 'number' }];
    const analytics = {
      previewSaved: vi.fn().mockResolvedValue({ result: { fields, rows: [[1]] }, truncated: true }),
      query: vi.fn().mockResolvedValue({ fields, rows: [[1], [2]] })
    };
    render(
      <DatasetResultViewer
        dataset={{ id: 'd1', name: 'Usage', revision: 1, parameters: {} }}
        analytics={analytics}
        values="{}"
      />
    );
    await screen.findByText('1 rows shown · Preview limited');
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    await waitFor(() => expect(downloadResultCsv).toHaveBeenCalledWith('Usage', {
      fields, rows: [[1], [2]]
    }));
    expect(analytics.query).toHaveBeenCalledWith('d1', {});
  });

  it('exports all pages of the selected snapshot table', async () => {
    const fields = [{ name: 'requests', type: 'number' }];
    const snapshot = { id: 's1', name: 'Monthly', tables: { usage: { fields } } };
    const analytics = {
      listSnapshots: async () => [snapshot],
      getSnapshot: async () => snapshot,
      snapshotUsage: async () => [],
      querySnapshot: vi.fn().mockImplementation(async (_, { offset }) => ({
        result: { fields, rows: [[offset + 1]] },
        truncated: offset === 0,
        next_offset: 1
      }))
    };
    render(<AnalyticsSnapshots client={{ analytics }} selectedId="s1" onSelect={() => {}} />);
    const button = await screen.findByRole('button', { name: 'Export CSV' });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    await waitFor(() => expect(downloadResultCsv).toHaveBeenCalledWith('Monthly - usage', {
      fields, rows: [[1], [2]]
    }));
    expect(analytics.querySnapshot).toHaveBeenCalledWith('s1', {
      table: 'usage', sql: '', offset: 1, limit: 100
    });
  });
});
