import { newId } from './model.js';
export const providerLabels = {
  'statistics.overview': 'Request overview',
  'statistics.buckets': 'Requests over time',
  'statistics.aggregate': 'Ranked requests',
  'statistics.weekly_pattern': 'Requests by weekday and hour'
};
export const tileLabels = {
  metric: 'Metric',
  metric_group: 'Metric group',
  line: 'Line chart',
  percentile: 'Percentile chart',
  area: 'Area chart',
  combo: 'Combo chart',
  scatter: 'Scatter chart',
  bar: 'Bar chart',
  stacked_bar: 'Stacked bar',
  heatmap: 'Heatmap',
  histogram: 'Histogram',
  timeline: 'Timeline',
  matrix: 'Matrix',
  bar_list: 'Ranked list',
  donut: 'Donut chart',
  table: 'Table',
  operation_list: 'Operation list',
  html: 'HTML report',
  markdown: 'Markdown report',
  text: 'Text insight'
};
export const tileName = (type) => tileLabels[type] || type.replaceAll('_', ' ');
// A metric with a sparkline reads two datasets. Every other tile reads one.
export const tileDatasetIds = (tile) => [tile.dataset, tile.sparkline?.dataset].filter(Boolean);
export const usedDatasets = (datasets, sections) => {
  const referenced = new Set(sections.flatMap((section) => section.tiles.flatMap(tileDatasetIds)));
  return Object.fromEntries(Object.entries(datasets).filter(([id]) => referenced.has(id)));
};
export const sourceDefaults = (type) =>
  type === 'statistics.buckets'
    ? { interval: 'day' }
    : type === 'statistics.aggregate'
      ? { dimension: 'path', limit: 20 }
      : {};
export const datasetLabel = (dataset, index, catalog) =>
  (dataset?.source?.type === 'snapshot' &&
    catalog?.savedSnapshots?.[dataset.source.parameters?.snapshot_id]?.name) ||
  catalog?.savedDatasets?.[dataset?.source?.parameters?.dataset_id]?.name ||
  (providerLabels[dataset?.source?.type] || 'Dataset') + ' ' + (index + 1);
export const preferredSource = (type) =>
  ['metric', 'metric_group'].includes(type)
    ? 'statistics.overview'
    : ['line', 'area', 'combo', 'percentile', 'bar', 'stacked_bar'].includes(type)
      ? 'statistics.buckets'
      : ['donut', 'bar_list', 'table', 'scatter'].includes(type)
        ? 'statistics.aggregate'
        : type === 'heatmap'
          ? 'statistics.weekly_pattern'
          : null;

// A scatter chart needs quieter endpoints too, or slow ones with little traffic are missing.
export const scatterLimit = 100;

// A week of hourly cells is too dense for numbers, so rely on color there.
export const defaultDisplay = (type, dataset) =>
  type === 'heatmap' && dataset?.source?.type === 'statistics.weekly_pattern'
    ? { show_values: false }
    : undefined;

export const bindingLabels = {
  value: 'Measure',
  values: 'Measures',
  x: 'Horizontal axis',
  series: 'Series',
  bars: 'Bars',
  lines: 'Lines',
  category: 'Category',
  y: 'Vertical category',
  time: 'Event time',
  label: 'Event label',
  detail: 'Secondary count',
  columns: 'Columns'
};
export const bindingLabel = (type, key) =>
  (type === 'scatter' && { y: 'Vertical axis', label: 'Point label' }[key]) ||
  bindingLabels[key] ||
  key;

export const snapshotOption = (id, output) => `snapshot:${id}:${encodeURIComponent(output)}`;

export function snapshotOptions(catalog) {
  return Object.values(catalog.savedSnapshots || {}).flatMap((snapshot) =>
    Object.keys(snapshot.tables || {}).map((output) => ({
      id: snapshot.id,
      output,
      key: snapshotOption(snapshot.id, output),
      label: `${snapshot.name} / ${output}`
    }))
  );
}

export function availableFields(dataset, catalog) {
  const source = dataset?.source;
  if (source?.type === 'snapshot') {
    return (
      catalog.savedSnapshots?.[source.parameters?.snapshot_id]?.tables?.[
        source.parameters?.output
      ]?.fields?.map((field) => field.name) || []
    );
  }
  if (source?.type === 'dataset') {
    return (
      catalog.savedDatasets?.[source.parameters?.dataset_id]?.fields?.map((field) => field.name) ||
      []
    );
  }
  const fields = catalog.providers[source?.type]?.fields || [];
  if (source?.type !== 'statistics.aggregate') return fields;
  const dimension = source.parameters?.dimension || 'path';
  return fields.filter((field) => !['path', 'method'].includes(field) || field === dimension);
}

export function scopedCatalog(dataset, catalog) {
  const source = dataset?.source;
  const saved =
    source?.type === 'snapshot'
      ? catalog.savedSnapshots?.[source.parameters?.snapshot_id]?.tables?.[
          source.parameters?.output
        ]
      : catalog.savedDatasets?.[source?.parameters?.dataset_id];
  if (!saved) return catalog;
  return {
    ...catalog,
    fields: Object.fromEntries(
      saved.fields.map((field) => [
        field.name,
        { ...field, type: field.type === 'string' ? 'category' : field.type }
      ])
    )
  };
}

