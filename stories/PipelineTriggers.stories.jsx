import React, { useState } from 'react';
import PipelineTriggers from '../src/components/analytics/PipelineTriggers.jsx';

const scheduled = {
  id: 'monthly',
  pipeline_id: 'usage',
  revision: 1,
  name: 'Monthly API usage',
  enabled: true,
  frequency: 'monthly',
  time: '06:00',
  timezone: 'Europe/Brussels',
  day: 1,
  weekday: 1,
  parameters: { month: 'last_calendar_month' },
  snapshot_name: 'Usage {month}',
  keep_latest: 12,
  next_at: '2027-01-01T05:00:00Z',
  upcoming: ['2027-01-01T05:00:00Z', '2027-02-01T05:00:00Z', '2027-03-01T05:00:00Z'],
  last_at: '2026-12-01T05:00:00Z',
  last_run_id: 'run-1',
  last_outcome: 'submitted'
};

const weekly = {
  ...scheduled,
  id: 'weekly',
  name: 'Weekly error review',
  frequency: 'weekly',
  weekday: 1,
  time: '09:30',
  next_at: '2027-01-04T08:30:00Z',
  upcoming: ['2027-01-04T08:30:00Z', '2027-01-11T08:30:00Z', '2027-01-18T08:30:00Z'],
  last_run_id: 'run-failed',
  last_at: '2026-12-21T08:30:00Z',
  parameters: {}
};

const paused = {
  ...weekly,
  id: 'paused',
  name: 'Daily traffic summary',
  frequency: 'daily',
  enabled: false,
  last_run_id: undefined,
  last_at: undefined,
  last_outcome: undefined
};

function TriggerExample({ state = 'scheduled' }) {
  const [items, setItems] = useState(
    state === 'empty' ? [] : state === 'plan-paused' ? [{ ...scheduled, paused_by_plan: true }] : state === 'overview' ? [scheduled, weekly, paused] : [scheduled]
  );
  const [analytics] = useState(() => {
    let records = items;
    return {
      listPipelineTriggers: async () => [...records],
      previewPipelineTrigger: async () => scheduled.upcoming,
      getRun: async (id) => ({
        id,
        status: id === 'run-failed' ? 'failed' : 'succeeded',
        ...(id === 'run-failed' ? { error: 'Dataset HTTP errors could not be loaded.' } : {})
      }),
      createPipelineTrigger: async (_, request) => {
        records = [...records, { ...scheduled, ...request, id: 'new-' + records.length }];
      },
      updatePipelineTrigger: async (_, id, revision, request) => {
        records = records.map((item) =>
          item.id === id ? { ...item, ...request, revision: revision + 1 } : item
        );
      },
      deletePipelineTrigger: async (_, id) => {
        records = records.filter((item) => item.id !== id);
      }
    };
  });
  return (
    <div className="mx-auto max-w-6xl p-6">
      <PipelineTriggers
        analytics={analytics}
        pipelineId="usage"
        definitions={{ month: { type: 'month', default: 'last_calendar_month' } }}
        items={items}
        onChange={setItems}
        onOpenRun={() => {}}
      />
    </div>
  );
}

export default { title: 'Analytics/Pipeline triggers', component: TriggerExample };
export const Scheduled = {};
export const Overview = { args: { state: 'overview' } };
export const Empty = { args: { state: 'empty' } };

export const PausedByPlan = { args: { state: "plan-paused" } };
