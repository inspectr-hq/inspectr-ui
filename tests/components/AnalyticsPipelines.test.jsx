import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AnalyticsPipelines from '../../src/components/analytics/AnalyticsPipelines.jsx';

const pipeline = {
  id: 'p1',
  name: 'Usage',
  revision: 2,
  parameters: {},
  steps: [{ id: 'usage', type: 'dataset', dataset_id: 'd1', parameters: {} }],
  outputs: [{ step: 'usage', name: 'result' }]
};

describe('Analytics pipelines', () => {
  it('edits ordered steps and validates the canonical definition', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [{ id: 'd1', name: 'Usage dataset' }],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      validatePipeline: vi.fn().mockResolvedValue({ valid: true }),
      updatePipeline: vi.fn().mockResolvedValue(pipeline)
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await screen.findByDisplayValue('Usage');
    fireEvent.click(screen.getByRole('button', { name: 'Add SQL step' }));
    fireEvent.change(screen.getByLabelText('SQL query'), {
      target: { value: 'SELECT * FROM source' }
    });
    fireEvent.change(screen.getByLabelText('SQL input aliases to earlier step IDs (JSON)'), {
      target: { value: '{"source":"usage"}' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Validate' }));
    await waitFor(() => expect(analytics.validatePipeline).toHaveBeenCalled());
    expect(analytics.validatePipeline.mock.calls[0][0].steps[1]).toMatchObject({
      type: 'sql',
      inputs: { source: 'usage' },
      query: 'SELECT * FROM source'
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save pipeline' }));
    await waitFor(() =>
      expect(analytics.updatePipeline).toHaveBeenCalledWith('p1', 2, expect.any(Object))
    );
  });

  it('reuses the request key on retry and opens a completed run', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      runPipeline: vi.fn().mockRejectedValueOnce(new Error('timeout')).mockResolvedValue({
        id: 'r1',
        status: 'succeeded',
        snapshot_id: 's1'
      })
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await screen.findByDisplayValue('Usage');
    fireEvent.click(screen.getByRole('button', { name: 'Run pipeline' }));
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: 'Run pipeline' }));
    await screen.findByRole('link', { name: 'Open snapshot' });
    expect(analytics.runPipeline.mock.calls[0][1].idempotency_key).toBe(
      analytics.runPipeline.mock.calls[1][1].idempotency_key
    );
  });
});
