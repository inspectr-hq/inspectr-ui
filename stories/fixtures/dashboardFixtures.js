import { resolvedWindows } from '../../src/components/dashboards/builder/model.js';
import definition from '../../tests/fixtures/dashboard/monthly.json';
import catalog from '../../tests/fixtures/dashboard/catalog.json';

const endpoints = [
  ['/orders', 420, 96],
  ['/products', 310, 64],
  ['/customers', 180, 82],
  ['/checkout', 140, 210],
  ['/health', 90, 6]
];

const rowsFor = (source) => {
  if (source.type === 'statistics.overview') {
    return [
      {
        total_requests: 1140,
        success_total: 1068,
        error_total: 72,
        success_rate: 0.937,
        error_rate: 0.063,
        average_response_time: 118
      }
    ];
  }
  if (source.type === 'statistics.buckets') {
    return Array.from({ length: 14 }, (_, index) => {
      const requests = 60 + ((index * 37) % 50);
      const errors = Math.round(requests * 0.06);
      return {
        timestamp: new Date(Date.UTC(2026, 10, index + 1)).toISOString(),
        requests,
        success: requests - errors,
        errors,
        avg_ms: 100 + index * 3,
        p50_ms: 80 + index * 2,
        p90_ms: 160 + index * 3,
        p95_ms: 220 + index * 4,
        p99_ms: 400 + index * 6
      };
    });
  }
  return endpoints.map(([path, count, avg]) => ({
    path,
    count,
    avg_ms: avg,
    p95_ms: avg * 2,
    error_count: Math.round(count * 0.05),
    error_rate: 0.05
  }));
};

export const createDashboardClient = ({ mode = 'populated', delay = 0 } = {}) => {
  const wait = async (value) => {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    if (mode === 'error') throw new Error('Dashboard service unavailable');
    return value;
  };
  const record = {
    id: 'monthly',
    revision: 1,
    link: '#dashboards/monthly',
    definition
  };
  const trafficRecord = {
    ...record,
    id: 'traffic',
    link: '#dashboards/traffic',
    definition: {
      ...definition,
      name: 'API Traffic',
      filters: { range: 'last_7_days' },
      sections: definition.sections.map((section) => ({ ...section, tiles: section.tiles.slice(0, 3) }))
    }
  };
  return {
    apiEndpoint: '/storybook',
    dashboards: {
      list: () => wait(mode === 'empty' ? [] : [record, trafficRecord]),
      get: (id) => wait(id === 'traffic' ? trafficRecord : record),
      schema: () => wait(catalog),
      create: async (draft) => ({ ...record, id: 'new', definition: draft }),
      update: async (_id, revision, draft) => ({
        ...record,
        revision: revision + 1,
        definition: draft
      }),
      delete: async () => ({}),
      validate: async () => ({}),
      query: (source, filters) =>
        wait({ columns: catalog.fields, rows: rowsFor(source), window: resolvedWindows(filters) })
    },
    operations: {
      listTags: async () => ({ tags: ['checkout', 'orders'] }),
      listCompact: async (options = {}) => wait({
        operations: [
          { operation_id: 'example-1', method: 'POST', path: '/checkout', status: 503, duration: 210 },
          { operation_id: 'example-2', method: 'GET', path: '/orders', status: 500, duration: 96 },
          ...(!options.statuses ? [
            { operation_id: 'example-3', method: 'GET', path: '/products', status: 200, duration: 64 }
          ] : [])
        ].slice(0, options.limit || 10)
      })
    }
  };
};