export function matches(field, kind, catalog) {
  const type = catalog.fields[field]?.type;
  return (
    kind === 'field' ||
    type === kind ||
    (kind === 'category_or_time' && ['category', 'time'].includes(type))
  );
}

export function matchesTile(field, kind, type, catalog) {
  if (type === 'percentile' && kind === 'number')
    return ['p50_ms', 'p90_ms', 'p95_ms', 'p99_ms'].includes(field);
  return matches(field, kind, catalog);
}

export function defaultTile(type, definition, catalog) {
  const entries = Object.entries(definition.datasets);
  const preferred = preferredSource(type);
  const compatible = ['heatmap', 'histogram', 'timeline', 'matrix'].includes(type)
    ? entries.find(([, dataset]) =>
        Object.values(defaultBindings(type, dataset, catalog)).every((value) =>
          Array.isArray(value) ? value.length > 0 : Boolean(value)
        )
      )
    : undefined;
  const entry =
    entries.find(([, dataset]) => dataset.source.type === preferred) || compatible || entries[0];
  const tile = { id: newId(), type, title: tileName(type) };
  if (type === 'text') return { ...tile, text: '' };
  if (type === 'markdown') return { ...tile, markdown: '## API report\n\nWrite your report here.' };
  if (type === 'html')
    return { ...tile, html: '<h2>API report</h2><p>Write your report here.</p>' };
  if (type === 'operation_list') return tile;
  if (!entry) return { ...tile, dataset: '', bindings: {} };
  return { ...tile, dataset: entry[0], bindings: defaultBindings(type, entry[1], catalog) };
}

// Prefer lines in another unit: comparing two units is what a combo chart is for.
export function comboLines(fields, bars = [], catalog) {
  const others = fields.filter((field) => !bars.includes(field));
  const unit = catalog.fields[bars[0]]?.unit || '';
  const different = others.filter((field) => (catalog.fields[field]?.unit || '') !== unit);
  return different.length ? different : others;
}

export function defaultBindings(type, dataset, catalog) {
  const fields = availableFields(dataset, catalog);
  catalog = scopedCatalog(dataset, catalog);
  const bindings = {};
  for (const [key, kind] of Object.entries(catalog.tiles[type] || {})) {
    if (type === 'bar_list' && key === 'detail') continue;
    const plural = kind.endsWith('s');
    const expected = plural ? kind.slice(0, -1) : kind;
    const choices = fields.filter((field) => matchesTile(field, expected, type, catalog));
    let available =
      ['heatmap', 'matrix'].includes(type) && key === 'y'
        ? choices.filter((field) => field !== bindings.x)
        : choices;
    if (type === 'scatter' && key === 'y') available = comboLines(choices, [bindings.x], catalog);
    if (type === 'combo' && plural) {
      bindings[key] = (
        key === 'bars' ? available : comboLines(available, bindings.bars, catalog)
      ).slice(0, 1);
      continue;
    }
    if (
      ['line', 'area', 'bar', 'stacked_bar', 'percentile'].includes(type) &&
      key === 'series' &&
      available.length
    ) {
      const unit = catalog.fields[available[0]]?.unit;
      available = available.filter((field) => catalog.fields[field]?.unit === unit);
    }
    bindings[key] = plural ? available.slice(0, 3) : available[0] || '';
  }
  return bindings;
}

// Overview totals and time buckets name the same measures differently.
export const seriesMeasures = {
  total_requests: 'requests',
  success_total: 'success',
  error_total: 'errors',
  average_response_time: 'avg_ms'
};

// Fields a dataset can plot as the history of a metric. Known units must match.
export function sparklineFields(tile, datasets, dataset, catalog) {
  const value = tile.bindings?.value;
  const unit = scopedCatalog(datasets[tile.dataset], catalog).fields[value]?.unit;
  const fields = scopedCatalog(dataset, catalog);
  const available = availableFields(dataset, catalog);
  const measures = available.filter((field) => {
    const candidate = fields.fields[field];
    return candidate?.type === 'number' && (!unit || !candidate.unit || candidate.unit === unit);
  });
  return { x: available.find((field) => fields.fields[field]?.type === 'time'), measures };
}

export function defaultSparkline(tile, datasets, id, catalog) {
  const { x, measures } = sparklineFields(tile, datasets, datasets[id], catalog);
  if (!x || !measures.length) return undefined;
  const value = tile.bindings?.value;
  const measure = seriesMeasures[value] || value;
  return { dataset: id, x, value: measures.includes(measure) ? measure : measures[0] };
}

// The trend must keep describing the headline, so follow a changed measure or drop it.
export function followMetric(next, previous, datasets, catalog) {
  if (
    !next.sparkline ||
    (next.dataset === previous.dataset && next.bindings?.value === previous.bindings?.value)
  )
    return next;
  const { sparkline, ...rest } = next;
  const updated = defaultSparkline(next, datasets, sparkline.dataset, catalog);
  return updated ? { ...rest, sparkline: updated } : rest;
}
