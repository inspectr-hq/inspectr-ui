import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AnalyticsPipelines from '../../src/components/analytics/AnalyticsPipelines.jsx';
import PipelineOutputs from '../../src/components/analytics/PipelineOutputs.jsx';
import { bezierRoute } from '../../src/components/analytics/PipelineStepFlow.jsx';
import { ParameterDefinitions } from '../../src/components/analytics/AnalyticsWorkspace.jsx';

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

function connectCanvasInput(source, target) {
  fireEvent.click(screen.getByRole('button', { name: `Connect output of ${source}` }));
  fireEvent.click(screen.getByRole('button', { name: `Connect input of ${target}` }));
}

describe('Analytics pipelines', () => {
  it('surfaces failed schedules while the Build tab is open', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      listPipelineTriggers: async () => [
        {
          id: 's1',
          name: 'Weekly report',
          enabled: true,
          last_run_id: 'r1'
        }
      ],
      getRun: async () => ({ id: 'r1', status: 'failed', error: 'Dataset unavailable' })
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    expect(await screen.findByText('1 scheduled trigger needs attention')).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Build' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'View triggers' }));
    expect(await screen.findByText('Dataset unavailable')).toBeVisible();
  });

  it('keeps focus and handles the next action after renaming a step', async () => {
    const definition = {
      ...pipeline,
      steps: [
        { id: 'first', type: 'dataset', dataset_id: 'd1' },
        { id: 'second', type: 'dataset', dataset_id: 'd2' }
      ]
    };
    const analytics = {
      listPipelines: async () => [definition],
      list: async () => [],
      getPipeline: async () => definition,
      listRuns: async () => [],
      updatePipeline: vi.fn().mockResolvedValue(definition)
    };
    const user = userEvent.setup();
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await screen.findByRole('button', { name: 'Step 1: first' });
    const input = screen.getByLabelText('Step ID');
    await user.clear(input);
    await user.type(input, 'renamed');
    await user.tab();
    expect(input).not.toHaveFocus();
    expect(document.activeElement).not.toBe(document.body);
    await user.click(input);
    await user.clear(input);
    await user.type(input, 'renamed_again');
    await user.click(screen.getByRole('button', { name: 'Move down' }));
    await user.click(screen.getByRole('button', { name: 'Save pipeline' }));
    await waitFor(() => expect(analytics.updatePipeline).toHaveBeenCalled());
    expect(analytics.updatePipeline.mock.calls[0][2].steps.map((step) => step.id)).toEqual([
      'second',
      'renamed_again'
    ]);
  });

  it('keeps the next step ID when removing the first step', async () => {
    const definition = {
      ...pipeline,
      steps: [
        { id: 'first', type: 'dataset', dataset_id: 'd1' },
        { id: 'second', type: 'dataset', dataset_id: 'd2' }
      ],
      outputs: [{ step: 'second', name: 'result' }]
    };
    const analytics = {
      listPipelines: async () => [definition],
      list: async () => [],
      getPipeline: async () => definition,
      listRuns: async () => [],
      updatePipeline: vi.fn().mockResolvedValue(definition)
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Remove step first' }));
    const input = screen.getByLabelText('Step ID');
    expect(input).toHaveValue('second');
    fireEvent.focus(input);
    fireEvent.blur(input);
    fireEvent.click(screen.getByRole('button', { name: 'Save pipeline' }));
    await waitFor(() => expect(analytics.updatePipeline).toHaveBeenCalled());
    expect(analytics.updatePipeline.mock.calls[0][2].steps[0].id).toBe('second');
  });

  it('does not rename the remaining step or its SQL references after deletion and blur', async () => {
    const definition = {
      ...pipeline,
      steps: [
        { id: 'usage', type: 'dataset', dataset_id: 'd1' },
        { id: 'errors', type: 'dataset', dataset_id: 'd2' },
        { id: 'totals', type: 'sql', inputs: { errors: 'errors' }, query: 'SELECT * FROM errors' }
      ],
      outputs: [{ step: 'totals', name: 'result' }]
    };
    const analytics = {
      listPipelines: async () => [definition],
      list: async () => [],
      getPipeline: async () => definition,
      listRuns: async () => [],
      updatePipeline: vi.fn().mockResolvedValue(definition)
    };
    const user = userEvent.setup();
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await user.click(await screen.findByRole('button', { name: 'Remove step usage' }));
    const input = screen.getByLabelText('Step ID');
    expect(input).toHaveValue('errors');
    await user.click(input);
    await user.tab();
    await user.click(screen.getByRole('button', { name: 'Save pipeline' }));
    await waitFor(() => expect(analytics.updatePipeline).toHaveBeenCalled());
    const saved = analytics.updatePipeline.mock.calls[0][2];
    expect(saved.steps.map((step) => step.id)).toEqual(['errors', 'totals']);
    expect(saved.steps[1].inputs).toEqual({ errors: 'errors' });
  });

  it('flags a run parameter reference after its definition is renamed', async () => {
    const definition = {
      ...pipeline,
      parameters: { month: { type: 'month' } },
      steps: [
        { id: 'usage', type: 'dataset', dataset_id: 'd1', parameters: { month: '$params.month' } }
      ]
    };
    const analytics = {
      listPipelines: async () => [definition],
      list: async () => [{ id: 'd1', parameters: { month: { type: 'month' } } }],
      getPipeline: async () => definition,
      listRuns: async () => []
    };
    const user = userEvent.setup();
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await screen.findByRole('button', { name: 'Step 1: usage' });
    await user.click(screen.getByText('Run parameters'));
    const name = screen.getByRole('textbox', { name: 'Parameter name' });
    await user.clear(name);
    await user.type(name, 'period');
    await user.tab();
    expect(
      await screen.findByRole('option', { name: 'Missing or incompatible run parameter: month' })
    ).toHaveProperty('selected', true);
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a compatible run parameter');
  });

  it('continues polling a running execution while another run is open', async () => {
    const running = { id: 'running-1', status: 'running', steps: [] };
    const completed = { id: 'finished-1', status: 'succeeded', steps: [] };
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [],
      getPipeline: async () => pipeline,
      listRuns: async () => [running, completed],
      getRun: vi.fn(async (id) =>
        id === running.id ? { ...running, status: 'succeeded' } : completed
      )
    };
    const user = userEvent.setup();
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await user.click(await screen.findByRole('button', { name: /finished/ }));
    await waitFor(() => expect(analytics.getRun).toHaveBeenCalledWith('running-1'), {
      timeout: 4000
    });
  });

  it('shows pipeline list errors without the empty library message', async () => {
    const analytics = {
      listPipelines: async () => {
        throw new Error('Pipeline list unavailable');
      },
      list: async () => []
    };
    render(<AnalyticsPipelines client={{ analytics }} onSelect={() => {}} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Pipeline list unavailable');
    expect(screen.queryByText('Nothing saved yet')).not.toBeInTheDocument();
  });
  it('runs the SQL step from the editor and opens its preview', async () => {
    const definition = {
      ...pipeline,
      steps: [
        ...pipeline.steps,
        { id: 'totals', type: 'sql', inputs: { usage: 'usage' }, query: 'SELECT * FROM usage' }
      ],
      outputs: [{ step: 'totals', name: 'result' }]
    };
    const analytics = {
      listPipelines: async () => [definition],
      list: async () => [],
      getPipeline: async () => definition,
      listRuns: async () => [],
      previewPipeline: vi.fn().mockResolvedValue({
        status: 'succeeded',
        row_count: 1,
        step: { preview: { fields: [{ name: 'requests', type: 'number' }], rows: [[42]] } }
      })
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Step 2: totals' }));
    fireEvent.click(screen.getByRole('button', { name: 'Run query' }));
    expect(await screen.findByText('1 row shown')).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute('data-state', 'active');
    expect(analytics.previewPipeline).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Usage' }),
      'totals',
      {},
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });
  it('duplicates the current definition as a new editable pipeline', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      createPipeline: vi.fn().mockResolvedValue({ ...pipeline, id: 'p2', revision: 1 }),
      updatePipeline: vi.fn()
    };
    const onSelect = vi.fn();
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={onSelect} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Duplicate pipeline' }));
    expect(onSelect).toHaveBeenCalledWith(null);
    expect(screen.getByLabelText('Pipeline name').value).toBe('Usage copy');
    expect(analytics.createPipeline).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Pipeline name'), {
      target: { value: 'Usage revised' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save pipeline' }));
    await waitFor(() => expect(analytics.createPipeline).toHaveBeenCalled());
    expect(analytics.createPipeline.mock.calls[0][0]).toMatchObject({
      name: 'Usage revised',
      steps: [{ id: 'usage', type: 'dataset', dataset_id: 'd1' }],
      outputs: pipeline.outputs
    });
    expect(analytics.updatePipeline).not.toHaveBeenCalled();
  });
  it('removes a parameter using its named delete action', () => {
    const onChange = vi.fn();
    render(<ParameterDefinitions value='{"month":{"type":"month"}}' onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove parameter month' }));
    expect(JSON.parse(onChange.mock.calls[0][0])).toEqual({});
  });

  it('renders parameter definitions in one table with shared column headers', () => {
    render(
      <ParameterDefinitions
        value='{"month":{"type":"month"},"endpoint":{"type":"string"}}'
        onChange={() => {}}
      />
    );
    expect(screen.getAllByRole('table')).toHaveLength(1);
    expect(screen.getByRole('columnheader', { name: 'Required' })).toBeVisible();
    expect(screen.getAllByRole('row')).toHaveLength(3);
    expect(screen.getAllByLabelText('Parameter name')).toHaveLength(2);
  });
  it('routes connections with cubic Bezier curves', () => {
    const route = bezierRoute({ x: 0, y: 0 }, { x: 120, y: 80 });
    expect(route.path).toBe('M0 0 C60 0, 60 80, 120 80');
    expect(route.label).toEqual({ x: 60, y: 40 });
  });

  it('styles SQL-to-SQL connection labels in purple', async () => {
    const definition = {
      ...pipeline,
      steps: [
        ...pipeline.steps,
        { id: 'totals', type: 'sql', inputs: { usage: 'usage' }, query: 'SELECT * FROM usage' },
        { id: 'rates', type: 'sql', inputs: { totals: 'totals' }, query: 'SELECT * FROM totals' }
      ],
      outputs: [
        { step: 'rates', name: 'result' },
        { step: 'usage', name: 'usage' }
      ]
    };
    const analytics = {
      listPipelines: async () => [definition],
      list: async () => [],
      getPipeline: async () => definition,
      listRuns: async () => []
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    const connection = await screen.findByRole('button', {
      name: 'Edit connection totals to rates'
    });
    expect(connection).toHaveClass('border-violet-500/40');
    expect(screen.getByRole('button', { name: 'Edit connection result to snapshot' })).toHaveClass(
      'border-violet-500/40'
    );
    expect(screen.getByRole('button', { name: 'Edit connection usage to snapshot' })).toHaveClass(
      'border-blue-500/40'
    );
    expect(screen.getByRole('button', { name: 'Edit connection usage to totals' })).toHaveClass(
      'border-blue-500/70'
    );
  });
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
    await user.type(second.getByLabelText('Snapshot table'), 'monthly_totals');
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

  it('runs and validates from the pipeline header without duplicate canvas actions', async () => {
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
    expect(canvas.queryByRole('button', { name: 'Validate' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Validate' }));
    expect(await screen.findAllByText('Pipeline definition is valid.')).not.toHaveLength(0);
    expect(analytics.validatePipeline).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Run pipeline' }));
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
    expect(await screen.findByText('1 row shown')).toBeVisible();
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

  it('shows the step type in the header without an editable type selector', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [],
      getPipeline: async () => pipeline,
      listRuns: async () => []
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await screen.findByDisplayValue('Usage');
    expect(screen.queryByRole('combobox', { name: 'Step type' })).not.toBeInTheDocument();
    expect(screen.getByText('Saved dataset')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Add SQL step' }));
    expect(screen.getByText('SQL transformation', { selector: 'p' })).toBeVisible();
    expect(screen.queryByRole('combobox', { name: 'Step type' })).not.toBeInTheDocument();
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
    await screen.findByText('1 row shown');
    expect(analytics.previewPipeline).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Usage', steps: [expect.objectContaining({ id: 'usage' })] }),
      'usage',
      {},
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
    expect(screen.getByText('1 row shown')).toBeTruthy();
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Messages' }), { button: 0 });
    expect(screen.getByText('Preview completed')).toBeVisible();
    expect(screen.getByText('Preview completed with a limited result sample.')).toBeVisible();
    expect(screen.getByText('Started')).toBeVisible();
    expect(screen.getByText('Elapsed')).toBeVisible();
    expect(screen.getByText('Rows shown')).toBeVisible();
    expect(screen.getByText('Fields')).toBeVisible();
    expect(screen.getByText(/Total rows: 150/)).toBeVisible();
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
    expect(screen.queryByText('Edit input mapping as JSON')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Connect output of usage' }));
    fireEvent.click(screen.getByRole('button', { name: /Connect input of / }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit SQL alias for usage' }));
    const alias = screen.getByLabelText('SQL alias for usage');
    fireEvent.change(alias, { target: { value: 'source' } });
    fireEvent.blur(alias);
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
    fireEvent.click(screen.getByRole('button', { name: 'Connect output of usage' }));
    fireEvent.click(screen.getByRole('button', { name: /Connect input of / }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit SQL alias for usage' }));
    const alias = screen.getByLabelText('SQL alias for usage');
    fireEvent.change(alias, { target: { value: 'usage_data' } });
    fireEvent.blur(alias);
    fireEvent.click(screen.getByRole('button', { name: 'Validate' }));
    await waitFor(() => expect(analytics.validatePipeline).toHaveBeenCalled());
    expect(analytics.validatePipeline.mock.calls[0][0].steps[1].inputs).toEqual({
      usage_data: 'usage'
    });
  });

  it('previews every snapshot output from the canvas without publishing', async () => {
    const linked = {
      ...pipeline,
      steps: [
        ...pipeline.steps,
        { id: 'totals', type: 'sql', inputs: { usage: 'usage' }, query: 'SELECT * FROM usage' }
      ],
      outputs: [
        { step: 'usage', name: 'usage' },
        { step: 'totals', name: 'totals' }
      ]
    };
    const analytics = {
      listPipelines: async () => [linked],
      list: async () => [],
      getPipeline: async () => linked,
      listRuns: async () => [],
      previewPipeline: vi.fn().mockResolvedValue({
        status: 'succeeded',
        row_count: 1,
        step: { preview: { fields: [{ name: 'requests', type: 'number' }], rows: [[42]] } }
      }),
      runPipeline: vi.fn(),
      updatePipeline: vi.fn()
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Preview snapshot outputs' }));
    await waitFor(() => expect(analytics.previewPipeline).toHaveBeenCalledTimes(2));
    expect(analytics.previewPipeline.mock.calls.map((call) => call[1])).toEqual([
      'usage',
      'totals'
    ]);
    expect(
      within(screen.getByRole('region', { name: 'Snapshot table 1' })).getByText('1 row shown')
    ).toBeVisible();
    expect(
      within(screen.getByRole('region', { name: 'Snapshot table 2' })).getByText('1 row shown')
    ).toBeVisible();
    expect(analytics.runPipeline).not.toHaveBeenCalled();
    expect(analytics.updatePipeline).not.toHaveBeenCalled();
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
    expect(await output.findByText('2 rows shown')).toBeVisible();
    expect(output.getByRole('cell', { name: '42' })).toBeVisible();
    expect(analytics.previewPipeline).toHaveBeenCalledWith(
      expect.objectContaining({ outputs: [{ step: 'totals', name: 'monthly_totals' }] }),
      'totals',
      {},
      expect.anything()
    );
    expect(analytics.runPipeline).not.toHaveBeenCalled();
  });

  it('edits aliases beside available tables and flags SQL for review', async () => {
    const linked = {
      ...pipeline,
      steps: [
        ...pipeline.steps,
        { id: 'errors', type: 'dataset', dataset_id: 'd1' },
        { id: 'totals', type: 'sql', inputs: {}, query: 'SELECT * FROM usage' }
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
    connectCanvasInput('usage', 'totals');
    expect(screen.queryByLabelText('SQL alias for usage')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Edit SQL alias for usage' }));
    const alias = screen.getByLabelText('SQL alias for usage');
    expect(alias.value).toBe('usage');
    fireEvent.change(alias, { target: { value: 'custom' } });
    fireEvent.blur(alias);
    expect(screen.getByRole('button', { name: 'Insert table name custom' })).toBeVisible();
    expect(screen.getByText(/Review the SQL query/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Edit connection custom to totals' })).toBeVisible();
    connectCanvasInput('errors', 'totals');
    fireEvent.click(screen.getByRole('button', { name: 'Edit SQL alias for errors' }));
    const secondAlias = screen.getByLabelText('SQL alias for errors');
    fireEvent.change(secondAlias, { target: { value: 'custom' } });
    fireEvent.blur(secondAlias);
    expect(screen.getByText('This alias is already in use.')).toBeVisible();
    expect(secondAlias.value).toBe('errors');
    fireEvent.click(screen.getByRole('button', { name: 'Edit connection custom to totals' }));
    const panel = within(screen.getByRole('complementary', { name: 'Connection inputs' }));
    expect(panel.queryByRole('button', { name: /Edit SQL alias/ })).toBeNull();
    expect(panel.getByText('AS custom')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Edit SQL alias for usage' }));
    const editorAlias = screen.getByLabelText('SQL alias for usage');
    fireEvent.change(editorAlias, { target: { value: 'usage_table' } });
    fireEvent.blur(editorAlias);
    expect(screen.getByRole('button', { name: 'Insert table name usage_table' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Edit connection usage_table to totals' })
    ).toBeVisible();
    expect(
      within(screen.getByRole('complementary', { name: 'Connection inputs' })).getByText(
        /Review the SQL query for references to the previous alias custom/
      )
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect errors' }));
    fireEvent.click(screen.getByRole('button', { name: 'Connect another step' }));
    const user = userEvent.setup();
    await user.click(screen.getByRole('combobox', { name: 'Connect another step' }));
    await user.click(await screen.findByRole('option', { name: 'errors' }));
    expect(panel.getByRole('combobox', { name: 'Input step for errors' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Connect another step' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect errors' }));
    expect(screen.getByRole('button', { name: 'Connect another step' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Close connection inputs' }));
    expect(screen.getByRole('button', { name: 'Insert table name usage_table' })).toBeVisible();
    expect(screen.queryByLabelText('Add input step')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Copy table name usage_table' })).toBeNull();
  });

  it('shows a previously previewed SQL step schema in available tables', async () => {
    const linked = {
      ...pipeline,
      steps: [
        ...pipeline.steps,
        { id: 'totals', type: 'sql', inputs: { usage: 'usage' }, query: 'SELECT * FROM usage' },
        { id: 'report', type: 'sql', inputs: { totals: 'totals' }, query: 'SELECT * FROM totals' }
      ]
    };
    const analytics = {
      listPipelines: async () => [linked],
      list: async () => [],
      getPipeline: async () => linked,
      listRuns: async () => [],
      previewPipeline: async () => ({
        status: 'succeeded',
        step: { preview: { fields: [{ name: 'requests', type: 'number' }], rows: [[42]] } }
      })
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Preview step totals' }));
    await screen.findByText('1 row shown');
    await user.click(screen.getByRole('button', { name: 'Step 3: report' }));
    await user.click(screen.getByRole('tab', { name: 'Settings' }));
    expect(screen.getByRole('button', { name: 'Insert column name requests' })).toBeVisible();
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
    expect(screen.getByText('Input step: requests')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Edit SQL alias for requests' }));
    expect(screen.getByLabelText('SQL alias for requests').value).toBe('source');
    fireEvent.click(screen.getByRole('button', { name: 'Validate' }));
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
    expect(screen.getByRole('button', { name: 'Connect output of usage' }).className).toContain(
      'border-blue-600'
    );
    expect(screen.getByRole('button', { name: 'Connect input of step_1' }).className).toContain(
      'border-violet-600'
    );
    expect(screen.getByRole('button', { name: 'Connect snapshot input' }).className).toContain(
      'border-emerald-600'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Connect output of usage' }));
    fireEvent.click(screen.getByRole('button', { name: 'Connect input of step_1' }));
    expect(screen.getByRole('button', { name: 'Edit connection usage to step_1' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Validate' }));
    await waitFor(() => expect(analytics.validatePipeline).toHaveBeenCalled());
    expect(analytics.validatePipeline.mock.calls[0][0].steps[1].inputs).toEqual({ usage: 'usage' });
  });

  it('shows connection inputs alongside the canvas and closes the panel', async () => {
    const definition = {
      ...pipeline,
      steps: [
        ...pipeline.steps,
        { id: 'totals', type: 'sql', inputs: { usage: 'usage' }, query: 'SELECT * FROM usage' }
      ],
      outputs: [{ step: 'totals', name: 'result' }]
    };
    const analytics = {
      listPipelines: async () => [definition],
      list: async () => [],
      getPipeline: async () => definition,
      listRuns: async () => []
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit connection usage to totals' }));
    const panel = screen.getByRole('complementary', { name: 'Connection inputs' });
    expect(within(panel).getByRole('heading', { name: 'Inputs for totals' })).toBeVisible();
    expect(within(panel).getByRole('combobox', { name: 'Input step for usage' })).toHaveTextContent(
      'usage'
    );
    fireEvent.click(within(panel).getByRole('button', { name: 'Close connection inputs' }));
    expect(screen.queryByRole('complementary', { name: 'Connection inputs' })).toBeNull();
  });

  it('changes the snapshot input from the canvas without changing its output name', async () => {
    const definition = {
      ...pipeline,
      steps: [...pipeline.steps, { id: 'errors', type: 'dataset', dataset_id: 'd2' }]
    };
    const analytics = {
      listPipelines: async () => [definition],
      list: async () => [],
      getPipeline: async () => definition,
      listRuns: async () => [],
      validatePipeline: vi.fn().mockResolvedValue({ valid: true })
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    await screen.findByRole('button', { name: 'Connect output of errors' });
    fireEvent.click(screen.getByRole('button', { name: 'Connect output of errors' }));
    fireEvent.click(screen.getByRole('button', { name: 'Connect snapshot input' }));
    expect(screen.getByRole('combobox', { name: 'result' })).toHaveValue('errors');
    fireEvent.click(screen.getByRole('button', { name: 'Validate' }));
    await waitFor(() => expect(analytics.validatePipeline).toHaveBeenCalled());
    expect(analytics.validatePipeline.mock.calls[0][0].outputs).toEqual([
      { step: 'errors', name: 'result' }
    ]);
  });

  it('opens connection settings from the canvas label', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [],
      getPipeline: async () => pipeline,
      listRuns: async () => []
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Edit connection result to snapshot' })
    );
    expect(screen.getByRole('heading', { name: 'Snapshot inputs' })).toBeVisible();
    expect(screen.getByRole('combobox', { name: 'result' })).toHaveValue('usage');
  });

  it('highlights the selected snapshot and restores step selection', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [],
      getPipeline: async () => pipeline,
      listRuns: async () => []
    };
    render(<AnalyticsPipelines client={{ analytics }} selectedId="p1" onSelect={() => {}} />);
    const snapshot = await screen.findByRole('button', { name: 'Select snapshot' });
    const step = screen.getByRole('button', { name: 'Step 1: usage' });
    fireEvent.click(snapshot);
    expect(snapshot).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('complementary', { name: 'Connection inputs' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Selected snapshot' })).toBeVisible();
    expect(step).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(step);
    expect(snapshot).toHaveAttribute('aria-pressed', 'false');
    expect(step).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Connect snapshot input' }));
    expect(screen.getByRole('complementary', { name: 'Connection inputs' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Close connection inputs' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit connection result to snapshot' }));
    expect(screen.getByRole('heading', { name: 'Snapshot inputs' })).toBeVisible();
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
      expect(screen.getByRole('button', { name: 'Edit connection usage to step_1' })).toBeVisible();
      fireEvent.click(screen.getByRole('button', { name: 'Validate' }));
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

  it('moves and restores the snapshot node independently of step positions', async () => {
    const storageKey = 'inspectr.pipeline.canvas.v1.snapshot-layout';
    localStorage.removeItem(storageKey);
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [],
      getPipeline: async () => pipeline,
      listRuns: async () => []
    };
    const { unmount } = render(
      <AnalyticsPipelines client={{ analytics }} selectedId="snapshot-layout" onSelect={() => {}} />
    );
    const snapshot = await screen.findByRole('button', { name: 'Select snapshot' });
    fireEvent.keyDown(snapshot, { key: 'ArrowDown' });
    const saved = JSON.parse(localStorage.getItem(storageKey));
    expect(saved.$snapshot.y).toBe(62);
    expect(saved.usage).toEqual({ x: 48, y: 48 });
    unmount();
    render(
      <AnalyticsPipelines client={{ analytics }} selectedId="snapshot-layout" onSelect={() => {}} />
    );
    const restored = await screen.findByRole('button', { name: 'Select snapshot' });
    fireEvent.keyDown(restored, { key: 'ArrowDown' });
    expect(JSON.parse(localStorage.getItem(storageKey)).$snapshot.y).toBe(70);
    fireEvent.click(screen.getByRole('button', { name: 'Auto arrange nodes' }));
    expect(JSON.parse(localStorage.getItem(storageKey)).$snapshot).toBeUndefined();
    localStorage.removeItem(storageKey);
  });

  it('updates spacing for an untouched automatic canvas layout', async () => {
    const storageKey = 'inspectr.pipeline.canvas.v1.spacing-layout';
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        usage: { x: 48, y: 48 },
        totals: { x: 328, y: 48 }
      })
    );
    const definition = {
      ...pipeline,
      steps: [
        ...pipeline.steps,
        { id: 'totals', type: 'sql', inputs: { usage: 'usage' }, query: 'SELECT * FROM usage' }
      ],
      outputs: [{ step: 'totals', name: 'result' }]
    };
    const analytics = {
      listPipelines: async () => [definition],
      list: async () => [],
      getPipeline: async () => definition,
      listRuns: async () => []
    };
    render(
      <AnalyticsPipelines client={{ analytics }} selectedId="spacing-layout" onSelect={() => {}} />
    );
    const snapshot = await screen.findByRole('button', { name: 'Select snapshot' });
    fireEvent.keyDown(snapshot, { key: 'ArrowDown' });
    const saved = JSON.parse(localStorage.getItem(storageKey));
    expect(saved.totals.x - saved.usage.x).toBe(336);
    expect(saved.$snapshot.x - saved.totals.x).toBe(208 + 128);
    localStorage.removeItem(storageKey);
  });

  it('reuses the request key on retry and opens a completed run', async () => {
    const analytics = {
      listPipelines: async () => [pipeline],
      list: async () => [],
      getPipeline: async () => pipeline,
      listRuns: async () => [],
      getRun: async () => ({ id: 'r1', status: 'succeeded', snapshot_id: 's1' }),
      getSnapshot: async () => ({ id: 's1', name: 'Snapshot' }),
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
    expect(await screen.findByText('Pipeline run Succeeded')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'View run' }));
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
