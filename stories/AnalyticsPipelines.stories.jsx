import React, { useMemo, useState } from 'react';
import { within } from '@testing-library/dom';
import { userEvent } from 'storybook/test';
import AnalyticsPipelines from '../src/components/analytics/AnalyticsPipelines.jsx';

const pipeline = {
  id: 'monthly',
  name: 'Monthly API usage',
  revision: 1,
  parameters: { month: { type: 'month', default: 'last_calendar_month' } },
  steps: [
    { id: 'usage', type: 'dataset', dataset_id: 'usage', parameters: { month: '$params.month' } },
    { id: 'errors', type: 'dataset', dataset_id: 'errors', parameters: { month: '$params.month' } },
    {
      id: 'totals',
      type: 'sql',
      dialect: 'sqlite',
      inputs: { usage: 'usage', errors: 'errors' },
      query:
        'SELECT usage.requests, COALESCE(errors.errors, 0) AS errors FROM usage LEFT JOIN errors ON usage.path = errors.path'
    }
  ],
  outputs: [{ step: 'totals', name: 'totals' }]
};
const run = {
  id: 'run-1',
  status: 'succeeded',
  snapshot_id: 'snapshot-1',
  steps: [
    { id: 'usage', status: 'succeeded', preview: { fields: [{ name: 'requests' }], rows: [[42]] } }
  ]
};
export default { title: 'Analytics/Pipelines', component: AnalyticsPipelines };
export const Editor = {
  render: (args) => <InteractivePipeline {...args} />,
  args: {
    selectedId: pipeline.id,
    onSelect: () => {},
    client: {
      analytics: {
        listPipelines: async () => [pipeline],
        list: async () => [
          {
            id: 'usage',
            name: 'API usage',
            definition: { kind: 'sql' },
            fields: [
              { name: 'path', type: 'string' },
              { name: 'requests', type: 'number', unit: 'requests' }
            ]
          },
          {
            id: 'errors',
            name: 'HTTP errors',
            definition: { kind: 'sql' },
            fields: [
              { name: 'path', type: 'string' },
              { name: 'errors', type: 'number', unit: 'requests' }
            ]
          }
        ],
        previewSaved: async (id) => ({
          result: {
            fields: [
              { name: 'path', type: 'string' },
              { name: id === 'usage' ? 'requests' : 'errors', type: 'number' }
            ],
            rows: [
              ['/orders', id === 'usage' ? 420 : 8],
              ['/checkout', id === 'usage' ? 140 : 12]
            ]
          }
        }),
        getPipeline: async () => pipeline,
        listRuns: async () => [run],
        getRun: async () => run,
        validatePipeline: async () => ({ valid: true }),
        previewPipeline: async (_definition, stepId) => ({
          run_id: 'preview-42',
          status: 'succeeded',
          row_count: 2,
          step: {
            id: stepId,
            status: 'succeeded',
            preview: {
              fields: [{ name: 'requests', type: 'number' }],
              rows: [[42], [58]]
            }
          }
        }),
        runPipeline: async () => run
      }
    }
  }
};

function InteractivePipeline({ selectedId: initialId, ...args }) {
  const [selectedId, setSelectedId] = useState(initialId);
  const [schedules] = useState(() => new Map());
  const client = useMemo(
    () => ({
      ...args.client,
      analytics: {
        ...args.client.analytics,
        listPipelineTriggers: async (id) => [...(schedules.get(id) || [])],
        previewPipelineTrigger: async () => [
          '2027-01-01T05:00:00Z',
          '2027-02-01T05:00:00Z',
          '2027-03-01T05:00:00Z'
        ],
        createPipelineTrigger: async (id, request) => {
          const item = {
            ...request,
            id: 'schedule-' + (schedules.get(id)?.length || 0),
            revision: 1
          };
          schedules.set(id, [...(schedules.get(id) || []), item]);
          return item;
        },
        updatePipelineTrigger: async (id, triggerId, revision, request) => {
          schedules.set(
            id,
            (schedules.get(id) || []).map((item) =>
              item.id === triggerId ? { ...item, ...request, revision: revision + 1 } : item
            )
          );
        },
        deletePipelineTrigger: async (id, triggerId) => {
          schedules.set(
            id,
            (schedules.get(id) || []).filter((item) => item.id !== triggerId)
          );
        }
      }
    }),
    [args.client, schedules]
  );
  return (
    <AnalyticsPipelines
      {...args}
      client={client}
      selectedId={selectedId}
      onSelect={setSelectedId}
    />
  );
}

