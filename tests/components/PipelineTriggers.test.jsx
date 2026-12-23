import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PipelineTriggers from '../../src/components/analytics/PipelineTriggers.jsx';

function Harness({ analytics }) {
  const [items, setItems] = useState([]);
  return (
    <PipelineTriggers
      analytics={analytics}
      pipelineId="p1"
      definitions={{ month: { type: 'month', default: 'last_calendar_month' } }}
      items={items}
      onChange={setItems}
      onOpenRun={() => {}}
    />
  );
}

describe('pipeline schedules', () => {
  it('shows the failed run reason without repeating the status', async () => {
    const items = [
      {
        id: 's1',
        name: 'Weekly report',
        enabled: true,
        frequency: 'weekly',
        weekday: 1,
        time: '06:00',
        timezone: 'UTC',
        last_at: '2026-12-21T06:00:00Z',
        last_run_id: 'r1',
        last_outcome: 'submitted'
      }
    ];
    const analytics = {
      listPipelineTriggers: async () => items,
      getRun: async () => ({ status: 'failed', error: 'Dataset unavailable' })
    };
    render(
      <PipelineTriggers
        analytics={analytics}
        pipelineId="p1"
        definitions={{}}
        items={items}
        onChange={() => {}}
        onOpenRun={() => {}}
      />
    );
    expect(await screen.findByText('Dataset unavailable')).toBeVisible();
    expect(screen.getByText('Failed')).toBeVisible();
    expect(screen.getByText('Last run')).toBeVisible();
    expect(screen.queryByText('The last scheduled run failed.')).toBeNull();
  });

  it('creates and pauses a schedule independently of the pipeline', async () => {
    let items = [];
    const analytics = {
      listPipelineTriggers: vi.fn(async () => items),
      createPipelineTrigger: vi.fn(async (_, request) => {
        items = [{ ...request, id: 's1', revision: 1, next_at: '2027-01-01T05:00:00Z' }];
      }),
      updatePipelineTrigger: vi.fn(async (_, id, revision, request) => {
        items = [{ ...items[0], ...request, revision: revision + 1 }];
      })
    };
    render(<Harness analytics={analytics} />);
    const add = await screen.findByRole('button', { name: 'Add schedule' });
    await waitFor(() => expect(add).toBeEnabled());
    fireEvent.click(add);
    fireEvent.change(screen.getByLabelText('Schedule name'), {
      target: { value: 'Monthly report' }
    });
    fireEvent.change(screen.getByLabelText('Timezone'), { target: { value: 'Europe/Brussels' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save schedule' }));
    expect(await screen.findByRole('heading', { name: 'Monthly report' })).toBeVisible();
    expect(analytics.createPipelineTrigger).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        frequency: 'monthly',
        timezone: 'Europe/Brussels',
        enabled: true
      })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(await screen.findByRole('button', { name: 'Resume' })).toBeVisible();
    expect(analytics.updatePipelineTrigger).toHaveBeenCalledWith(
      'p1',
      's1',
      1,
      expect.objectContaining({ enabled: false })
    );
  });

  it('keeps the editor open when saving fails', async () => {
    const analytics = {
      listPipelineTriggers: async () => [],
      createPipelineTrigger: async () => {
        throw new Error('Invalid schedule parameters');
      }
    };
    render(<Harness analytics={analytics} />);
    const add = await screen.findByRole('button', { name: 'Add schedule' });
    await waitFor(() => expect(add).toBeEnabled());
    fireEvent.click(add);
    expect(screen.getByRole('button', { name: 'Save schedule' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Schedule name'), { target: { value: '   ' } });
    expect(screen.getByRole('button', { name: 'Save schedule' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Schedule name'), { target: { value: 'Daily report' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save schedule' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid schedule parameters');
    expect(screen.getByLabelText('Schedule name')).toBeVisible();
  });
});
