import { useEffect, useMemo, useState } from 'react';
import { queryKey } from './model.js';

export function useDashboardData(client, definition, filters, refresh = 0) {
  const requestKey = JSON.stringify([definition?.datasets || {}, filters, client?.apiEndpoint]);
  const requests = useMemo(() => {
    const [datasets, resolvedFilters, endpoint] = JSON.parse(requestKey);
    const now = new Date();
    const grouped = new Map();
    for (const [id, dataset] of Object.entries(datasets)) {
      const source = dataset.source;
      if (!source) continue;
      const comparison = source.type === 'statistics.overview';
      const key = queryKey(source, resolvedFilters || {}, comparison, endpoint, now);
      if (!grouped.has(key)) grouped.set(key, { source, comparison, ids: [] });
      grouped.get(key).ids.push(id);
    }
    return { groups: [...grouped.values()], asOf: now.toISOString() };
  }, [requestKey, refresh]);
  const [results, setResults] = useState({});
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!client || !filters) return undefined;
    const controller = new AbortController();
    setResults(
      Object.fromEntries(
        requests.groups.flatMap(({ ids }) => ids.map((id) => [id, { loading: true }]))
      )
    );
    const queue = [...requests.groups];
    const run = async () => {
      while (queue.length && !controller.signal.aborted) {
        const { source, comparison, ids } = queue.shift();
        let result;
        try {
          result = await client.dashboards.query(
            source,
            filters,
            comparison,
            controller.signal,
            requests.asOf
          );
        } catch (error) {
          result = { error: error.message, retry: () => setRetry((value) => value + 1) };
        }
        if (controller.signal.aborted) return;
        setResults((current) => ({
          ...current,
          ...Object.fromEntries(ids.map((id) => [id, result]))
        }));
      }
    };
    const workerCount = Math.min(4, queue.length);
    for (let worker = 0; worker < workerCount; worker += 1) void run();
    return () => controller.abort();
  }, [client, filters, requests, refresh, retry]);
  return results;
}
