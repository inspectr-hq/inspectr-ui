import { getMcpMetadata } from '../../utils/mcp.js';
import { normalizeTagFilters } from '../../utils/normalizeTags.js';
import { hasTraceFilterValue } from '../../utils/traceFilters.js';

const numberOrNull = (value) => {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const matchesValues = (value, selected) => {
  if (!Array.isArray(selected) || !selected.length) return true;
  const values = (Array.isArray(value) ? value : [value]).map((item) =>
    String(item ?? '').toLowerCase()
  );
  return selected.some((item) => values.includes(String(item).toLowerCase()));
};

export function matchesTraceOperation(operation, filters = {}, search = '') {
  if (!operation) return false;
  const mcp = getMcpMetadata(operation) || {};
  const tokens = mcp.tokens || {};
  const tokenTotal =
    numberOrNull(tokens.total) ??
    (numberOrNull(tokens.request) !== null || numberOrNull(tokens.response) !== null
      ? (numberOrNull(tokens.request) ?? 0) + (numberOrNull(tokens.response) ?? 0)
      : null);
  if (!matchesValues(operation.status, filters.status)) return false;
  if (!matchesValues(operation.method, filters.method)) return false;
  if (
    filters.path &&
    !String(operation.path || operation.url || '')
      .toLowerCase()
      .includes(String(filters.path).toLowerCase())
  )
    return false;
  if (
    hasTraceFilterValue(filters.durationMin) &&
    (operation.duration == null || operation.duration < Number(filters.durationMin))
  )
    return false;
  if (
    hasTraceFilterValue(filters.durationMax) &&
    (operation.duration == null || operation.duration > Number(filters.durationMax))
  )
    return false;
  if (
    hasTraceFilterValue(filters.tokenMin) &&
    (tokenTotal === null || tokenTotal < Number(filters.tokenMin))
  )
    return false;
  if (
    hasTraceFilterValue(filters.tokenMax) &&
    (tokenTotal === null || tokenTotal > Number(filters.tokenMax))
  )
    return false;
  if (
    Array.isArray(filters.host) &&
    filters.host.length &&
    !filters.host.some((host) =>
      String(operation.host || '')
        .toLowerCase()
        .includes(String(host).toLowerCase())
    )
  )
    return false;
  const tagTokens = new Set((operation.tags || []).map((tag) => tag.token));
  if (normalizeTagFilters(filters.tags || []).some((tag) => !tagTokens.has(tag))) return false;
  if (
    !matchesValues(mcp.category, filters.mcpCategory) ||
    !matchesValues(mcp.method, filters.mcpMethod)
  )
    return false;
  for (const [key, category] of [
    ['mcpTool', 'tool'],
    ['mcpResource', 'resource'],
    ['mcpPrompt', 'prompt']
  ]) {
    if (!matchesValues(mcp.category === category ? mcp.name : '', filters[key])) return false;
  }
  const terms = String(search).trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const text = [
    operation.id,
    operation.correlationId,
    operation.method,
    operation.status,
    operation.path,
    operation.url,
    operation.host,
    mcp.name,
    mcp.method,
    mcp.category,
    ...(operation.tags || []).map((tag) => tag.display)
  ]
    .filter((value) => value != null)
    .join(' ')
    .toLowerCase();
  return terms.every((term) => text.includes(term));
}

// The API can cap the requested page size. Use its reported limit for subsequent pages.
export async function fetchCompleteTrace(client, traceId, pageSize = 200) {
  const first = await client.traces.get(traceId, { page: 1, limit: pageSize });
  if (!Array.isArray(first?.operations)) throw new Error('The trace could not be loaded.');
  const operations = [...first.operations];
  const limit = Number(first?.meta?.limit) || pageSize;
  const total = Number(first?.meta?.total ?? first?.trace?.operation_count ?? operations.length);
  const pages = Number(first?.meta?.total_pages) || Math.max(1, Math.ceil(total / limit));
  for (let page = 2; page <= pages; page += 5) {
    const results = await Promise.all(
      Array.from({ length: Math.min(5, pages - page + 1) }, (_, index) =>
        client.traces.get(traceId, { page: page + index, limit })
      )
    );
    for (const result of results) {
      if (!Array.isArray(result?.operations)) throw new Error('A trace page could not be loaded.');
      operations.push(...result.operations);
    }
  }
  return {
    trace: first?.trace,
    operations,
    meta: { ...first?.meta, limit, total, total_pages: pages }
  };
}
