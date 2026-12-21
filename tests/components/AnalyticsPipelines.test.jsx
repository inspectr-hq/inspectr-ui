import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AnalyticsPipelines from '../../src/components/analytics/AnalyticsPipelines.jsx';
import PipelineOutputs from '../../src/components/analytics/PipelineOutputs.jsx';

vi.mock('../../src/components/payload/MonacoViewer.jsx', () => ({
  default: ({ value, onChange, options }) => (
    <textarea
      aria-label={options.ariaLabel}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}));

const pipeline = {
  id: 'p1',
  name: 'Usage',
  revision: 2,
  parameters: {},
  steps: [{ id: 'usage', type: 'dataset', dataset_id: 'd1', parameters: {} }],
  outputs: [{ step: 'usage', name: 'result' }]
};

describe('Analytics pipelines', () => {
  it('edits published table mappings and removes outputs', async () => {
    function OutputsEditor() {
      const [outputs, setOutputs] = React.useState([{ step: 'usage', name: 'usage' }]);
      return (
        <PipelineOutputs
          outputs={outputs}
          steps={[
            { id: 'usage', type: 'dataset' },
            { id: 'totals', type: 'sql' }
          ]}
          onChange={setOutputs}
        />
      );
    }
    const user = userEvent.setup();
    render(<OutputsEditor />);
    await user.click(screen.getByRole('button', { name: 'Add output' }));
    const second = within(screen.getByRole('region', { name: 'Snapshot table 2' }));
    await user.selectOptions(second.getByLabelText('Output step'), 'totals');
    await user.type(second.getByLabelText('Output name'), 'monthly_totals');
    expect(second.getByText('SQL')).toBeVisible();
    await user.click(second.getByRole('button', { name: 'Remove output monthly_totals' }));
    expect(screen.queryByRole('region', { name: 'Snapshot table 2' })).not.toBeInTheDocument();
  });

  it('browses and previews saved datasets before changing a step', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [
        { id: 'd1', name: 'Usage dataset', fields: [{ name: 'requests', type: 'number' }] },
        { id: 'd2', name: 'Errors dataset', fields: [{ name: 'errors', type: 'number' }] }
      ],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      previewSaved: vi.fn().mockResolvedValue({
        result: { fields: [{ name: 'errors', type: 'number' }], rows: [[12]] }
      })
    };
    const user = userEvent.setup();
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await screen.findByDisplayValue('Usage');
    await user.click(screen.getByRole('button', { name: 'Dataset' }));
    await user.type(screen.getByRole('textbox', { name: 'Search datasets' }), 'errors');
    await user.click(screen.getByRole('button', { name: /Errors dataset/ }));
    expect(await screen.findByRole('cell', { name: '12' })).toBeVisible();
    expect(analytics.previewSaved).toHaveBeenCalledWith('d2', {});
    await user.click(screen.getByRole('button', { name: 'Use dataset' }));
    expect(screen.queryByRole('dialog', { name: 'Choose a dataset' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dataset' })).toHaveTextContent('Errors dataset');
  });

  it('runs and validates from the workflow canvas', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      validatePipeline: vi.fn().mockResolvedValue({ valid: true })
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await screen.findByDisplayValue('Usage');
    const canvas = within(screen.getByRole('region', { name: 'Pipeline canvas' }));
    fireEvent.click(canvas.getByRole('button', { name: 'Validate' }));
    expect(await canvas.findByText('Pipeline definition is valid.')).toBeTruthy();
    expect(analytics.validatePipeline).toHaveBeenCalledOnce();
    fireEvent.click(canvas.getByRole('button', { name: 'Run' }));
    expect(screen.getByRole('dialog', { name: 'Run pipeline' })).toBeTruthy();
  });

  it('runs a draft preview from a canvas node and opens its preview tab', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [{ id: 'd1', name: 'Usage dataset' }],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      previewPipeline: vi.fn().mockResolvedValue({
        run_id: 'preview-1',
        status: 'succeeded',
        row_count: 1,
        step: { preview: { fields: [{ name: 'requests', type: 'number' }], rows: [[42]] } }
      }),
      runPipeline: vi.fn()
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    const canvas = within(await screen.findByRole('region', { name: 'Pipeline canvas' }));
    fireEvent.click(canvas.getByRole('button', { name: 'Preview step usage' }));
    expect(await screen.findByText('Preview run preview-1')).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute('data-state', 'active');
    expect(analytics.previewPipeline).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Usage' }),
      'usage',
      {},
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
    expect(analytics.runPipeline).not.toHaveBeenCalled();
    fireEvent.click(canvas.getByRole('button', { name: 'Preview step usage' }));
    await waitFor(() => expect(analytics.previewPipeline).toHaveBeenCalledTimes(2));
  });

  it('previews the selected draft step and shows its results and schema', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [
        { id: 'd1', name: 'Usage dataset' },
        { id: 'd2', name: 'Errors dataset' }
      ],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      previewPipeline: vi.fn().mockResolvedValue({
        run_id: 'preview-1',
        status: 'succeeded',
        row_count: 150,
        step: {
          truncated: true,
          preview: { fields: [{ name: 'requests', type: 'number' }], rows: [[42]] }
        }
      })
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await screen.findByDisplayValue('Usage');
    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));
    fireEvent.click(screen.getByRole('button', { name: 'Run preview' }));
    await screen.findByText('150 total rows');
    expect(analytics.previewPipeline).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Usage', steps: [expect.objectContaining({ id: 'usage' })] }),
      'usage',
      {},
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
    expect(screen.getByText('Preview run preview-1')).toBeTruthy();
    expect(screen.getByText('1 row shown')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Schema' }));
    expect(screen.getByRole('columnheader', { name: 'Type' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dataset' }));
    fireEvent.click(screen.getByRole('button', { name: /Errors dataset/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Use dataset' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));
    expect(screen.getByText('Draft changed since preview')).toBeTruthy();
  });

  it('reports preview failures without starting a saved run', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      previewPipeline: vi.fn().mockRejectedValue(new Error('Invalid query'))
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await screen.findByDisplayValue('Usage');
    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));
    fireEvent.click(screen.getByRole('button', { name: 'Run preview' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Invalid query');
  });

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
    fireEvent.click(screen.getByText('Edit input mapping as JSON'));
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'SQL input aliases to earlier step IDs (JSON)' }),
      {
        target: { value: '{"source":"usage"}' }
      }
    );
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, 'writeText');
    await user.click(
      screen.getByRole('button', { name: 'Copy SQL input aliases to earlier step IDs (JSON)' })
    );
    expect(write).toHaveBeenCalledWith('{"source":"usage"}');
    fireEvent.click(
      within(screen.getByRole('region', { name: 'Pipeline canvas' })).getByRole('button', {
        name: 'Validate'
      })
    );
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

  it('binds SQL input tables using the guided step editor', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [{ id: 'd1', name: 'Usage dataset' }],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      validatePipeline: vi.fn().mockResolvedValue({ valid: true })
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await screen.findByDisplayValue('Usage');
    fireEvent.click(screen.getByRole('button', { name: 'Add SQL step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add input table' }));
    const alias = screen.getByLabelText('SQL alias');
    fireEvent.change(alias, { target: { value: 'usage_data' } });
    fireEvent.blur(alias);
    fireEvent.click(
      within(screen.getByRole('region', { name: 'Pipeline canvas' })).getByRole('button', {
        name: 'Validate'
      })
    );
    await waitFor(() => expect(analytics.validatePipeline).toHaveBeenCalled());
    expect(analytics.validatePipeline.mock.calls[0][0].steps[1].inputs).toEqual({
      usage_data: 'usage'
    });
  });

  it('previews a published output without running or saving the pipeline', async () => {
    const linked = {
      ...pipeline,
      steps: [
        ...pipeline.steps,
        { id: 'totals', type: 'sql', inputs: { usage: 'usage' }, query: 'SELECT * FROM usage' }
      ],
      outputs: [{ step: 'totals', name: 'monthly_totals' }]
    };
    const analytics = {
      listPipelines: async () => [linked],
      list: async () => [],
      getPipeline: async () => linked,
      listRuns: async () => [],
      previewPipeline: vi.fn().mockResolvedValue({
        run_id: 'preview-1',
        status: 'succeeded',
        row_count: 2,
        step: {
          id: 'totals',
          preview: { fields: [{ name: 'requests', type: 'number' }], rows: [[42], [58]] }
        }
      }),
      runPipeline: vi.fn()
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    const output = within(await screen.findByRole('region', { name: 'Snapshot table 1' }));
    fireEvent.click(output.getByRole('button', { name: 'Preview output' }));
    fireEvent.click(output.getByRole('button', { name: 'Run preview' }));
    expect(await output.findByText('Preview run preview-1')).toBeVisible();
    expect(output.getByRole('cell', { name: '42' })).toBeVisible();
    expect(analytics.previewPipeline).toHaveBeenCalledWith(
      expect.objectContaining({ outputs: [{ step: 'totals', name: 'monthly_totals' }] }),
      'totals',
      {},
      expect.anything()
    );
    expect(analytics.runPipeline).not.toHaveBeenCalled();
  });

  it('defaults input aliases to the selected step and preserves edited aliases', async () => {
    const linked = {
      ...pipeline,
      steps: [
        ...pipeline.steps,
        { id: 'errors', type: 'dataset', dataset_id: 'd1' },
        { id: 'totals', type: 'sql', inputs: {}, query: 'SELECT 1' }
      ]
    };
    const analytics = {
      listPipelines: async () => [linked],
      list: async () => [],
      getPipeline: async () => linked,
      listRuns: async () => []
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Step 3: totals' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add input table' }));
    expect(screen.getByLabelText('SQL alias').value).toBe('usage');
    fireEvent.change(screen.getByLabelText('Earlier step'), { target: { value: 'errors' } });
    expect(screen.getByLabelText('SQL alias').value).toBe('errors');
    const alias = screen.getByLabelText('SQL alias');
    fireEvent.change(alias, { target: { value: 'custom' } });
    fireEvent.blur(alias);
    fireEvent.change(screen.getByLabelText('Earlier step'), { target: { value: 'usage' } });
    expect(screen.getByLabelText('SQL alias').value).toBe('custom');
  });

  it('selects nodes and updates their dependencies and outputs when renamed', async () => {
    const linked = {
      ...pipeline,
      steps: [
        ...pipeline.steps,
        { id: 'totals', type: 'sql', inputs: { source: 'usage' }, query: 'SELECT * FROM source' }
      ],
      outputs: [
        { step: 'usage', name: 'usage' },
        { step: 'totals', name: 'totals' }
      ]
    };
    const analytics = {
      listPipelines: async () => [linked],
      list: async () => [{ id: 'd1', name: 'Usage dataset' }],
      getPipeline: async () => linked,
      listRuns: async () => [],
      validatePipeline: vi.fn().mockResolvedValue({ valid: true })
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    const source = await screen.findByRole('button', { name: 'Step 1: usage' });
    expect(source.getAttribute('aria-pressed')).toBe('true');
    const id = screen.getByLabelText('Step ID');
    fireEvent.change(id, { target: { value: 'requests' } });
    fireEvent.blur(id);
    fireEvent.click(screen.getByRole('button', { name: 'Step 2: totals' }));
    expect(screen.getByLabelText('Earlier step').value).toBe('requests');
    fireEvent.click(
      within(screen.getByRole('region', { name: 'Pipeline canvas' })).getByRole('button', {
        name: 'Validate'
      })
    );
    await waitFor(() => expect(analytics.validatePipeline).toHaveBeenCalled());
    expect(analytics.validatePipeline.mock.calls[0][0]).toMatchObject({
      steps: [{ id: 'requests' }, { inputs: { source: 'requests' } }],
      outputs: [
        { step: 'requests', name: 'usage' },
        { step: 'totals', name: 'totals' }
      ]
    });
  });

  it('shows the selected step below the canvas without scrolling', async () => {
    const linked = {
      ...pipeline,
      steps: [
        ...pipeline.steps,
        { id: 'totals', type: 'sql', inputs: { source: 'usage' }, query: 'SELECT * FROM source' }
      ]
    };
    const analytics = {
      listPipelines: async () => [linked],
      list: async () => [{ id: 'd1', name: 'Usage dataset' }],
      getPipeline: async () => linked,
      listRuns: async () => []
    };
    const originalScroll = HTMLElement.prototype.scrollIntoView;
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    try {
      render(
        <AnalyticsPipelines
          client={{ analytics }}
          selectedId="canvas-selection"
          onSelect={() => {}}
        />
      );
      const canvas = await screen.findByRole('region', { name: 'Pipeline canvas' });
      const settings = screen.getByRole('heading', { name: 'Selected step' });
      expect(
        canvas.compareDocumentPosition(settings) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Step 2: totals' }));
      expect(screen.getByLabelText('SQL query')).toBeTruthy();
      expect(
        screen.getByRole('button', { name: 'Step 2: totals' }).getAttribute('aria-pressed')
      ).toBe('true');
      expect(scroll).not.toHaveBeenCalled();
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScroll;
    }
  });

  it('connects canvas ports to a later SQL step', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [{ id: 'd1', name: 'Usage dataset' }],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      validatePipeline: vi.fn().mockResolvedValue({ valid: true })
    };
    render(
      <AnalyticsPipelines client={{ analytics }} selectedId="canvas-connect" onSelect={() => {}} />
    );
    await screen.findByRole('button', { name: 'Step 1: usage' });
    fireEvent.click(screen.getByRole('button', { name: 'Add SQL step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Connect output of usage' }));
    fireEvent.click(screen.getByRole('button', { name: 'Connect input of step_1' }));
    expect(screen.getByLabelText('Earlier step').value).toBe('usage');
    fireEvent.click(
      within(screen.getByRole('region', { name: 'Pipeline canvas' })).getByRole('button', {
        name: 'Validate'
      })
    );
    await waitFor(() => expect(analytics.validatePipeline).toHaveBeenCalled());
    expect(analytics.validatePipeline.mock.calls[0][0].steps[1].inputs).toEqual({ usage: 'usage' });
  });

  it('connects SQL inputs by dragging between canvas ports', async () => {
    const pointerEvent = window.PointerEvent;
    const elementFromPoint = document.elementFromPoint;
    window.PointerEvent = MouseEvent;
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [{ id: 'd1', name: 'Usage dataset' }],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      validatePipeline: vi.fn().mockResolvedValue({ valid: true })
    };
    try {
      render(
        <AnalyticsPipelines client={{ analytics }} selectedId="canvas-drag" onSelect={() => {}} />
      );
      await screen.findByRole('button', { name: 'Step 1: usage' });
      fireEvent.click(screen.getByRole('button', { name: 'Add SQL step' }));
      const output = screen.getByRole('button', { name: 'Connect output of usage' });
      const input = screen.getByRole('button', { name: 'Connect input of step_1' });
      document.elementFromPoint = vi.fn().mockReturnValue(input);
      fireEvent.pointerDown(output, { button: 0, clientX: 10, clientY: 10 });
      fireEvent.pointerUp(output, { button: 0, clientX: 100, clientY: 100 });
      expect(screen.getByLabelText('Earlier step').value).toBe('usage');
      fireEvent.click(
        within(screen.getByRole('region', { name: 'Pipeline canvas' })).getByRole('button', {
          name: 'Validate'
        })
      );
      await waitFor(() => expect(analytics.validatePipeline).toHaveBeenCalled());
      expect(analytics.validatePipeline.mock.calls[0][0].steps[1].inputs).toEqual({
        usage: 'usage'
      });
    } finally {
      window.PointerEvent = pointerEvent;
      document.elementFromPoint = elementFromPoint;
    }
  });

  it('moves nodes with the keyboard and saves the canvas layout locally', async () => {
    const storageKey = 'inspectr.pipeline.canvas.v1.canvas-layout';
    localStorage.removeItem(storageKey);
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [{ id: 'd1', name: 'Usage dataset' }],
      getPipeline: async () => pipeline,
      listRuns: async () => []
    };
    const { unmount } = render(
      <AnalyticsPipelines client={{ analytics }} selectedId="canvas-layout" onSelect={() => {}} />
    );
    const node = await screen.findByRole('button', { name: 'Step 1: usage' });
    fireEvent.keyDown(node, { key: 'ArrowRight' });
    expect(JSON.parse(localStorage.getItem(storageKey)).usage.x).toBe(56);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fit canvas' }));
    unmount();
    render(
      <AnalyticsPipelines client={{ analytics }} selectedId="canvas-layout" onSelect={() => {}} />
    );
    await screen.findByRole('button', { name: 'Step 1: usage' });
    fireEvent.keyDown(screen.getByRole('button', { name: 'Step 1: usage' }), { key: 'ArrowRight' });
    expect(JSON.parse(localStorage.getItem(storageKey)).usage.x).toBe(64);
    localStorage.removeItem(storageKey);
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
    const dialog = screen.getByRole('dialog', { name: 'Run pipeline' });
    expect(analytics.runPipeline).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Run pipeline' }));
    await screen.findByRole('alert');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Run pipeline' }));
    await screen.findByRole('link', { name: 'Open snapshot' });
    expect(analytics.runPipeline.mock.calls[0][1].idempotency_key).toBe(
      analytics.runPipeline.mock.calls[1][1].idempotency_key
    );
  });

  it('uses saved parameters in the run dialog and can cancel without starting a run', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [],
      getPipeline: async () => ({
        ...pipeline,
        parameters: { month: { type: 'month' } }
      }),
      listRuns: async () => [],
      runPipeline: vi.fn()
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await screen.findByDisplayValue('Usage');
    fireEvent.click(screen.getByRole('button', { name: 'Run pipeline' }));
    const dialog = screen.getByRole('dialog', { name: 'Run pipeline' });
    expect(within(dialog).getByLabelText('month')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(analytics.runPipeline).not.toHaveBeenCalled();
  });
});