export const CanvasNodePreview = {
  ...Editor,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Preview step totals' }));
    await canvas.findByText('2 rows shown');
  }
};

export const Library = {
  args: { ...Editor.args, selectedId: undefined },
  render: (args) => <InteractivePipeline {...args} />
};

export const DuplicatePipeline = {
  ...Editor,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Duplicate pipeline' }));
    await canvas.findByText('Pipeline copy · Save to create a new pipeline');
  }
};

export const ConnectionInputs = {
  ...Editor,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Edit connection usage to totals' })
    );
    await canvas.findByRole('complementary', { name: 'Connection inputs' });
  }
};

export const MultipleOutputs = {
  ...Editor,
  args: {
    ...Editor.args,
    client: {
      analytics: {
        ...Editor.args.client.analytics,
        getPipeline: async () => ({
          ...pipeline,
          outputs: [
            { step: 'totals', name: 'totals' },
            { step: 'errors', name: 'http_errors' }
          ]
        })
      }
    }
  }
};

async function openFirstStepTab(canvasElement, tabName) {
  const canvas = within(canvasElement);
  const step = await canvas.findByRole('button', { name: 'Step 1: usage' });
  await userEvent.click(step);
  const tab = await canvas.findByRole('tab', { name: tabName });
  await userEvent.click(tab);
  return canvas;
}

export const StepOneSettings = {
  args: Editor.args,
  render: Editor.render,
  play: async ({ canvasElement }) => {
    const canvas = await openFirstStepTab(canvasElement, 'Settings');
    await canvas.findByLabelText('Step ID');
  }
};

export const StepOnePreview = {
  args: Editor.args,
  render: Editor.render,
  play: async ({ canvasElement }) => {
    const canvas = await openFirstStepTab(canvasElement, 'Preview');
    await userEvent.click(await canvas.findByRole('button', { name: 'Run preview' }));
    await canvas.findByText('2 rows shown');
  }
};

export const InputStepPreviewMessages = {
  args: Editor.args,
  render: Editor.render,
  play: async ({ canvasElement }) => {
    const canvas = await openFirstStepTab(canvasElement, 'Preview');
    await userEvent.click(await canvas.findByRole('button', { name: 'Run preview' }));
    await canvas.findByText('2 rows shown');
    await userEvent.click(canvas.getByRole('tab', { name: 'Messages' }));
    await canvas.findByText('Preview completed');
  }
};

export const SqlVirtualTables = {
  parameters: {
    docs: {
      description: {
        story:
          'Step 3 uses the SQL aliases usage and errors for the earlier dataset steps. The aliases can be edited in Available tables beside the SQL editor.'
      }
    }
  },
  args: {
    ...Editor.args,
    client: {
      analytics: {
        ...Editor.args.client.analytics,
        getPipeline: async () => ({
          ...pipeline,
          steps: pipeline.steps.map((step) =>
            step.id === 'totals'
              ? {
                  ...step,
                  query:
                    'SELECT usage.path,\n       usage.requests,\n       COALESCE(errors.errors, 0) AS errors\nFROM usage\nLEFT JOIN errors ON usage.path = errors.path'
                }
              : step
          )
        })
      }
    }
  },
  render: Editor.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Step 3: totals' }));
    await userEvent.click(await canvas.findByRole('tab', { name: 'Settings' }));
    await canvas.findByLabelText('SQL query');
    const selectedStep = await canvas.findByText('Selected step');
    selectedStep.scrollIntoView?.({ block: 'start' });
  }
};

