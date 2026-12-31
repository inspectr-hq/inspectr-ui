import { newId } from '../dashboards/builder/model.js';

export function newMonthlyUsageExample(now = new Date()) {
  const suffix = now.toISOString().replace(/[-:]/g, '').slice(0, 15);
  return { name: `Monthly API usage ${suffix}`, requestKey: newId() };
}

export function exampleDataset(name) {
  // The backend applies the resolved month to the source window. Reference the
  // bound parameter so SQLite accepts the supplied named argument as well.
  return {
    name: `${name} endpoints`,
    definition: {
      kind: 'sql',
      dialect: 'sqlite',
      sql: 'SELECT path, COUNT(*) AS requests FROM operation_metadata WHERE :month IS NOT NULL AND :month_offset IS NOT NULL GROUP BY path ORDER BY requests DESC'
    },
    parameters: {
      month: { type: 'month', default: 'last_calendar_month' },
      month_offset: { type: 'number', default: 0 }
    },
    fields: [
      { name: 'path', type: 'category', nullable: true },
      { name: 'requests', type: 'number', nullable: false }
    ]
  };
}

export function examplePipeline(name, datasetId) {
  return {
    name: `${name} pipeline`,
    parameters: { month: { type: 'month', default: 'last_calendar_month' } },
    steps: [
      {
        id: 'current_usage',
        type: 'dataset',
        dataset_id: datasetId,
        parameters: { month: '$params.month', month_offset: 0 }
      },
      {
        id: 'previous_usage',
        type: 'dataset',
        dataset_id: datasetId,
        parameters: { month: '$params.month', month_offset: -1 }
      },
      {
        id: 'comparison',
        type: 'sql',
        dialect: 'sqlite',
        inputs: { c: 'current_usage', p: 'previous_usage' },
        query:
          'SELECT c.path, c.requests AS current_requests, p.requests AS previous_requests FROM c LEFT JOIN p ON c.path = p.path ORDER BY c.requests DESC',
        parameters: {}
      }
    ],
    outputs: [
      { step: 'current_usage', name: 'endpoints' },
      { step: 'previous_usage', name: 'previous_endpoints' },
      { step: 'comparison', name: 'comparison' }
    ]
  };
}

export function exampleDashboard(name, datasetId, snapshotId) {
  return {
    schema_version: 1,
    name,
    filters: { range: 'last_calendar_month' },
    datasets: {
      live: { source: { type: 'dataset', parameters: { dataset_id: datasetId, values: {} } } },
      frozen: {
        source: { type: 'snapshot', parameters: { snapshot_id: snapshotId, output: 'comparison' } }
      }
    },
    sections: [
      {
        id: newId(),
        title: 'Endpoint usage',
        columns: 2,
        tiles: [
          {
            id: newId(),
            type: 'bar_list',
            title: 'Live monthly usage',
            dataset: 'live',
            bindings: { category: 'path', value: 'requests' }
          },
          {
            id: newId(),
            type: 'table',
            title: 'Monthly comparison',
            dataset: 'frozen',
            bindings: { columns: ['path', 'current_requests', 'previous_requests'] }
          }
        ]
      }
    ]
  };
}

// Keep completed IDs and the request key so a retry resumes the same example.
export async function createMonthlyUsageExample(
  client,
  previous,
  onProgress,
  wait = () => new Promise((resolve) => setTimeout(resolve, 1000))
) {
  const progress = { ...previous };
  const publish = () => onProgress({ ...progress });
  if (!progress.datasetId) {
    const dataset = await client.analytics.create(exampleDataset(progress.name));
    progress.datasetId = dataset.id;
    publish();
  }
  if (!progress.pipelineId) {
    const pipeline = await client.analytics.createPipeline(
      examplePipeline(progress.name, progress.datasetId)
    );
    progress.pipelineId = pipeline.id;
    publish();
  }
  if (!progress.snapshotId) {
    let run = progress.runId
      ? await client.analytics.getRun(progress.runId)
      : await client.analytics.runPipeline(progress.pipelineId, {
          parameters: {},
          idempotency_key: progress.requestKey
        });
    progress.runId = run.id;
    publish();
    for (let attempt = 0; ['queued', 'running'].includes(run.status) && attempt < 60; attempt++) {
      await wait();
      run = await client.analytics.getRun(run.id);
    }
    if (['failed', 'cancelled', 'interrupted'].includes(run.status)) {
      delete progress.runId;
      progress.requestKey = newId();
      publish();
      throw new Error(
        run.error ||
          (run.status === 'interrupted'
            ? 'The pipeline was interrupted. Retry to start a new run.'
            : 'The pipeline failed. Retry to start a new run.')
      );
    }
    if (run.status !== 'succeeded' || !run.snapshot_id)
      throw new Error('The pipeline is still running. Retry to check its status.');
    progress.snapshotId = run.snapshot_id;
    publish();
  }
  if (!progress.dashboardId) {
    const dashboard = await client.dashboards.create(
      exampleDashboard(progress.name, progress.datasetId, progress.snapshotId)
    );
    progress.dashboardId = dashboard.id;
    publish();
  }
  return progress;
}
