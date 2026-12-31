import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import AnalyticsWorkflowGuide from '../../src/components/analytics/AnalyticsWorkflowGuide.jsx';
import {
  createMonthlyUsageExample,
  newMonthlyUsageExample
} from '../../src/components/analytics/monthlyUsageExample.js';

it('navigates through the monthly usage workflow', async () => {
  const navigate = vi.fn();
  render(<AnalyticsWorkflowGuide onNavigate={navigate} />);
  const user = userEvent.setup();
  for (const [label, section] of [
    ['Open datasets', 'datasets'],
    ['Open pipelines', 'pipelines'],
    ['Open snapshots', 'snapshots'],
    ['Open dashboards', 'dashboards']
  ]) {
    await user.click(screen.getByRole('button', { name: label }));
    expect(navigate).toHaveBeenLastCalledWith(section);
  }
});

it('creates the example and opens the resulting resources', async () => {
  const navigate = vi.fn();
  const client = {
    analytics: {
      create: vi.fn().mockResolvedValue({ id: 'dataset' }),
      createPipeline: vi.fn().mockResolvedValue({ id: 'pipeline' }),
      runPipeline: vi
        .fn()
        .mockResolvedValue({ id: 'run', status: 'succeeded', snapshot_id: 'snapshot' })
    },
    dashboards: { create: vi.fn().mockResolvedValue({ id: 'dashboard' }) }
  };
  render(<AnalyticsWorkflowGuide client={client} onNavigate={navigate} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Create example' }));
  expect(await screen.findByText('Example created successfully.')).toBeVisible();
  expect(client.analytics.createPipeline.mock.calls[0][0].steps[0].dataset_id).toBe('dataset');
  const pipeline = client.analytics.createPipeline.mock.calls[0][0];
  expect(pipeline.steps[0].parameters).toEqual({ month: '$params.month', month_offset: 0 });
  expect(pipeline.steps[1].parameters).toEqual({ month: '$params.month', month_offset: -1 });
  expect(pipeline.outputs.map((output) => output.name)).toEqual([
    'endpoints',
    'previous_endpoints',
    'comparison'
  ]);
  expect(
    client.dashboards.create.mock.calls[0][0].datasets.frozen.source.parameters.snapshot_id
  ).toBe('snapshot');
  expect(client.dashboards.create.mock.calls[0][0].datasets.frozen.source.parameters.output).toBe(
    'comparison'
  );
  await user.click(screen.getByRole('button', { name: 'Open dashboard' }));
  expect(navigate).toHaveBeenLastCalledWith('dashboards', 'dashboard');
});

it('resumes after a failure without recreating completed resources', async () => {
  const client = {
    analytics: {
      create: vi.fn().mockResolvedValue({ id: 'dataset' }),
      createPipeline: vi
        .fn()
        .mockRejectedValueOnce(new Error('Unavailable'))
        .mockResolvedValue({ id: 'pipeline' }),
      runPipeline: vi
        .fn()
        .mockResolvedValue({ id: 'run', status: 'succeeded', snapshot_id: 'snapshot' })
    },
    dashboards: { create: vi.fn().mockResolvedValue({ id: 'dashboard' }) }
  };
  render(<AnalyticsWorkflowGuide client={client} onNavigate={() => {}} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Create example' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Unavailable');
  await user.click(screen.getByRole('button', { name: 'Resume example creation' }));
  expect(await screen.findByText('Example created successfully.')).toBeVisible();
  expect(client.analytics.create).toHaveBeenCalledTimes(1);
});

it('starts a new run after interruption without recreating the dataset or pipeline', async () => {
  const client = {
    analytics: {
      create: vi.fn().mockResolvedValue({ id: 'dataset' }),
      createPipeline: vi.fn().mockResolvedValue({ id: 'pipeline' }),
      runPipeline: vi
        .fn()
        .mockResolvedValueOnce({ id: 'old-run', status: 'running' })
        .mockResolvedValueOnce({ id: 'new-run', status: 'succeeded', snapshot_id: 'snapshot' }),
      getRun: vi.fn().mockResolvedValue({ id: 'old-run', status: 'interrupted' })
    },
    dashboards: { create: vi.fn().mockResolvedValue({ id: 'dashboard' }) }
  };
  let progress = newMonthlyUsageExample();
  const originalKey = progress.requestKey;
  const publish = (next) => {
    progress = next;
  };
  await expect(
    createMonthlyUsageExample(client, progress, publish, async () => {})
  ).rejects.toThrow('The pipeline was interrupted');
  expect(progress).toMatchObject({ datasetId: 'dataset', pipelineId: 'pipeline' });
  expect(progress.runId).toBeUndefined();
  expect(progress.requestKey).not.toBe(originalKey);

  await createMonthlyUsageExample(client, progress, publish, async () => {});
  expect(client.analytics.create).toHaveBeenCalledTimes(1);
  expect(client.analytics.createPipeline).toHaveBeenCalledTimes(1);
  expect(client.analytics.getRun).toHaveBeenCalledTimes(1);
  expect(client.analytics.runPipeline).toHaveBeenCalledTimes(2);
  expect(client.analytics.runPipeline.mock.calls[1]).toEqual([
    'pipeline',
    { parameters: {}, idempotency_key: progress.requestKey }
  ]);
  expect(progress).toMatchObject({
    runId: 'new-run',
    snapshotId: 'snapshot',
    dashboardId: 'dashboard'
  });
});
