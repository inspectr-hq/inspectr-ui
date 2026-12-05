import { discoveryTools } from './mcpDiscoveryFixture';
// Adapted from stories/fixtures/inspectrFixtures.js and the SSE/trace stories.
// Dates and protocol envelopes are normalized for the V7 comparison state.
const headers = (pairs) => pairs.map(([name, value]) => ({ name, value }));
const jsonHeaders = headers([
  ['Content-Type', 'application/json'],
  ['Accept', 'application/json']
]);
const make = (id, method, path, status, time, duration, body, response, extra = {}) => ({
  id,
  method,
  path,
  status,
  time,
  duration,
  protocol: 'http',
  statusText: { 200: 'OK', 201: 'Created', 202: 'Accepted', 504: 'Gateway Timeout' }[status],
  url: 'https://api.acme.test' + path,
  query: [],
  requestHeaders: jsonHeaders,
  responseHeaders: headers([
    ['Content-Type', 'application/json'],
    ['X-Request-Id', id]
  ]),
  body,
  response,
  tags: ['env:staging'],
  size: '1.25 KB',
  ...extra
});
export const frames = [
  {
    id: 'evt_001',
    event: 'checkout.started',
    time: '13:46:00.125',
    data: { checkout_id: 'chk_8f31', status: 'started', region: 'eu-west' }
  },
  {
    id: 'evt_002',
    event: 'checkout.item_added',
    time: '13:46:02.810',
    data: { checkout_id: 'chk_8f31', sku: 'linen-shirt', quantity: 2 }
  },
  {
    id: 'evt_003',
    event: 'checkout.completed',
    time: '13:46:05.744',
    data: { checkout_id: 'chk_8f31', status: 'complete', response_code: 201 }
  },
  { id: 'evt_004', event: 'operation.warning', time: '13:46:05.900', data: '{"warning":' }
];
export const operations = [
  make(
    'op-mcp-inventory',
    'POST',
    '/mcp/tools/call',
    200,
    '13:58:00',
    241,
    {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'lookup_inventory', arguments: { sku: 'linen-shirt', warehouse: 'eu-west' } }
    },
    {
      jsonrpc: '2.0',
      id: 3,
      result: {
        content: [{ type: 'text', text: '{"available":18,"reserved":3}' }],
        structuredContent: { available: 18, reserved: 3 }
      }
    },
    {
      protocol: 'mcp',
      url: 'https://mcp.acme.test/mcp/tools/call',
      tags: ['env:staging', 'mcp.tool.lookup_inventory'],
      guard: true,
      meta: {
        mcp: {
          method: 'tools/call',
          name: 'lookup_inventory',
          category: 'tool',
          tokens: { request: 48, response: 32, total: 80 }
        },
        inspectr: {
          guard: { 'inspectr-auth-token': 'demo-token-staging' },
          directives: { 'inspectr-response-status': '200' }
        }
      },
      trace: true,
      tool: 'lookup_inventory'
    }
  ),
  make(
    'op-payment-webhook',
    'POST',
    '/webhooks/payments',
    202,
    '13:56:00',
    92,
    { event: 'payment.succeeded', payment_id: 'pay_24cd', amount: 8490, currency: 'EUR' },
    { received: true },
    {
      kind: 'webhook',
      url: 'https://hooks.acme.test/webhooks/payments',
      trace: true,
      tags: ['env:production', 'source:webhook'],
      requestHeaders: headers([
        ['X-Webhook-Event', 'payment.succeeded'],
        ['Content-Type', 'application/json']
      ])
    }
  ),
  make(
    'op-inventory-timeout',
    'GET',
    '/v2/stock',
    504,
    '13:52:00',
    3024,
    null,
    { error: 'upstream_timeout', retryable: true },
    {
      url: 'https://inventory.acme.test/v2/stock?sku=linen-shirt&warehouse=eu-west',
      query: headers([
        ['sku', 'linen-shirt'],
        ['warehouse', 'eu-west']
      ]),
      tags: ['env:production', 'team:inventory'],
      requestHeaders: headers([['Accept', 'application/json']])
    }
  ),
  make(
    'op-checkout-created',
    'POST',
    '/v1/checkouts',
    201,
    '13:48:00',
    184,
    { cart_id: 'cart_1042', currency: 'EUR', items: [{ sku: 'linen-shirt', quantity: 2 }] },
    { id: 'chk_8f31', status: 'pending' },
    { tags: ['env:staging', 'team:checkout'] }
  ),
  make('op-sse-checkout', 'GET', '/events/checkouts', 200, '13:46:00', 5744, null, frames, {
    protocol: 'sse',
    frames,
    size: '2.81 KB',
    url: 'https://api.acme.test/events/checkouts',
    responseHeaders: headers([
      ['Content-Type', 'text/event-stream'],
      ['Cache-Control', 'no-cache']
    ])
  }),
  make(
    'op-mcp-stream',
    'POST',
    '/mcp/stream',
    200,
    '13:44:00',
    198,
    {
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'lookup_inventory', arguments: { sku: 'linen-shirt' } }
    },
    {
      jsonrpc: '2.0',
      id: 4,
      result: {
        structuredContent: { available: 18 },
        content: [{ type: 'text', text: '18 items available' }]
      }
    },
    {
      protocol: 'mcp',
      tool: 'lookup_inventory',
      trace: true,
      frames: [
        {
          id: 'mcp_001',
          event: 'message',
          time: '13:44:00.198',
          data: { jsonrpc: '2.0', id: 4, result: { structuredContent: { available: 18 } } }
        }
      ],
      responseHeaders: headers([['Content-Type', 'text/event-stream']])
    }
  ),
  make(
    'op-long-path',
    'GET',
    '/v1/organizations/org_acme/projects/proj_checkout/environments/staging/deliveries',
    200,
    '13:42:00',
    67,
    null,
    { deliveries: [], total: 0 }
  ),
  make('op-health', 'GET', '/health', 200, '13:40:00', 12, null, { status: 'healthy' })
].map((operation, index) => ({
  ...operation,
  date: index < 2 ? '2026-11-20' : index < 6 ? '2026-11-19' : '2026-11-18'
}));
const discoveryOperation = {
  ...operations[0],
  id: 'op-mcp-discovery',
  path: '/mcp/tools/list',
  url: 'https://mcp.acme.test/mcp/tools/list',
  responseHeaders: headers([
    ['Content-Type', 'application/json'],
    ['X-Request-Id', 'op-mcp-discovery']
  ]),
  size:
    (
      new TextEncoder().encode(
        JSON.stringify({ jsonrpc: '2.0', id: 21, result: { tools: discoveryTools } })
      ).length / 1024
    ).toFixed(2) + ' KB',
  tool: undefined,
  guard: false,
  trace: false,
  tags: ['env:staging', 'mcp.tools.list'],
  body: { jsonrpc: '2.0', id: 21, method: 'tools/list', params: {} },
  response: { jsonrpc: '2.0', id: 21, result: { tools: discoveryTools } },
  meta: { mcp: { method: 'tools/list', name: 'List tools', category: 'tools' } }
};
const discoveryVariants = [
  discoveryOperation,
  ...[
    {
      id: 'op-mcp-resources',
      method: 'resources/list',
      name: 'List resources',
      category: 'resources',
      items: [
        {
          name: 'Recent captures',
          uri: 'inspectr://captures/recent',
          description: 'Captured HTTP operations available for inspection.',
          mimeType: 'application/json'
        }
      ]
    },
    {
      id: 'op-mcp-prompts',
      method: 'prompts/list',
      name: 'List prompts',
      category: 'prompts',
      items: [
        {
          name: 'explain_capture',
          title: 'Explain capture',
          description: 'Explain a captured request and its response.',
          arguments: [
            {
              name: 'operation_id',
              description: 'Identifier of the captured operation.',
              required: true
            }
          ]
        }
      ]
    }
  ].map(({ id, method, name, category, items }) => ({
    ...discoveryOperation,
    id,
    path: '/mcp/' + method,
    url: 'https://mcp.acme.test/mcp/' + method,
    tags: ['env:staging', 'mcp.' + category + '.list'],
    requestHeaders: jsonHeaders,
    responseHeaders: headers([
      ['Content-Type', 'application/json'],
      ['X-Request-Id', id]
    ]),
    body: { jsonrpc: '2.0', id: 22, method, params: {} },
    response: { jsonrpc: '2.0', id: 22, result: { [category]: items } },
    meta: { mcp: { method, name, category } }
  }))
];
export function initialOperations() {
  const fixture = new URLSearchParams(location.search).get('fixture');
  return structuredClone(
    fixture === 'mcp-discovery'
      ? [...discoveryVariants, ...operations]
      : fixture === 'reference'
        ? operations.slice(0, 4)
        : fixture === 'core'
          ? operations
          : [operations[0], ...discoveryVariants, ...operations.slice(1)]
  );
}
export const pretty = (value) =>
  typeof value === 'string' ? value : JSON.stringify(value, null, 2);
