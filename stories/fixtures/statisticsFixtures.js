// Current-date review data. Historical chart/screenshot fixtures stay unchanged.
export function createStatisticsClient({ mode = 'populated', delay = 0 } = {}) {
  let cleared = false;
  let failedOnce = false;
  const tags = ['env:production', 'env:staging', 'source:webhook'];
  const wait = async (value) => {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    return structuredClone(value);
  };
  const bucketTime = (timestamp, interval = 'hour') => {
    const date = new Date(timestamp);
    date.setUTCMinutes(0, 0, 0);
    if (interval !== 'hour') date.setUTCHours(0);
    if (interval === 'week') date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    if (interval === 'month') date.setUTCDate(1);
    return date.toISOString();
  };
  const dataset = (options = {}) => {
    const now = Date.now();
    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);
    const from = Date.parse(options.from || midnight.toISOString());
    const to = Math.min(Date.parse(options.to || new Date(now).toISOString()), now);
    const step = 3600000;
    const factor =
      { 'env:production': 1, 'env:staging': 0.35, 'source:webhook': 0.22 }[options.tag] || 1.5;
    const empty = mode === 'empty' || cleared || from > to;
    const count = empty ? 0 : Math.min(48, Math.max(1, Math.ceil((to - from) / step)));
    let rows = Array.from({ length: count }, (_, index) => {
      const requests = Math.round((110 + ((index * 37) % 140)) * factor);
      const errors =
        mode === 'zero' ? 0 : Math.round(requests * (options.tag === 'env:staging' ? 0.01 : 0.04));
      const redirects = Math.round(requests * 0.03);
      const avg =
        mode === 'missing-metrics'
          ? null
          : mode === 'zero'
            ? 0
            : Math.round((144 + ((index * 17) % 90)) * (options.tag === 'env:staging' ? 0.65 : 1));
      return {
        timestamp: new Date(Math.max(from, to - count * step) + index * step).toISOString(),
        requests,
        series: {
          '2xx': requests - errors - redirects,
          '3xx': redirects,
          '4xx': Math.floor(errors * 0.7),
          '5xx': errors - Math.floor(errors * 0.7)
        },
        avg_ms: avg,
        min_ms: avg == null ? null : Math.round(avg * 0.2),
        max_ms: avg == null ? null : Math.round(avg * 3.4),
        p50_ms: avg == null ? null : Math.round(avg * 0.75),
        p90_ms: avg == null ? null : Math.round(avg * 1.5),
        p95_ms: avg == null ? null : Math.round(avg * 2.2),
        p99_ms: avg == null ? null : Math.round(avg * 3.1)
      };
    });
    const total = rows.reduce((sum, row) => sum + row.requests, 0);
    const errors = rows.reduce((sum, row) => sum + row.series['4xx'] + row.series['5xx'], 0);
    const average =
      !rows.length || mode === 'missing-metrics'
        ? null
        : rows.reduce((sum, row) => sum + row.avg_ms * row.requests, 0) / total;
    if (options.interval && options.interval !== 'hour') {
      const grouped = new Map();
      rows.forEach((row) => {
        const timestamp = bucketTime(row.timestamp, options.interval);
        const previous = grouped.get(timestamp);
        if (!previous) {
          grouped.set(timestamp, { ...row, timestamp, series: { ...row.series } });
          return;
        }
        const requests = previous.requests + row.requests;
        previous.avg_ms =
          row.avg_ms == null
            ? null
            : (previous.avg_ms * previous.requests + row.avg_ms * row.requests) / requests;
        previous.requests = requests;
        Object.keys(row.series).forEach((key) => {
          previous.series[key] += row.series[key];
        });
        previous.min_ms = row.min_ms == null ? null : Math.min(previous.min_ms, row.min_ms);
        previous.max_ms = row.max_ms == null ? null : Math.max(previous.max_ms, row.max_ms);
        for (const [key, ratio] of [
          ['p50_ms', 0.75],
          ['p90_ms', 1.5],
          ['p95_ms', 2.2],
          ['p99_ms', 3.1]
        ]) {
          previous[key] = previous.avg_ms == null ? null : Math.round(previous.avg_ms * ratio);
        }
      });
      rows = [...grouped.values()];
    } else rows = rows.map((row) => ({ ...row, timestamp: bucketTime(row.timestamp) }));
    return { rows, total, errors, average };
  };
  const failHttp = (options) => {
    if (mode === 'error' || (mode === 'comparison-error' && options.tag === 'env:production'))
      throw new Error('Statistics service unavailable. Try again.');
    if (mode === 'recoverable-error' && !failedOnce) {
      failedOnce = true;
      throw new Error('The statistics request failed. Retry to reconnect.');
    }
  };
  const mcp = (options) =>
    dataset({ ...options, interval: 'hour' }).rows.map((row, index) => {
      const count = Math.round(row.requests * 0.18);
      const request_tokens = count * (180 + index * 3);
      const response_tokens = count * (340 + index * 5);
      return {
        timestamp: row.timestamp,
        count,
        request_tokens,
        response_tokens,
        total_tokens: request_tokens + response_tokens
      };
    });
  const mcpCategories = {
    tool: ['lookup_inventory', 'get_order'],
    resource: ['catalog://products', 'orders://recent'],
    prompt: ['summarize_order', 'review_payment']
  };
  const mcpSeries = (row, group) => {
    const ratio = { tool: 0.7, resource: 0.2, prompt: 0.1 }[group];
    const names = mcpCategories[group];
    const count =
      group === 'prompt'
        ? row.count - Math.floor(row.count * 0.7) - Math.floor(row.count * 0.2)
        : Math.floor(row.count * ratio);
    const first = Math.ceil(count * 0.65);
    return Object.fromEntries(
      names.map((name, index) => {
        const calls = index === 0 ? first : count - first;
        const request_tokens = row.count ? calls * (row.request_tokens / row.count) : 0;
        const response_tokens = row.count ? calls * (row.response_tokens / row.count) : 0;
        return [
          name,
          {
            count: calls,
            request_tokens,
            response_tokens,
            total_tokens: request_tokens + response_tokens
          }
        ];
      })
    );
  };
  return {
    stats: {
      getOverview: async (options = {}) => {
        failHttp(options);
        const { total, errors, average, rows } = dataset(options);
        return wait({
          data: {
            total_requests: total,
            average_response_time: average,
            average_errors: rows.length ? errors / rows.length : null,
            success_rate: total ? (total - errors) / total : null,
            error_rate: total ? errors / total : null
          }
        });
      },
      getBuckets: (options) => wait({ data: dataset(options).rows }),
      aggregateBy: (dimension, options = {}) => {
        const { total, rows, errors } = dataset(options);
        if (dimension === 'method')
          return wait({
            data: {
              rows: total
                ? [
                    { method: 'GET', count: Math.round(total * 0.55) },
                    { method: 'POST', count: Math.floor(total * 0.35) },
                    {
                      method: 'PUT',
                      count: total - Math.round(total * 0.55) - Math.floor(total * 0.35)
                    }
                  ]
                : []
            }
          });
        if (dimension === 'status')
          return wait({
            data: {
              rows: total
                ? ['2xx', '3xx', '4xx', '5xx'].map((key, index) => ({
                    status: [200, 302, 404, 500][index],
                    count: rows.reduce((sum, row) => sum + row.series[key], 0)
                  }))
                : []
            }
          });
        const paths = ['/v1/checkouts', '/v2/stock', '/webhooks/payments', '/v1/orders'];
        const latencies = [412, 3024, 188, 260];
        const amounts = [0.4, 0.28, 0.22, 0.1].map((share) =>
          Math.floor((options.statusClass ? errors : total) * share)
        );
        const pathsData = total
          ? paths.map((path, index) => ({
              path,
              count: amounts[index],
              p95_ms:
                mode === 'missing-metrics'
                  ? null
                  : mode === 'zero'
                    ? 0
                    : Math.round(latencies[index] * (options.tag === 'env:staging' ? 0.65 : 1))
            }))
          : [];
        const key = options.order?.includes('p95_ms') ? 'p95_ms' : 'count';
        pathsData.sort((a, b) =>
          options.order?.startsWith('+') ? a[key] - b[key] : b[key] - a[key]
        );
        return wait({ data: { rows: pathsData } });
      },
      getBucketsGroup: (_dimension, options) => {
        const { rows } = dataset(options);
        return wait({
          data: rows.map((row) => ({
            timestamp: row.timestamp,
            series: {
              HTTPS: { count: Math.round(row.requests * 0.94) },
              HTTP: { count: row.requests - Math.round(row.requests * 0.94) }
            }
          }))
        });
      },
      getMcpOperations: (options = {}) => {
        if (mode === 'mcp-error')
          return Promise.reject(new Error('MCP statistics temporarily unavailable'));
        const rows = mcp(options);
        const total = rows.reduce(
          (sum, row) => ({
            count: sum.count + row.count,
            request_tokens: sum.request_tokens + row.request_tokens,
            response_tokens: sum.response_tokens + row.response_tokens,
            total_tokens: sum.total_tokens + row.total_tokens
          }),
          { count: 0, request_tokens: 0, response_tokens: 0, total_tokens: 0 }
        );
        const grouped = Object.fromEntries(
          Object.keys(mcpCategories).map((group) => {
            const values = {};
            rows.forEach((row) =>
              Object.entries(mcpSeries(row, group)).forEach(([name, stats]) => {
                const previous = values[name] || {
                  count: 0,
                  request_tokens: 0,
                  response_tokens: 0,
                  total_tokens: 0
                };
                values[name] = Object.fromEntries(
                  Object.keys(previous).map((key) => [key, previous[key] + stats[key]])
                );
              })
            );
            return [group, values];
          })
        );
        const by_category = Object.fromEntries(
          Object.entries(grouped).map(([group, values]) => [
            group,
            Object.values(values).reduce(
              (sum, value) =>
                Object.fromEntries(Object.keys(sum).map((key) => [key, sum[key] + value[key]])),
              { count: 0, request_tokens: 0, response_tokens: 0, total_tokens: 0 }
            )
          ])
        );
        return wait({
          data: {
            total,
            by_tool: grouped.tool,
            by_resource: grouped.resource,
            by_prompt: grouped.prompt,
            by_category,
            by_method: {
              'tools/call': by_category.tool,
              'resources/read': by_category.resource,
              'prompts/get': by_category.prompt
            },
            by_session: total.count ? { 'mcp-session-checkout': total } : {}
          }
        });
      },
      getMcpBuckets: (options = {}) => {
        if (mode === 'mcp-error')
          return Promise.reject(new Error('MCP statistics temporarily unavailable'));
        const rows = mcp(options);
        const buckets = new Map();
        rows.forEach((row) => {
          const timestamp = bucketTime(row.timestamp, options.interval);
          const grouped = options.group && mcpCategories[options.group];
          const target =
            buckets.get(timestamp) ||
            (grouped
              ? { timestamp, series: {} }
              : { timestamp, count: 0, request_tokens: 0, response_tokens: 0, total_tokens: 0 });
          if (grouped)
            Object.entries(mcpSeries(row, options.group)).forEach(([name, stats]) => {
              const previous = target.series[name] || {
                count: 0,
                request_tokens: 0,
                response_tokens: 0,
                total_tokens: 0
              };
              target.series[name] = Object.fromEntries(
                Object.keys(previous).map((key) => [key, previous[key] + stats[key]])
              );
            });
          else
            for (const key of ['count', 'request_tokens', 'response_tokens', 'total_tokens'])
              target[key] += row[key];
          buckets.set(timestamp, target);
        });
        return wait({ data: [...buckets.values()] });
      },
      deleteOperations: async () => {
        if (mode === 'clear-error') throw new Error('Statistics could not be cleared. Try again.');
        cleared = true;
        return wait({});
      }
    },
    operations: { listTags: () => wait({ tags: mode === 'empty' ? [] : tags }) }
  };
}
