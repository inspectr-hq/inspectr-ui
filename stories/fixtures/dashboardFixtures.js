import { resolvedWindows } from '../../src/components/dashboards/builder/model.js';
import definition from '../../tests/fixtures/dashboard/monthly.json';
import catalog from '../../tests/fixtures/dashboard/catalog.json';
import { analyticsStoryDatasets } from './analyticsFixtures.js';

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
        success_rate: (requests - errors) / requests,
        error_rate: errors / requests,
        avg_ms: 100 + index * 3,
        p50_ms: 80 + index * 2,
        p90_ms: 160 + index * 3,
        p95_ms: 220 + index * 4,
        p99_ms: 400 + index * 6
      };
    });
  }
  if (source.type === 'statistics.weekly_pattern') {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    return days.flatMap((weekday, day) =>
      Array.from({ length: 24 }, (_, hour) => {
        const daytime = Math.max(0, Math.sin(((hour - 6) / 14) * Math.PI));
        const requests = Math.round((day < 5 ? 160 : 40) * daytime) + ((hour * 7 + day) % 9);
        const errors = Math.round(requests * 0.06);
        return {
          weekday,
          hour: String(hour).padStart(2, '0'),
          requests,
          avg_requests: requests / 4,
          success: requests - errors,
          errors,
          success_rate: requests ? (requests - errors) / requests : null,
          error_rate: requests ? errors / requests : null,
          avg_ms: requests ? 90 + daytime * 60 : null
        };
      })
    );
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

export const createDashboardClient = ({
  mode = 'populated',
  delay = 0,
  analytics = false,
  snapshotBindings = false
} = {}) => {
  const framedDefinition = structuredClone(definition);
  const savedCatalog = structuredClone(catalog);
  savedCatalog.savedDatasets = {
    'requests-by-path-and-method': {
      id: 'requests-by-path-and-method',
      name: 'Requests by path and method',
      fields: [
        { name: 'path', type: 'string' },
        { name: 'method', type: 'string' },
        { name: 'count', type: 'number' }
      ]
    }
  };
  if (analytics) {
    framedDefinition.datasets.overview.source = {
      type: 'dataset',
      parameters: { dataset_id: 'api-usage', values: {} }
    };
    framedDefinition.datasets.endpoints.source = {
      type: 'dataset',
      parameters: { dataset_id: 'endpoint-performance', values: {} }
    };
    Object.assign(
      savedCatalog.savedDatasets,
      Object.fromEntries(analyticsStoryDatasets.map((item) => [item.id, item]))
    );
  }
  const snapshot = {
    id: 'monthly-usage',
    name: 'Monthly API usage',
    created_at: '2026-12-01T10:00:00Z',
    tables: {
      usage: {
        window: { from: '2026-11-01T00:00:00Z', to: '2026-12-01T00:00:00Z' },
        fields: analyticsStoryDatasets[1].fields
      }
    }
  };
  if (analytics || snapshotBindings) {
    framedDefinition.datasets.closed_month = {
      source: { type: 'snapshot', parameters: { snapshot_id: 'monthly-usage', output: 'usage' } }
    };
    framedDefinition.sections[0].tiles.find((tile) => tile.id === 'table').dataset = 'closed_month';
    savedCatalog.savedSnapshots = { [snapshot.id]: snapshot };
  }
  const wait = async (value) => {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    if (mode === 'error') throw new Error('Dashboard service unavailable');
    return value;
  };
  const record = {
    id: 'monthly',
    revision: 1,
    link: '#dashboards/monthly',
    definition: analytics || snapshotBindings ? framedDefinition : definition
  };
  const trafficRecord = {
    ...record,
    id: 'traffic',
    link: '#dashboards/traffic',
    definition: {
      ...definition,
      name: 'API Traffic',
      filters: { range: 'last_7_days' },
      sections: definition.sections.map((section) => ({
        ...section,
        tiles: section.tiles.slice(0, 3)
      }))
    }
  };
  return {
    apiEndpoint: '/storybook',
    dashboards: {
      list: () => wait(mode === 'empty' ? [] : [record, trafficRecord]),
      get: (id) => wait(id === 'traffic' ? trafficRecord : record),
      schema: () => wait(savedCatalog),
      create: async (draft) => ({ ...record, id: 'new', definition: draft }),
      update: async (_id, revision, draft) => ({
        ...record,
        revision: revision + 1,
        definition: draft
      }),
      delete: async () => ({}),
      validate: async () => ({}),
      query: (source, filters) => {
        const rows =
          source.type === 'dataset' &&
          source.parameters?.dataset_id === 'requests-by-path-and-method'
            ? endpoints.flatMap(([path, count]) => [
                { path, method: 'GET', count: Math.round(count * 0.8) },
                { path, method: 'POST', count: Math.round(count * 0.2) }
              ])
            : source.type === 'dataset' && source.parameters?.dataset_id === 'api-usage'
              ? rowsFor({ type: 'statistics.overview' })
              : ['dataset', 'snapshot'].includes(source.type)
                ? rowsFor({ type: 'statistics.aggregate' })
                : rowsFor(source);
        const window =
          source.type === 'snapshot' ? snapshot.tables.usage.window : resolvedWindows(filters);
        return wait({ columns: catalog.fields, rows, window });
      }
    },
    analytics: {
      list: () => wait(mode === 'empty' ? [] : structuredClone(analyticsStoryDatasets)),
      listSnapshots: () => wait([snapshot]),
      getSnapshot: (id) => wait(id === snapshot.id ? snapshot : null)
    },
    operations: {
      listTags: async () => ({ tags: ['checkout', 'orders'] }),
      listCompact: async (options = {}) =>
        wait({
          operations: [
            {
              operation_id: 'example-1',
              method: 'POST',
              path: '/checkout',
              status: 503,
              duration: 210
            },
            {
              operation_id: 'example-2',
              method: 'GET',
              path: '/orders',
              status: 500,
              duration: 96
            },
            ...(!options.statuses
              ? [
                  {
                    operation_id: 'example-3',
                    method: 'GET',
                    path: '/products',
                    status: 200,
                    duration: 64
                  }
                ]
              : [])
          ].slice(0, options.limit || 10)
        })
    }
  };
};
