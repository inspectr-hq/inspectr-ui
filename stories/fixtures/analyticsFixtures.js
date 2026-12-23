export const analyticsStoryDatasets = [
  {
    id: 'api-usage',
    name: 'API usage',
    revision: 1,
    definition: { kind: 'statistics', provider: 'statistics.overview', source_parameters: {} },
    parameters: {},
    fields: [
      { name: 'total_requests', type: 'number', unit: 'requests', nullable: true },
      { name: 'success_rate', type: 'number', unit: 'fraction' },
      { name: 'average_response_time', type: 'number', unit: 'ms' }
    ]
  },
  {
    id: 'endpoint-performance',
    name: 'Endpoint performance',
    revision: 3,
    definition: {
      kind: 'sql',
      dialect: 'sqlite',
      sql: 'SELECT path,\n       COUNT(*) AS requests\nFROM operation_metadata\nGROUP BY path'
    },
    parameters: {},
    fields: [
      { name: 'path', type: 'string' },
      { name: 'count', type: 'number' },
      { name: 'avg_ms', type: 'number', unit: 'ms' }
    ]
  },
  {
    id: 'request-trends',
    name: 'Request trends',
    revision: 2,
    definition: {
      kind: 'statistics',
      provider: 'statistics.buckets',
      source_parameters: { interval: 'day' }
    },
    parameters: {},
    fields: [
      { name: 'timestamp', type: 'string' },
      { name: 'requests', type: 'number' }
    ]
  }
];

const datasets = analyticsStoryDatasets;

const snapshot = {
  id: 'monthly-usage',
  name: 'Monthly API Usage',
  created_at: '2026-12-01T10:00:00Z',
  run_id: 'run-1',
  tables: {
    usage: { fields: datasets[1].fields, row_count: 2, coverage: 'unknown' },
    errors: {
      fields: [
        { name: 'path', type: 'string' },
        { name: 'errors', type: 'number' }
      ],
      row_count: 1,
      coverage: 'partial'
    }
  },
  provenance: { source_kind: 'pipeline', source_revision: 1 }
};

const pipeline = {
  id: 'monthly',
  name: 'Monthly API usage',
  revision: 1,
  parameters: { month: { type: 'month', default: 'last_calendar_month' } },
  steps: [
    {
      id: 'usage',
      type: 'dataset',
      dataset_id: 'api-usage',
      parameters: { month: '$params.month' }
    },
    {
      id: 'errors',
      type: 'dataset',
      dataset_id: 'endpoint-performance',
      parameters: { month: '$params.month' }
    },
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

export function createAnalyticsStoryClient({ empty = false } = {}) {
  let saved = empty ? [] : structuredClone(datasets);
  let snapshots = empty
    ? []
    : [
        structuredClone(snapshot),
        {
          ...structuredClone(snapshot),
          id: 'previous-usage',
          name: 'Previous month usage',
          created_at: '2026-11-01T10:00:00Z'
        }
      ];
  let pipelines = empty ? [] : [structuredClone(pipeline)];
  const result = (definition) => {
    const fields =
      definition?.fields ||
      datasets.find((item) => item.definition.kind === definition?.definition?.kind)?.fields ||
      datasets[1].fields;
    const records = fields.some((field) => field.name === 'total_requests')
      ? [{ total_requests: 1140, success_rate: 0.937, average_response_time: 118 }]
      : [
          { path: '/orders', count: 420, avg_ms: 96, timestamp: '2026-11-01', requests: 420 },
          { path: '/products', count: 310, avg_ms: 64, timestamp: '2026-11-02', requests: 310 }
        ];
    const rows = records.map((record) => fields.map((field) => record[field.name] ?? null));
    return { result: { fields, rows }, truncated: false };
  };
  const run = {
    id: 'run-1',
    status: 'succeeded',
    snapshot_id: snapshot.id,
    steps: [
      { id: 'usage', status: 'succeeded', preview: { fields: datasets[0].fields, rows: [[3126]] } }
    ]
  };
  return {
    list: async () => structuredClone(saved),
    get: async (id) => {
      const dataset = saved.find((item) => item.id === id);
      if (!dataset) throw new Error('Dataset not found');
      return structuredClone(dataset);
    },
    discover: async () => ({
      sql_enabled: true,
      operation_metadata: [
        { name: 'operation_id', type: 'string' },
        { name: 'timestamp', type: 'string' },
        { name: 'method', type: 'string' },
        { name: 'path', type: 'string' },
        { name: 'status', type: 'number', nullable: true },
        { name: 'duration_ms', type: 'number', unit: 'ms', nullable: true }
      ]
    }),
    usage: async (id) =>
      !empty && ['api-usage', 'endpoint-performance'].includes(id)
        ? [{ dashboard_id: 'monthly', name: 'Monthly API Usage' }]
        : [],
    preview: async (request) => result(request),
    previewSaved: async (id) => result(saved.find((item) => item.id === id)),
    query: async (id) => result(saved.find((item) => item.id === id)).result,
    create: async (request) => {
      const item = { ...request, id: `dataset-${saved.length + 1}`, revision: 1 };
      saved.push(item);
      return item;
    },
    update: async (id, revision, request) => {
      const item = { ...request, id, revision: revision + 1 };
      saved = saved.map((entry) => (entry.id === id ? item : entry));
      return item;
    },
    delete: async (id) => {
      saved = saved.filter((item) => item.id !== id);
    },
    listSnapshots: async () => structuredClone(snapshots),
    getSnapshot: async (id) => structuredClone(snapshots.find((item) => item.id === id)),
    snapshotUsage: async (id) =>
      !empty && id === snapshot.id ? [{ dashboard_id: 'monthly', name: 'Monthly API Usage' }] : [],
    querySnapshot: async (_, { table }) => ({
      result: {
        fields: snapshot.tables[table].fields,
        rows:
          table === 'usage'
            ? [
                ['/orders', 420, 96],
                ['/products', 310, 64]
              ]
            : [['/api/orders', 3]]
      },
      truncated: false
    }),
    deleteSnapshot: async (id) => {
      snapshots = snapshots.filter((item) => item.id !== id);
    },
    createSnapshot: async (request) => {
      const item = { ...snapshot, ...request, id: `snapshot-${snapshots.length + 1}` };
      snapshots.push(item);
      return item;
    },
    listPipelines: async () => structuredClone(pipelines),
    getPipeline: async (id) => structuredClone(pipelines.find((item) => item.id === id)),
    listRuns: async () => [structuredClone(run)],
    getRun: async () => structuredClone(run),
    validatePipeline: async () => ({ valid: true }),
    previewPipeline: async (_, stepId) => ({
      run_id: 'preview-42',
      status: 'succeeded',
      row_count: 2,
      step: {
        id: stepId,
        status: 'succeeded',
        preview: {
          fields: datasets[1].fields,
          rows: [
            ['/api/orders', 76],
            ['/api/users', 44]
          ]
        }
      }
    }),
    runPipeline: async () => structuredClone(run),
    createPipeline: async (request) => {
      const item = { ...request, id: `pipeline-${pipelines.length + 1}`, revision: 1 };
      pipelines.push(item);
      return item;
    },
    updatePipeline: async (id, revision, request) => {
      const item = { ...request, id, revision: revision + 1 };
      pipelines = pipelines.map((entry) => (entry.id === id ? item : entry));
      return item;
    },
    deletePipeline: async (id) => {
      pipelines = pipelines.filter((item) => item.id !== id);
    }
  };
}
