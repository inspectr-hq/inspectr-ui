import test from 'node:test';
import assert from 'node:assert/strict';
import { filterOperations, getFilterOptions, countActiveFilters } from '../src/operationFilters.js';
const rows = [
  {
    id: 'a',
    method: 'GET',
    status: 200,
    path: '/api/Orders',
    url: 'https://api.test/api/Orders',
    date: '2026-11-22',
    time: '10:00:00',
    duration: 0,
    tags: ['env:staging', 'source:api']
  },
  {
    id: 'b',
    method: 'POST',
    status: 201,
    path: '/api/orders',
    url: 'https://api.test/api/orders',
    date: '2026-11-22',
    time: '10:05:00',
    duration: 120,
    tags: ['env:staging'],
    protocol: 'mcp',
    body: { method: 'tools/call', params: { name: 'lookup' } },
    meta: { mcp: { category: 'tool', tool: 'lookup' } }
  },
  {
    id: 'c',
    method: 'DELETE',
    status: 503,
    path: '/hooks',
    url: 'https://hooks.test/hooks',
    date: '2026-11-21',
    time: '09:00:00',
    duration: 240,
    tags: ['env:production'],
    protocol: 'mcp',
    meta: { mcp: { category: 'resource', resource: 'docs://guide', method: 'resources/read' } }
  }
];
const ids = (filters, sort) => filterOperations(rows, '', filters, sort).map((op) => op.id);
test('multi-values use OR within fields and AND across fields; tags require all selected tags', () => {
  assert.deepEqual(
    ids({ method: ['GET', 'POST'], status: ['200', '201'], tags: ['ENV:STAGING'] }),
    ['b', 'a']
  );
  assert.deepEqual(ids({ tags: ['env:staging', 'source:api'] }), ['a']);
  assert.deepEqual(ids({ method: ['GET'], status: ['201'] }), []);
});
test('path is case-sensitive; host is partial and case-insensitive; duration boundaries include zero', () => {
  assert.deepEqual(
    ids({ path: '/api/orders', host: 'API.TEST', durationMin: '120', durationMax: '120' }),
    ['b']
  );
  assert.deepEqual(ids({ durationMax: '0' }), ['a']);
  assert.deepEqual(ids({ durationMin: '121' }), ['c']);
});
test('time presets and one-sided custom ranges use capture timestamps', () => {
  const now = new Date('2026-11-22T10:10:00').getTime();
  assert.deepEqual(
    filterOperations(rows, '', { timestampRange: '5M' }, undefined, now).map((op) => op.id),
    ['b']
  );
  assert.deepEqual(ids({ timestampRange: { start: '2026-11-22T10:01' } }), ['b']);
  assert.deepEqual(ids({ timestampRange: { end: '2026-11-21T09:00' } }), ['c']);
});
test('MCP filters match captured metadata and request identity, and options use the complete capture', () => {
  assert.deepEqual(ids({ mcpTool: ['LOOKUP'], mcpMethod: ['tools/call'], mcpCategory: ['tool'] }), [
    'b'
  ]);
  assert.deepEqual(ids({ mcpResource: ['docs://guide'] }), ['c']);
  const options = getFilterOptions(rows);
  assert.deepEqual(options.mcpTool, ['lookup']);
  assert.deepEqual(options.mcpResource, ['docs://guide']);
  assert.deepEqual(options.mcpPrompt, []);
});
test('sort field and direction are independent of filtering and empty date objects are inactive', () => {
  assert.deepEqual(ids({}, { field: 'status_code', direction: 'desc' }), ['c', 'b', 'a']);
  assert.deepEqual(ids({}, { field: 'method', direction: 'asc' }), ['c', 'a', 'b']);
  assert.deepEqual(ids({}, { field: 'time', direction: 'asc' }), ['c', 'a', 'b']);
  assert.equal(
    countActiveFilters({ timestampRange: { start: '', end: '' }, method: [], durationMax: '0' }),
    1
  );
});

test('original category/name metadata supplies captured MCP identity', () => {
  const captures = [
    {
      ...rows[1],
      tool: undefined,
      body: {},
      meta: { mcp: { category: 'tool', name: 'original-tool' } }
    },
    { ...rows[2], meta: { mcp: { category: 'prompt', name: 'review' } } }
  ];
  assert.deepEqual(getFilterOptions(captures).mcpTool, ['original-tool']);
  assert.deepEqual(getFilterOptions(captures).mcpPrompt, ['review']);
});
