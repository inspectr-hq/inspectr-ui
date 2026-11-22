import { operations } from './fixtures.js';

// Deterministic local adapters. Production keeps useTraceExplorer and its API contracts.
export function createTrace(origin) {
  const isMcp = origin.protocol === 'mcp';
  const id = isMcp
    ? origin.frames
      ? 'trace-inventory-stream'
      : 'trace-inventory-01'
    : 'trace-payment-01';
  const source = isMcp ? 'mcp' : 'inspectr-directive';
  const originTime = Date.parse(`${origin.date}T${origin.time}Z`);
  const base = originTime - (isMcp ? 350 : 0);
  const stamp = (offset) => new Date(base + offset).toISOString();
  const decorate = (operation, offset, extra = {}) => ({
    ...operation,
    traceId: id,
    correlationId: id,
    source,
    start: offset,
    timestamp: stamp(offset),
    ...extra
  });
  let spans;
  if (isMcp) {
    const common = {
      ...origin,
      path: '/mcp',
      url: new URL('/mcp', origin.url).href,
      frames: undefined,
      tool: undefined,
      guard: false,
      responseHeaders: [{ name: 'Content-Type', value: 'application/json' }]
    };
    spans = [
      decorate(common, 0, {
        id: id + '-initialize',
        name: 'initialize',
        mcpMethod: 'initialize',
        category: 'session',
        duration: 18,
        body: {
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: {
            protocolVersion: '2025-03-26',
            clientInfo: { name: 'Inspectr', version: '1.9.3' },
            capabilities: {}
          }
        },
        response: {
          jsonrpc: '2.0',
          id: 1,
          result: {
            protocolVersion: '2025-03-26',
            serverInfo: { name: 'Acme Inventory MCP', version: '2.4.0' },
            capabilities: { tools: {} }
          }
        }
      }),
      decorate(common, 120, {
        id: id + '-tools-list',
        name: 'tools/list',
        mcpMethod: 'tools/list',
        category: 'tool',
        duration: 22,
        body: { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
        response: {
          jsonrpc: '2.0',
          id: 2,
          result: {
            tools: [
              {
                name: 'lookup_inventory',
                description: 'Check available and reserved stock for a SKU in a warehouse.',
                inputSchema: {
                  type: 'object',
                  properties: { sku: { type: 'string' }, warehouse: { type: 'string' } },
                  required: ['sku', 'warehouse']
                }
              }
            ]
          }
        }
      }),
      decorate(origin, 350, {
        name: origin.tool,
        mcpMethod: 'tools/call',
        category: 'tool',
        tokens: { request: 48, response: 32 }
      })
    ];
  } else {
    spans = [
      decorate(origin, 0, { name: origin.path }),
      decorate(
        operations.find((op) => op.id === 'op-checkout-created'),
        110,
        {
          id: id + '-checkout',
          name: '/v1/checkouts'
        }
      )
    ];
  }
  return {
    id,
    source,
    operations: spans,
    originId: origin.id,
    duration: Math.max(...spans.map((op) => op.start + op.duration)),
    firstSeen: stamp(0),
    lastSeen: spans.at(-1).timestamp
  };
}

export const emptyTraceFilters = {
  path: '',
  status: 'all',
  method: 'all',
  host: 'all',
  tag: 'all',
  mcpMethod: 'all',
  mcpCategory: 'all',
  mcpTool: 'all',
  minDuration: '',
  maxDuration: '',
  minTokens: '',
  maxTokens: ''
};

export function matchesTraceFilters(op, filters) {
  const tokens = op.tokens ? op.tokens.request + op.tokens.response : null;
  return (
    op.path.toLowerCase().includes(filters.path.toLowerCase()) &&
    (filters.status === 'all' || String(op.status) === filters.status) &&
    (filters.method === 'all' || op.method === filters.method) &&
    (filters.host === 'all' || new URL(op.url).host === filters.host) &&
    (filters.tag === 'all' || op.tags.includes(filters.tag)) &&
    (filters.mcpMethod === 'all' || op.mcpMethod === filters.mcpMethod) &&
    (filters.mcpCategory === 'all' || op.category === filters.mcpCategory) &&
    (filters.mcpTool === 'all' || op.tool === filters.mcpTool) &&
    (filters.minDuration === '' || op.duration >= Number(filters.minDuration)) &&
    (filters.maxDuration === '' || op.duration <= Number(filters.maxDuration)) &&
    (filters.minTokens === '' || (tokens !== null && tokens >= Number(filters.minTokens))) &&
    (filters.maxTokens === '' || (tokens !== null && tokens <= Number(filters.maxTokens)))
  );
}

export function traceTime(timestamp) {
  return timestamp.slice(0, 10) + ' ' + timestamp.slice(11, 23) + ' UTC';
}