export const RunSqlStep = {
  ...SqlVirtualTables,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Step 3: totals' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Run query' }));
    await canvas.findByText('2 rows shown');
  }
};

export const SqlChain = {
  render: Editor.render,
  args: {
    ...Editor.args,
    client: {
      analytics: {
        ...Editor.args.client.analytics,
        getPipeline: async () => ({
          ...pipeline,
          steps: [
            ...pipeline.steps,
            {
              id: 'rates',
              type: 'sql',
              dialect: 'sqlite',
              inputs: { totals: 'totals' },
              query: 'SELECT requests, errors FROM totals'
            }
          ],
          outputs: [{ step: 'rates', name: 'rates' }]
        })
      }
    }
  }
};

const historyRuns = [
  {
    ...run,
    id: 'may-001',
    context: { started_at: '2026-12-21T10:28:14Z' },
    finished_at: '2026-12-21T10:28:14.142Z',
    trigger: 'Manual',
    definition: { pipeline },
    steps: [
      {
        id: 'usage',
        status: 'succeeded',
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
      },
      {
        id: 'errors',
        status: 'succeeded',
        preview: { fields: [{ name: 'errors', type: 'number' }], rows: [[2]] }
      },
      {
        id: 'totals',
        status: 'succeeded',
        preview: { fields: [{ name: 'requests', type: 'number' }], rows: [[42], [18]] }
      }
    ]
  },
  {
    id: 'may-002',
    status: 'failed',
    context: { started_at: '2026-12-21T10:15:00Z' },
    finished_at: '2026-12-21T10:15:00.231Z',
    definition: { pipeline },
    error: 'Dataset unavailable.',
    steps: [
      { id: 'usage', status: 'succeeded' },
      { id: 'errors', status: 'failed', error: 'Dataset unavailable.' }
    ]
  },
  { id: 'apr-001', status: 'cancelled', steps: [] }
];

export const RunHistory = {
  args: {
    ...Editor.args,
    client: {
      analytics: {
        ...Editor.args.client.analytics,
        listRuns: async () => historyRuns,
        getRun: async (id) => historyRuns.find((item) => item.id === id),
        getSnapshot: async () => ({
          name: 'Monthly API usage snapshot',
          tables: { totals: { row_count: 2 } }
        })
      }
    }
  },
  render: Editor.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = await canvas.findByText('Run history');
    await userEvent.click(await canvas.findByRole('button', { name: /may-001/ }));
    await canvas.findByText('Execution steps');
    heading.scrollIntoView?.({ block: 'start' });
  }
};

export const PublishedOutputPreview = {
  args: Editor.args,
  render: Editor.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const output = await canvas.findByRole('region', { name: 'Snapshot table 1' });
    const outputCanvas = within(output);
    await userEvent.click(outputCanvas.getByRole('button', { name: 'Preview output' }));
    await userEvent.click(outputCanvas.getByRole('button', { name: 'Run preview' }));
    await outputCanvas.findByText('2 rows shown');
    output.scrollIntoView?.({ block: 'start' });
  }
};

export const SnapshotNodePreview = {
  args: Editor.args,
  render: Editor.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Preview snapshot outputs' }));
    const output = within(await canvas.findByRole('region', { name: 'Snapshot table 1' }));
    await output.findByText('2 rows shown');
    output.getByRole('region', { name: 'Preview results' }).scrollIntoView?.({ block: 'center' });
  }
};

export const ConnectionInputsReadOnlyAliases = {
  ...Editor,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Edit connection usage to totals' })
    );
    const panel = within(await canvas.findByRole('complementary', { name: 'Connection inputs' }));
    panel
      .getByRole('combobox', { name: 'Input step for usage' })
      .scrollIntoView?.({ block: 'center' });
  }
};
