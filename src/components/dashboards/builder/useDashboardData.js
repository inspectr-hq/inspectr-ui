import { useEffect, useMemo, useState } from 'react';
import { queryKey, resolvedWindows } from './model.js';

const tileResults = Symbol('tileResults');

export function isDashboardLoading(results) {
  return [...Object.values(results), ...Object.values(results[tileResults] || {})].some(
    (result) => result?.loading
  );
}

export function getTileResult(results, tile, tileDatasets = {}) {
  if (tile.type === 'operation_list')
    return tileDatasets[tile.id] || results[tileResults]?.[tile.id];
  return tile.filters
    ? tileDatasets[tile.id] || results[tileResults]?.[tile.id]
    : results[tile.dataset];
}

const sparklineKey = (tile) => `sparkline:${tile.id}`;

export function getSparklineResult(results, tile, tileDatasets = {}) {
  if (!tile.sparkline) return undefined;
  const key = sparklineKey(tile);
  return tile.filters
    ? tileDatasets[key] || results[tileResults]?.[key]
    : results[tile.sparkline.dataset];
}

export function useDashboardData(client, definition, filters, refresh = 0, debounceMs = 0) {
  const overrides = (definition?.sections || []).flatMap((section) =>
    section.tiles
      .filter((tile) => tile.filters && tile.dataset)
      .flatMap((tile) => [
        { id: tile.id, dataset: tile.dataset, filters: tile.filters },
        ...(tile.sparkline
          ? [{ id: sparklineKey(tile), dataset: tile.sparkline.dataset, filters: tile.filters }]
          : [])
      ])
  );
  const requestKey = JSON.stringify([
    definition?.datasets || {},
    filters,
    client?.apiEndpoint,
    overrides,
    (definition?.sections || []).flatMap((section) =>
      section.tiles
        .filter((tile) => tile.type === 'operation_list')
        .map((tile) => ({ id: tile.id, options: tile.operation_list, filters: tile.filters }))
    )
  ]);
  const requests = useMemo(() => {
    const [datasets, resolvedFilters, endpoint, tileOverrides, operationTiles] =
      JSON.parse(requestKey);
    const now = new Date();
    const grouped = new Map();
    for (const [id, dataset] of Object.entries(datasets)) {
      const source = dataset.source;
      if (!source) continue;
      const comparison = source.type === 'statistics.overview';
      const key = queryKey(source, resolvedFilters || {}, comparison, endpoint, now);
      if (!grouped.has(key))
        grouped.set(key, { source, comparison, filters: resolvedFilters, ids: [], tiles: [] });
      grouped.get(key).ids.push(id);
    }
    for (const tile of tileOverrides) {
      const source = datasets[tile.dataset]?.source;
      if (!source) continue;
      const comparison = source.type === 'statistics.overview';
      const key = queryKey(source, tile.filters, comparison, endpoint, now);
      if (!grouped.has(key))
        grouped.set(key, { source, comparison, filters: tile.filters, ids: [], tiles: [] });
      grouped.get(key).tiles.push(tile.id);
    }
    for (const tile of operationTiles) {
      grouped.set('operation-list:' + tile.id, {
        operationList: tile.options || {},
        filters: tile.filters || resolvedFilters,
        ids: [],
        tiles: [tile.id]
      });
    }
    return { groups: [...grouped.values()], asOf: now.toISOString() };
  }, [requestKey, refresh]);
  const [results, setResults] = useState({});
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!client || !filters) return undefined;
    const controller = new AbortController();
    const start = () => {
      setResults({
        ...Object.fromEntries(
          requests.groups.flatMap(({ ids }) => ids.map((id) => [id, { loading: true }]))
        ),
        [tileResults]: Object.fromEntries(
          requests.groups.flatMap(({ tiles }) => tiles.map((id) => [id, { loading: true }]))
        )
      });
      const queue = [...requests.groups];
      const run = async () => {
        while (queue.length && !controller.signal.aborted) {
          const {
            source,
            comparison,
            ids,
            tiles,
            operationList,
            filters: queryFilters
          } = queue.shift();
          let result;
          try {
            if (operationList) {
              const window = resolvedWindows(queryFilters, new Date(requests.asOf));
              const response = await client.operations.listCompact({
                since: new Date(window.from).toISOString(),
                until: new Date(window.to).toISOString(),
                tag: window.tag || undefined,
                limit: operationList.limit || 10,
                sortField: 'timestamp',
                sortDirection: 'desc',
                signal: controller.signal,
                ...(operationList.mode === 'errors' && {
                  statuses: Array.from({ length: 200 }, (_, index) => 400 + index)
                })
              });
              result = { operations: response.operations || [] };
            } else {
              result = await client.dashboards.query(
                source,
                ids.length ? filters : queryFilters,
                comparison,
                controller.signal,
                requests.asOf
              );
            }
          } catch (error) {
            result = { error: error.message, retry: () => setRetry((value) => value + 1) };
          }
          if (controller.signal.aborted) return;
          setResults((current) => ({
            ...current,
            ...Object.fromEntries(ids.map((id) => [id, result])),
            [tileResults]: {
              ...current[tileResults],
              ...Object.fromEntries(tiles.map((id) => [id, result]))
            }
          }));
        }
      };
      const workerCount = Math.min(4, queue.length);
      for (let worker = 0; worker < workerCount; worker += 1) void run();
    };
    const timer = debounceMs ? setTimeout(start, debounceMs) : undefined;
    if (!debounceMs) start();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [client, filters, requests, refresh, retry, debounceMs]);
  return results;
}
