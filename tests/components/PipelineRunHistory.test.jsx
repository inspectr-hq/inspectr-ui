import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PipelineRunHistory from '../../src/components/analytics/PipelineRunHistory.jsx';

describe('Pipeline run history', () => {
  it('displays scheduled run times in the schedule timezone', () => {
    const run = {
      id: 'scheduled-1',
      status: 'failed',
      context: { started_at: '2026-12-21T10:28:14Z' },
      origin: { type: 'schedule', name: 'Weekly', timezone: 'Europe/Brussels' }
    };
    render(<PipelineRunHistory runs={[run]} onToggle={() => {}} />);
    expect(screen.getByText(/21 Dec.*11:28:14.*Europe\/Brussels.*Schedule/)).toBeVisible();
  });

  it('shows timing, step tables and the published snapshot without repeating status', async () => {
    const run = {
      id: 'run-1',
      status: 'succeeded',
      snapshot_id: 's1',
      context: { started_at: '2026-12-21T10:28:14Z' },
      parameters: { month: '2026-11' },
      finished_at: '2026-12-21T10:28:14.142Z',
      trigger: 'Manual',
      definition: { pipeline: { steps: [{ id: 'usage', type: 'dataset' }] } },
      steps: [
        {
          id: 'usage',
          status: 'succeeded',
          started_at: '2026-12-21T10:28:14Z',
          finished_at: '2026-12-21T10:28:14.042Z',
          preview: {
            fields: [
              { name: 'path', type: 'string' },
              { name: 'requests', type: 'number' }
            ],
            rows: [
              ['/orders', 42],
              ['/users', 18]
            ]
          }
        }
      ]
    };
    const analytics = {
      getSnapshot: vi.fn().mockResolvedValue({
        name: 'Monthly snapshot',
        tables: { usage: { row_count: 2 } }
      })
    };
    render(
      <PipelineRunHistory
        runs={[run]}
        activeRun={run}
        expandedId={run.id}
        analytics={analytics}
        onToggle={() => {}}
      />
    );
    expect(screen.getByText(/21 Dec.*142ms.*Manual/)).toBeVisible();
    expect(screen.getByText('Step 1: usage')).toBeVisible();
    expect(screen.getByText('2 rows')).toBeVisible();
    expect(screen.getByText('42ms')).toBeVisible();
    fireEvent.click(screen.getByText('Run parameters and context'));
    expect(screen.getByRole('table', { name: 'Run parameters and context' })).toHaveTextContent(
      '2026-11'
    );
    expect(await screen.findByText('Monthly snapshot')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open snapshot' })).toHaveAttribute(
      'href',
      '#analytics/snapshots/s1'
    );
    fireEvent.click(screen.getByText('Preview rows'));
    expect(screen.getByRole('cell', { name: '/orders' })).toBeVisible();
  });

  it('does not link to a pruned or unavailable snapshot', async () => {
    const run = { id: 'run-pruned', status: 'succeeded', snapshot_id: 'gone' };
    const analytics = { getSnapshot: vi.fn().mockRejectedValue(new Error('Not found')) };
    render(
      <PipelineRunHistory
        runs={[run]}
        activeRun={run}
        expandedId={run.id}
        analytics={analytics}
        onToggle={() => {}}
      />
    );
    expect(await screen.findByText('Snapshot unavailable')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Open snapshot' })).not.toBeInTheDocument();
  });

  it('shows a failed step error once and toggles the run', () => {
    const run = {
      id: 'run-2',
      status: 'failed',
      error: 'No such column',
      steps: [{ id: 'totals', status: 'failed', error: 'No such column' }]
    };
    const toggle = vi.fn();
    render(
      <PipelineRunHistory runs={[run]} activeRun={run} expandedId={run.id} onToggle={toggle} />
    );
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByRole('alert')).toHaveTextContent('No such column');
    fireEvent.click(screen.getByRole('button', { name: /run-2/ }));
    expect(toggle).toHaveBeenCalledWith('run-2', true);
  });
});
