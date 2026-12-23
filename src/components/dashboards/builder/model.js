export const newId = () =>
  globalThis.crypto?.randomUUID?.() ||
  Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');

export const defaultFilters = { range: 'last_30_days' };

export function tileSpan(tile, columns) {
  const width = tile.layout?.width;
  return width === 'full' ? columns : Math.min(Number(width) || 1, columns);
}

export function newDashboard() {
  return {
    schema_version: 1,
    name: 'Untitled dashboard',
    filters: { ...defaultFilters },
    datasets: { overview: { source: { type: 'statistics.overview', parameters: {} } } },
    sections: [{ id: newId(), title: 'Overview', columns: 2, tiles: [] }]
  };
}

export function formatField(value, field = {}, compact = false, decimalPlaces) {
  if (value == null || value === '' || !Number.isFinite(Number(value))) return 'N/A';
  const number = Number(value);
  if (field.unit === 'fraction') return `${(number * 100).toFixed(decimalPlaces ?? 1)}%`;
  const formatted = new Intl.NumberFormat('en-US', {
    ...(compact && { notation: 'compact' }),
    maximumFractionDigits: decimalPlaces ?? (compact ? 1 : 2)
  }).format(number);
  return `${compact ? formatted.replace(/K$/, 'k') : formatted}${field.unit === 'ms' ? ' ms' : ''}`;
}

export function fieldLabel(field = '') {
  const labels = {
    total_requests: 'Total requests',
    average_response_time: 'Average response time',
    avg_requests: 'Average requests',
    avg_ms: 'Average latency',
    p50_ms: 'p50 latency',
    p90_ms: 'p90 latency',
    p95_ms: 'p95 latency',
    p99_ms: 'p99 latency'
  };
  if (labels[field]) return labels[field];
  const text = field.replaceAll('_', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function timeAxisFormatter(values) {
  const timestamps = values.map((value) => Date.parse(value)).filter(Number.isFinite);
  const span = timestamps.length ? Math.max(...timestamps) - Math.min(...timestamps) : 0;
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    ...(span < 2 * 86400000
      ? { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
      : { month: 'short', day: 'numeric', ...(span > 330 * 86400000 && { year: 'numeric' }) })
  });
  return (value) => {
    const time = Date.parse(value);
    return Number.isFinite(time) ? formatter.format(time) : String(value ?? '');
  };
}

export function comparisonDelta(current, previous, field, coverage, baselineCoverage) {
  if (
    current == null ||
    previous == null ||
    !Number.isFinite(Number(current)) ||
    !Number.isFinite(Number(previous))
  )
    return null;
  if ([coverage, baselineCoverage].some((status) => status !== 'complete')) return null;
  const value =
    field?.unit === 'fraction'
      ? (current - previous) * 100
      : previous === 0
        ? null
        : ((current - previous) / Math.abs(previous)) * 100;
  if (value == null) return null;
  const label = `${value > 0 ? '+' : ''}${value.toFixed(1)} ${field?.unit === 'fraction' ? 'pp' : '%'}`;
  return { label, available: false };
}

export function observedComparisonDelta(current, previous, field, coverage, baselineCoverage) {
  const statuses = [coverage, baselineCoverage];
  if (statuses.some((status) => !['complete', 'unknown'].includes(status))) return null;
  const delta = comparisonDelta(current, previous, field, 'complete', 'complete');
  return delta && { ...delta, available: statuses.includes('unknown') };
}

export function resolvedWindows(filters = {}, now = new Date()) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const day = 86400000;
  let from;
  let to = today;
  let previous;
  if (filters.range === 'last_calendar_month') {
    to = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
    from = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1);
    previous = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1);
  } else if (filters.range === 'custom') {
    from = Date.parse(filters.from);
    to = Date.parse(filters.to);
  } else {
    from = today - (filters.range === 'last_7_days' ? 7 : 30) * day;
  }
  previous ??= from - (to - from);
  return { from, to, previous, tag: (filters.tag || '').trim().toLowerCase() };
}

export function queryKey(source, filters, comparison, endpoint, now = new Date()) {
  const defaults =
    source.type === 'statistics.buckets'
      ? { interval: 'day' }
      : source.type === 'statistics.aggregate'
        ? { dimension: 'path', limit: 20 }
        : {};
  const parameters = Object.fromEntries(
    Object.entries({ ...defaults, ...source.parameters }).sort(([a], [b]) => a.localeCompare(b))
  );
  return JSON.stringify([
    endpoint,
    source.type,
    parameters,
    resolvedWindows(filters, now),
    comparison
  ]);
}

// Fields that share a known unit can use one axis. Unknown units may differ, so
// the lines of a combo chart then get an axis of their own.
export function needsSecondaryAxis(bars = [], lines = [], columns = {}) {
  const units = new Set([...bars, ...lines].map((field) => columns[field]?.unit || ''));
  return units.size > 1 || units.has('');
}

export function moveItem(items, index, offset) {
  const target = index + offset;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function supportedDocument(definition, catalog) {
  return (
    definition?.schema_version === 1 &&
    Array.isArray(definition.sections) &&
    definition.sections.every(
      (section) =>
        Array.isArray(section?.tiles) &&
        section.tiles.every((tile) => Boolean(catalog?.tiles?.[tile?.type]))
    )
  );
}
