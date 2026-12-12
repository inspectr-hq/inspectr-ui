import { httpOperations } from './inspectrFixtures.js';

// Copies stay inside the story. Frozen fixtures and production date-range defaults remain intact.
export function createInsightsFixture({ mode = 'populated', delay = 0, longPaths = false } = {}) {
  const today = new Date();
  today.setHours(11, 0, 0, 0);
  const operations =
    mode === 'empty'
      ? []
      : Array.from({ length: 72 }, (_, index) => {
          const base = httpOperations[index % httpOperations.length];
          const time = new Date(
            today.getTime() - Math.floor(index / 24) * 86400000 + (index % 24) * 90000
          );
          const path =
            longPaths && index % 4 === 0
              ? '/v1/organizations/org_acme/projects/proj_checkout/environments/staging/deliveries/delivery_payment_received/attempts/latest'
              : base.request.path;
          const status = index % 4 === 1 ? (index % 16 === 1 ? 504 : 200) : base.response.status;
          return {
            ...base,
            id: `insight-${String(index + 1).padStart(3, '0')}`,
            request: {
              ...base.request,
              timestamp: time.toISOString(),
              path,
              url: new URL(path, base.request.url).href
            },
            response: { ...base.response, status },
            timing: {
              ...base.timing,
              duration: Math.round(base.timing.duration * (0.8 + (index % 5) * 0.1))
            }
          };
        });
  let summaryAttempts = 0;
  const wait = async (value, series = false) => {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    if (mode === 'error' || (mode === 'series-error' && series))
      throw new Error('Analytics service unavailable');
    return value;
  };
  const mean = (items) =>
    items.length
      ? Math.round(items.reduce((sum, op) => sum + op.timing.duration, 0) / items.length)
      : 0;
  const statuses = (value) =>
    value == null ? [] : (Array.isArray(value) ? value : [value]).map(String);
  const matches = (operation, query = {}) => {
    const time = Date.parse(operation.request.timestamp);
    if (query.from || query.since) if (time < Date.parse(query.from || query.since)) return false;
    if (query.to || query.until) if (time > Date.parse(query.to || query.until)) return false;
    for (const [key, value] of [
      ['status', operation.response.status],
      ['method', operation.request.method],
      ['path', operation.request.path],
      ['host', operation.request.server]
    ]) {
      const selected = statuses(query[key] ?? query[`${key}es`] ?? query[`${key}s`]);
      if (selected.length && !selected.includes(String(value))) return false;
    }
    const tags = statuses(query.tag ?? query.tagsAny);
    if (tags.length && !tags.some((tag) => operation.meta.tags.includes(tag))) return false;
    if (query.minDuration != null && operation.timing.duration < query.minDuration) return false;
    if (query.maxDuration != null && operation.timing.duration > query.maxDuration) return false;
    return true;
  };
  const filtered = (query) => operations.filter((operation) => matches(operation, query));
  const groups = new Map();
  operations.forEach((op) => {
    const key = `${op.request.method} ${op.request.path}`;
    groups.set(key, [...(groups.get(key) || []), op]);
  });
  const summaries = Array.from(groups.values()).map((items) => ({
    method: items[0].request.method,
    path: items[0].request.path,
    host: items[0].request.server,
    count: items.length,
    successRate:
      Math.round((items.filter((op) => op.response.status < 400).length / items.length) * 1000) /
      10,
    averageDuration: mean(items),
    p95Duration: Math.max(...items.map((op) => op.timing.duration)),
    latestStatus: items[0].response.status
  }));
  const compact = (op) => ({
    id: op.id,
    method: op.request.method,
    path: op.request.path,
    url: op.request.url,
    timestamp: op.request.timestamp,
    status: op.response.status,
    duration: op.timing.duration,
    server: op.request.server
  });
  const traceId = 'trace-checkout-1042';
  const traceOperations = operations
    .slice(0, 3)
    .map((op) => ({ ...op, operation_id: op.id, trace_id: traceId }));
  const trace = {
    trace_id: traceId,
    operation_count: traceOperations.length,
    first_seen: traceOperations[0]?.request.timestamp,
    last_seen: traceOperations[2]?.request.timestamp,
    sources: ['inspectr-directive']
  };
  const client = {
    operations: {
      summarize: () => {
        if (mode === 'recoverable' && summaryAttempts++ === 0)
          return Promise.reject(new Error('Analytics service unavailable'));
        return wait({
          totals: {
            totalOperations: operations.length,
            totalEndpoints: summaries.length,
            errorCount: operations.filter((op) => op.response.status >= 400).length,
            averageDuration: mean(operations)
          },
          summaries
        });
      },
      getSeries: ({ method, path }) =>
        wait(
          {
            series: operations
              .filter((op) => op.request.method === method && op.request.path === path)
              .slice()
              .sort((a, b) => a.request.timestamp.localeCompare(b.request.timestamp))
              .slice(-6)
              .map((op) => ({ ts: op.request.timestamp, duration: op.timing.duration }))
          },
          true
        ),
      listCompact: (query = {}) => {
        const items = filtered(query).sort((a, b) =>
          b.request.timestamp.localeCompare(a.request.timestamp)
        );
        const totalPages = Math.max(1, Math.ceil(items.length / (query.limit || 50)));
        const page = Math.min(query.page || 1, totalPages);
        return wait({
          operations: items
            .slice((page - 1) * (query.limit || 50), page * (query.limit || 50))
            .map(compact),
          meta: { page, total: items.length, total_pages: totalPages, limit: query.limit || 50 }
        });
      }
    },
    stats: {
      getBuckets: (query) => {
        const buckets = new Map();
        filtered(query).forEach((op) => {
          const day = new Date(op.request.timestamp);
          day.setHours(0, 0, 0, 0);
          const key = day.toISOString();
          const bucket = buckets.get(key) || { timestamp: key, requests: 0, series: {} };
          bucket.requests += 1;
          bucket.series[op.response.status] = (bucket.series[op.response.status] || 0) + 1;
          buckets.set(key, bucket);
        });
        return wait({ data: Array.from(buckets.values()).reverse(), meta: { interval: 'day' } });
      },
      aggregateBy: (dimension, query) => {
        const counts = new Map();
        filtered(query).forEach((op) => {
          const values =
            dimension === 'tag'
              ? op.meta.tags
              : [
                  dimension === 'status'
                    ? op.response.status
                    : dimension === 'method'
                      ? op.request.method
                      : dimension === 'path'
                        ? op.request.path
                        : op.request.server
                ];
          values.forEach((value) => counts.set(value, (counts.get(value) || 0) + 1));
        });
        return wait({ data: { rows: Array.from(counts, ([key, count]) => ({ key, count })) } });
      }
    },
    traces: {
      list: () =>
        wait({
          traces: traceOperations.length ? [trace] : [],
          meta: { page: 1, total: traceOperations.length ? 1 : 0, total_pages: 1 }
        }),
      get: () =>
        wait({
          trace,
          operations: traceOperations,
          meta: { page: 1, total: traceOperations.length, total_pages: 1 }
        })
    }
  };
  return { operations, client };
}
