import { operationDateKey } from './operationDates.js';

export const defaultSort = { field: 'time', direction: 'desc' };
export const httpMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'];
export const statusCodes = [
  '200',
  '201',
  '204',
  '301',
  '302',
  '400',
  '401',
  '403',
  '404',
  '500',
  '502',
  '503'
];
export const timeRanges = [
  ['5M', 'Last 5 minutes'],
  ['15M', 'Last 15 minutes'],
  ['30M', 'Last 30 minutes'],
  ['1H', 'Last 1 hour'],
  ['3H', 'Last 3 hours'],
  ['6H', 'Last 6 hours'],
  ['12H', 'Last 12 hours'],
  ['24H', 'Last 24 hours'],
  ['48H', 'Last 48 hours'],
  ['week', 'Last Week'],
  ['month', 'Last Month']
];
const values = (value) => (Array.isArray(value) ? value : value ? [value] : []);
const lower = (value) => String(value).toLowerCase();
const unique = (items) => [...new Set(items.flatMap(values).filter(Boolean).map(String))].sort();

// Capture identities, not tools/resources merely advertised inside a discovery payload.
export function mcpIdentity(op) {
  const meta = op.meta?.mcp || op.meta?.trace?.mcp || {};
  const fromTag = (kind) =>
    op.tags
      ?.find((tag) => tag.startsWith('mcp.' + kind + '.') || tag.startsWith('mcp.' + kind + ':'))
      ?.slice(('mcp.' + kind + '.').length);
  const method = meta.method || op.body?.method || fromTag('method');
  const category =
    meta.category ||
    fromTag('category') ||
    { tools: 'tool', resources: 'resource', prompts: 'prompt' }[method?.split('/')[0]];
  return {
    mcpTool:
      meta.tool ||
      meta.tool_name ||
      (meta.category === 'tool' ? meta.name : undefined) ||
      op.tool ||
      fromTag('tool') ||
      (method === 'tools/call' ? op.body?.params?.name : undefined),
    mcpResource:
      meta.resource ||
      meta.resource_name ||
      (meta.category === 'resource' ? meta.name : undefined) ||
      fromTag('resource') ||
      (method === 'resources/read' ? op.body?.params?.uri : undefined),
    mcpPrompt:
      meta.prompt ||
      meta.prompt_name ||
      (meta.category === 'prompt' ? meta.name : undefined) ||
      fromTag('prompt') ||
      (method === 'prompts/get' ? op.body?.params?.name : undefined),
    mcpMethod: method,
    mcpCategory: category
  };
}
export function getFilterOptions(items) {
  const identities = items.map(mcpIdentity);
  return {
    status: unique([
      ...statusCodes,
      ...items.map((op) => (op.status == null ? '' : String(op.status)))
    ]),
    method: unique([...httpMethods, ...items.map((op) => op.method)]),
    tags: unique(items.flatMap((op) => op.tags || [])),
    ...Object.fromEntries(
      ['mcpTool', 'mcpResource', 'mcpPrompt', 'mcpMethod', 'mcpCategory'].map((key) => [
        key,
        unique(identities.map((identity) => identity[key]))
      ])
    )
  };
}
export function countActiveFilters(filters) {
  return Object.values(filters).filter((value) => {
    if (Array.isArray(value)) return value.length > 0;
    if (value && typeof value === 'object') return Boolean(value.start || value.end);
    return value !== '' && value != null;
  }).length;
}
function timeBounds(range, now) {
  if (!range) return {};
  if (typeof range === 'object')
    return {
      start: range.start ? new Date(range.start).getTime() : undefined,
      end: range.end ? new Date(range.end).getTime() : undefined
    };
  const start = new Date(now);
  if (range === 'month') start.setMonth(start.getMonth() - 1);
  else if (range === 'week') start.setDate(start.getDate() - 7);
  else {
    const amount = parseInt(range, 10);
    if (!Number.isFinite(amount)) return {};
    start.setTime(now - amount * (range.endsWith('M') ? 60000 : 3600000));
  }
  return { start: start.getTime() };
}
export function filterOperations(
  items,
  search = '',
  filters = {},
  sort = defaultSort,
  now = Date.now()
) {
  const bounds = timeBounds(filters.timestampRange, now);
  const matches = (value, selected) =>
    !selected?.length ||
    values(value).some((entry) => selected.some((option) => lower(option) === lower(entry)));
  return items
    .filter((op) => {
      const time = new Date(operationDateKey(op)).getTime();
      if (bounds.start !== undefined && !(time >= bounds.start)) return false;
      if (bounds.end !== undefined && !(time <= bounds.end)) return false;
      if (!matches(op.status, filters.status) || !matches(op.method, filters.method)) return false;
      if (filters.path && !op.path.includes(filters.path)) return false;
      if (filters.host && !lower(new URL(op.url).host).includes(lower(filters.host))) return false;
      if (
        filters.durationMin !== '' &&
        filters.durationMin != null &&
        op.duration < Number(filters.durationMin)
      )
        return false;
      if (
        filters.durationMax !== '' &&
        filters.durationMax != null &&
        op.duration > Number(filters.durationMax)
      )
        return false;
      if (filters.tags?.some((tag) => !op.tags?.some((entry) => lower(entry) === lower(tag))))
        return false;
      const identity = mcpIdentity(op);
      if (Object.keys(identity).some((key) => !matches(identity[key], filters[key]))) return false;
      return lower([op.path, op.method, op.status, ...(op.tags || [])].join(' ')).includes(
        lower(search)
      );
    })
    .sort((a, b) => {
      const field = sort.field === 'status_code' ? 'status' : sort.field;
      const av = field === 'time' ? operationDateKey(a) : a[field];
      const bv = field === 'time' ? operationDateKey(b) : b[field];
      const comparison = av < bv ? -1 : av > bv ? 1 : 0;
      return sort.direction === 'asc' ? comparison : -comparison;
    });
}
