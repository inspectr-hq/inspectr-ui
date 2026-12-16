import React from 'react';
import TracingApp from '../src/components/tracing/TracingApp.jsx';
import { InspectrTheme } from '../src/components/ui/theme.jsx';
import InspectrContext from '../src/context/InspectrContext.jsx';
import { createNamespacedStorageAdapter } from '../src/utils/storageAdapter.js';
import { httpOperations } from './fixtures/inspectrFixtures.js';
import { initialOperations } from '../docs/design/2026-11-20-inspectr/prototype/src/fixtures.js';
import { createPrototypeTraceFixture } from './fixtures/prototypeTraceFixtures.js';
import { websiteMcpToolsTrace } from './fixtures/websiteMcpTrace.js';

export default {
  title: 'Apps/Tracing/TracingApp',
  component: TracingApp,
  decorators: [
    (Story) => (
      <InspectrTheme>
        <Story />
      </InspectrTheme>
    )
  ]
};

const traceListResponse = {
  traces: [
    {
      trace_id: 'demo-trace-12345',
      operation_count: 2,
      first_seen: '2025-11-06T21:32:26Z',
      last_seen: '2025-11-06T21:33:14Z',
      sources: ['inspectr-directive']
    },
    {
      trace_id: '6a1b2c3d4e5f6a7b-AMS',
      operation_count: 1,
      first_seen: '2025-11-06T21:32:10Z',
      last_seen: '2025-11-06T21:32:10Z',
      sources: ['cf-ray']
    },
    {
      trace_id: 'xyz-7890',
      operation_count: 2,
      first_seen: '2025-10-29T21:44:40Z',
      last_seen: '2025-10-29T21:45:00Z',
      sources: ['rule:a96e1c4b-3419-4dd2-9c19-a0be3b0dc57f']
    }
  ],
  meta: {
    total: 3,
    page: 1,
    limit: 50,
    total_pages: 1
  },
  links: {
    current: '/api/traces?limit=50&page=1'
  }
};

const traceDetailResponses = {
  'demo-trace-12345': {
    trace: {
      trace_id: 'demo-trace-12345',
      operation_count: 2,
      first_seen: '2025-11-06T21:32:26Z',
      last_seen: '2025-11-06T21:33:14Z',
      sources: ['inspectr-directive']
    },
    operations: [
      {
        version: '1.0',
        operation_id: 'ccd30230-9c8f-452a-9d24-54387387e8dc',
        correlation_id: 'xyz-7890',
        request: {
          method: 'GET',
          url: 'http://localhost:4005/api/cloudflare/trace',
          path: '/api/cloudflare/trace',
          server: 'http://localhost:4005',
          client_ip: '::1',
          http_version: 'HTTP/1.1',
          headers: [
            { name: 'Accept', value: '*/*' },
            { name: 'Accept-Encoding', value: 'gzip, deflate, br' },
            { name: 'Connection', value: 'keep-alive' },
            { name: 'Postman-Token', value: 'edc6fa46-e6f9-4be8-9e7c-2b5cb549252e' },
            { name: 'User-Agent', value: 'PostmanRuntime/7.49.1' }
          ],
          headers_size: 141,
          query_params: null,
          cookies: null,
          body: '{"message":"Simulated Cloudflare trace headers set on response"}',
          body_size: 0,
          timestamp: '2025-11-06T21:32:26.751729Z'
        },
        response: {
          status: 200,
          status_text: 'OK',
          http_version: 'HTTP/1.1',
          headers: [
            { name: 'Alt-Svc', value: 'h3=":443"; ma=86400' },
            { name: 'Cf-Cache-Status', value: 'DYNAMIC' },
            { name: 'Cf-Ray', value: '17f00a66257b28afd804ac8a1eef2-AMS' },
            { name: 'Connection', value: 'keep-alive' },
            { name: 'Content-Type', value: 'application/json' },
            { name: 'Date', value: 'Thu, 06 Nov 2025 21:32:26 GMT' },
            { name: 'Keep-Alive', value: 'timeout=5' },
            {
              name: 'Nel',
              value:
                '{"report_to":"cf-nel","max_age":604800,"success_fraction":0,"failure_fraction":0.01}'
            },
            {
              name: 'Report-To',
              value:
                '{"group":"cf-nel","max_age":604800,"endpoints":[{"url":"https://a.nel.cloudflare.com/report/v3"}]}'
            },
            { name: 'Server', value: 'cloudflare' },
            {
              name: 'Traceparent',
              value: '00-fdd1015e5c368e6b4f386c29910ad221-49e9782ddb19bbbf-01'
            },
            { name: 'Tracestate', value: 'cf=trace' }
          ],
          headers_size: 481,
          cookies: null,
          body: '{"message":"Simulated Cloudflare trace headers set on response","headers":{"cf-ray":"17f00a66257b28afd804ac8a1eef2-AMS","cf-cache-status":"DYNAMIC","server":"cloudflare","traceparent":"00-fdd1015e5c368e6b4f386c29910ad221-49e9782ddb19bbbf-01","tracestate":"cf=trace"}}',
          body_size: 267,
          timestamp: '2025-11-06T22:32:26.756322+01:00'
        },
        timing: {
          request: '2025-11-06T21:32:26.751729Z',
          response: '2025-11-06T22:32:26.756322+01:00',
          duration: 4
        },
        meta: {
          proxy: {
            instance: 'localhost:8080',
            url: 'http://localhost:8080/api/cloudflare/trace'
          },
          ingress: {
            headers: {
              'Cf-Ray': '6a1b2c3d4e5f6a7b-AMS'
            }
          },
          inspectr: {
            directives: {
              'inspectr-trace-id': 'demo-trace-12345'
            }
          },
          trace: {
            trace_id: 'demo-trace-12345',
            source: 'inspectr-directive',
            generic: {
              'cf-ray': '6a1b2c3d4e5f6a7b-AMS'
            }
          }
        }
      },
      {
        version: '1.0',
        operation_id: 'e069e143-0af7-4f6c-974b-7aa344f38907',
        correlation_id: 'xyz-7890',
        request: {
          method: 'GET',
          url: 'http://localhost:4005/api/cloudflare/trace',
          path: '/api/cloudflare/trace',
          server: 'http://localhost:4005',
          client_ip: '::1',
          http_version: 'HTTP/1.1',
          headers: [
            { name: 'Accept', value: '*/*' },
            { name: 'Accept-Encoding', value: 'gzip, deflate, br' },
            { name: 'Connection', value: 'keep-alive' },
            { name: 'Postman-Token', value: 'a7afa6de-ba4e-47c7-b985-803541f2099b' },
            { name: 'User-Agent', value: 'PostmanRuntime/7.49.1' }
          ],
          headers_size: 141,
          query_params: null,
          cookies: null,
          body: '',
          body_size: 0,
          timestamp: '2025-11-06T21:33:14.38258Z'
        },
        response: {
          status: 200,
          status_text: 'OK',
          http_version: 'HTTP/1.1',
          headers: [
            { name: 'Alt-Svc', value: 'h3=":443"; ma=86400' },
            { name: 'Cf-Cache-Status', value: 'DYNAMIC' },
            { name: 'Cf-Ray', value: 'e64a1e28beecbee7d240fbb4e095b-AMS' },
            { name: 'Connection', value: 'keep-alive' },
            { name: 'Content-Type', value: 'application/json' },
            { name: 'Date', value: 'Thu, 06 Nov 2025 21:33:14 GMT' },
            { name: 'Keep-Alive', value: 'timeout=5' },
            {
              name: 'Nel',
              value:
                '{"report_to":"cf-nel","max_age":604800,"success_fraction":0,"failure_fraction":0.01}'
            },
            {
              name: 'Report-To',
              value:
                '{"group":"cf-nel","max_age":604800,"endpoints":[{"url":"https://a.nel.cloudflare.com/report/v3"}]}'
            },
            { name: 'Server', value: 'cloudflare' },
            {
              name: 'Traceparent',
              value: '00-a4a597313fb39a895c1bce12cc66c708-02f0da65433b7cf2-01'
            },
            { name: 'Tracestate', value: 'cf=trace' }
          ],
          headers_size: 481,
          cookies: null,
          body: '{"message":"Simulated Cloudflare trace headers set on response","headers":{"cf-ray":"e64a1e28beecbee7d240fbb4e095b-AMS","cf-cache-status":"DYNAMIC","server":"cloudflare","traceparent":"00-a4a597313fb39a895c1bce12cc66c708-02f0da65433b7cf2-01","tracestate":"cf=trace"}}',
          body_size: 267,
          timestamp: '2025-11-06T22:33:14.390486+01:00'
        },
        timing: {
          request: '2025-11-06T21:33:14.38258Z',
          response: '2025-11-06T22:33:14.390486+01:00',
          duration: 7
        },
        meta: {
          proxy: {
            instance: 'localhost:8080',
            url: 'http://localhost:8080/api/cloudflare/trace'
          },
          ingress: {
            headers: {
              'Cf-Ray': '6a1b2c3d4e5f6a7b-AMS'
            }
          },
          inspectr: {
            directives: {
              'inspectr-trace-id': 'demo-trace-12345'
            }
          },
          trace: {
            trace_id: 'demo-trace-12345',
            source: 'inspectr-directive',
            generic: {
              'cf-ray': '6a1b2c3d4e5f6a7b-AMS'
            }
          }
        }
      }
    ],
    meta: {
      total: 2,
      page: 1,
      limit: 50,
      total_pages: 1
    },
    links: {
      current: '/api/traces/demo-trace-12345?limit=50&page=1'
    }
  }
};

const mcpTraceId = 'mcp-inventory-demo';
const mcpTimestamp = '2026-01-15T12:00:00.000Z';
const mcpTraceOperations = [
  {
    version: '1.0',
    operation_id: 'mcp-inventory-initialize',
    correlation_id: mcpTraceId,
    request: {
      method: 'POST',
      url: 'https://mcp.acme.test/mcp',
      path: '/mcp',
      server: 'mcp.acme.test',
      timestamp: mcpTimestamp,
      headers: [{ name: 'Content-Type', value: 'application/json' }],
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-03-26',
          capabilities: {},
          clientInfo: { name: 'Inspectr', version: '1.9.3' }
        }
      })
    },
    response: {
      status: 200,
      status_text: 'OK',
      headers: [{ name: 'Content-Type', value: 'application/json' }],
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        result: {
          protocolVersion: '2025-03-26',
          capabilities: { tools: {} },
          serverInfo: { name: 'Acme Inventory MCP', version: '2.4.0' }
        }
      }),
      timestamp: mcpTimestamp
    },
    timing: { duration: 18 },
    meta: {
      mcp: { method: 'initialize', category: 'session' },
      trace: { trace_id: mcpTraceId, source: 'mcp' }
    }
  },
  {
    version: '1.0',
    operation_id: 'mcp-inventory-tools-list',
    correlation_id: mcpTraceId,
    request: {
      method: 'POST',
      url: 'https://mcp.acme.test/mcp',
      path: '/mcp',
      server: 'mcp.acme.test',
      timestamp: '2026-01-15T12:00:00.120Z',
      headers: [{ name: 'Content-Type', value: 'application/json' }],
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} })
    },
    response: {
      status: 200,
      status_text: 'OK',
      headers: [{ name: 'Content-Type', value: 'application/json' }],
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        result: {
          tools: [
            {
              name: 'lookup_inventory',
              description: 'Check available and reserved stock for a SKU in a warehouse.',
              inputSchema: {
                type: 'object',
                properties: {
                  sku: { type: 'string', description: 'Product SKU to look up' },
                  warehouse: { type: 'string', description: 'Warehouse code' }
                },
                required: ['sku', 'warehouse']
              }
            }
          ]
        }
      }),
      timestamp: '2026-01-15T12:00:00.142Z'
    },
    timing: { duration: 22 },
    meta: {
      mcp: { method: 'tools/list', category: 'tool' },
      trace: { trace_id: mcpTraceId, source: 'mcp' }
    }
  },
  {
    ...httpOperations[3],
    operation_id: 'mcp-inventory-tool-call',
    correlation_id: mcpTraceId,
    request: {
      ...httpOperations[3].request,
      url: 'https://mcp.acme.test/mcp',
      path: '/mcp',
      server: 'mcp.acme.test',
      timestamp: '2026-01-15T12:00:00.350Z',
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'lookup_inventory',
          arguments: { sku: 'linen-shirt', warehouse: 'eu-west' }
        }
      })
    },
    response: {
      ...httpOperations[3].response,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 3,
        result: {
          content: [{ type: 'text', text: '18 units available, 3 reserved.' }],
          structuredContent: {
            sku: 'linen-shirt',
            warehouse: 'eu-west',
            available: 18,
            reserved: 3
          }
        }
      }),
      timestamp: '2026-01-15T12:00:00.591Z'
    },
    timing: { duration: 241 },
    meta: {
      ...httpOperations[3].meta,
      mcp: {
        category: 'tool',
        method: 'tools/call',
        name: 'lookup_inventory',
        tokens: { request: 48, response: 32 }
      },
      trace: { trace_id: mcpTraceId, source: 'mcp' }
    }
  }
];

const mcpTraceSummary = {
  trace_id: mcpTraceId,
  operation_count: mcpTraceOperations.length,
  first_seen: mcpTimestamp,
  last_seen: '2026-01-15T12:00:00.591Z',
  sources: ['mcp']
};

const mcpTraceListResponse = {
  traces: [mcpTraceSummary],
  meta: { total: 1, page: 1, limit: 50, total_pages: 1 },
  links: { current: '/api/traces?limit=50&page=1' }
};

const mcpTraceDetailResponses = {
  [mcpTraceId]: {
    trace: mcpTraceSummary,
    operations: mcpTraceOperations,
    meta: { total: mcpTraceOperations.length, page: 1, limit: 50, total_pages: 1 },
    links: { current: `/api/traces/${mcpTraceId}?limit=50&page=1` }
  }
};

const richMcpTraceId = 'trace-order-fulfillment-8421';
const richMcpStartedAt = '2026-11-22T10:14:31.800Z';
const makeRichMcpOperation = ({
  id,
  method,
  name,
  requestId,
  arguments: requestArguments,
  result,
  error,
  startOffset,
  duration,
  status = 200,
  tokens
}) => {
  const requestTimestamp = new Date(Date.parse(richMcpStartedAt) + startOffset).toISOString();
  const responseTimestamp = new Date(Date.parse(requestTimestamp) + duration).toISOString();
  const responsePayload = error
    ? { jsonrpc: '2.0', id: requestId, error }
    : { jsonrpc: '2.0', id: requestId, result };
  const requestPayload = {
    jsonrpc: '2.0',
    id: requestId,
    method,
    params: method === 'tools/call' ? { name, arguments: requestArguments } : {}
  };

  return {
    version: '1.0',
    operation_id: id,
    correlation_id: richMcpTraceId,
    request: {
      method: 'POST',
      url: 'https://mcp.shop.example/mcp',
      path: '/mcp',
      server: 'mcp.shop.example',
      timestamp: requestTimestamp,
      headers: [
        { name: 'Content-Type', value: 'application/json' },
        { name: 'Mcp-Session-Id', value: 'session-shop-2026-0142' },
        {
          name: 'Traceparent',
          value: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'
        }
      ],
      body: JSON.stringify(requestPayload)
    },
    response: {
      status,
      status_text: status >= 400 ? 'Conflict' : 'OK',
      headers: [{ name: 'Content-Type', value: 'application/json' }],
      body: JSON.stringify(responsePayload),
      timestamp: responseTimestamp
    },
    timing: { duration },
    meta: {
      protocol: 'mcp',
      mcp: {
        method,
        name,
        category: method === 'tools/list' ? 'tools' : 'tool',
        tokens
      },
      trace: {
        trace_id: richMcpTraceId,
        source: 'mcp',
        parent_span_id: '00f067aa0ba902b7'
      }
    }
  };
};

const richMcpTraceOperations = [
  makeRichMcpOperation({
    id: 'order-fulfillment-tools',
    method: 'tools/list',
    name: 'List tools',
    requestId: 'tools-1',
    result: {
      tools: [
        {
          name: 'get_order',
          title: 'Get order',
          description: 'Load order status, line items, and delivery preferences.',
          inputSchema: {
            type: 'object',
            properties: { order_id: { type: 'string', pattern: '^ord_' } },
            required: ['order_id']
          }
        },
        {
          name: 'check_inventory',
          title: 'Check inventory',
          description: 'Check available and reserved units by SKU and warehouse.',
          inputSchema: {
            type: 'object',
            properties: {
              sku: { type: 'string' },
              warehouse: { type: 'string', enum: ['ams-01', 'rtm-02', 'ber-01'] }
            },
            required: ['sku', 'warehouse']
          }
        },
        {
          name: 'prepare_order_fulfillment',
          title: 'Prepare order fulfillment',
          description: 'Reserve stock and return eligible shipping options.'
        }
      ]
    },
    startOffset: 0,
    duration: 24,
    tokens: { request: 19, response: 638, total: 657 }
  }),
  makeRichMcpOperation({
    id: 'order-fulfillment-get-order',
    method: 'tools/call',
    name: 'get_order',
    requestId: 'call-201',
    arguments: { order_id: 'ord_2026_008421', include: ['line_items', 'delivery'] },
    result: {
      structuredContent: {
        order_id: 'ord_2026_008421',
        status: 'paid',
        customer: { region: 'NL-NH', tier: 'standard' },
        line_items: [
          { sku: 'linen-shirt-sand-m', quantity: 2, unit_price: 49.5 },
          { sku: 'canvas-tote-natural', quantity: 1, unit_price: 18 }
        ],
        delivery: { postal_code: '1012AB', preference: 'weekday' },
        currency: 'EUR',
        subtotal: 117
      },
      content: [{ type: 'text', text: 'Loaded paid order ord_2026_008421 with 2 line items.' }]
    },
    startOffset: 68,
    duration: 91,
    tokens: { request: 52, response: 214, total: 266 }
  }),
  makeRichMcpOperation({
    id: 'order-fulfillment-inventory-check',
    method: 'tools/call',
    name: 'check_inventory',
    requestId: 'call-202',
    arguments: { sku: 'linen-shirt-sand-m', warehouse: 'ams-01' },
    error: {
      code: -32009,
      message: 'Insufficient available inventory',
      data: { available: 1, requested: 2 }
    },
    startOffset: 196,
    duration: 73,
    status: 409,
    tokens: { request: 34, response: 44, total: 78 }
  }),
  makeRichMcpOperation({
    id: 'order-fulfillment-recheck',
    method: 'tools/call',
    name: 'check_inventory',
    requestId: 'call-203',
    arguments: { sku: 'linen-shirt-sand-m', warehouse: 'rtm-02' },
    result: {
      structuredContent: {
        sku: 'linen-shirt-sand-m',
        warehouse: 'rtm-02',
        available: 8,
        reserved: 2
      },
      content: [{ type: 'text', text: '8 units available at rtm-02.' }]
    },
    startOffset: 306,
    duration: 58,
    tokens: { request: 35, response: 72, total: 107 }
  }),
  makeRichMcpOperation({
    id: 'order-fulfillment-prepare',
    method: 'tools/call',
    name: 'prepare_order_fulfillment',
    requestId: 'call-204',
    arguments: {
      order_id: 'ord_2026_008421',
      warehouse: 'rtm-02',
      reserve_inventory: true,
      preferred_carrier: 'dhl'
    },
    result: {
      structuredContent: {
        fulfillment_id: 'ful_01JCV8C2D6KQ',
        order_id: 'ord_2026_008421',
        status: 'ready_to_ship',
        warehouse: 'rtm-02',
        reservation: { id: 'res_01JCV8C2D6KQ', expires_at: '2026-11-22T10:29:32.000Z' },
        shipping_options: [
          { carrier: 'dhl', service: 'parcel_connect', estimated_days: 2, cost: 6.95 },
          { carrier: 'postnl', service: 'standard', estimated_days: 3, cost: 5.5 }
        ],
        totals: { subtotal: 117, shipping: 6.95, tax: 26.03, total: 149.98, currency: 'EUR' }
      },
      content: [{ type: 'text', text: 'Fulfillment is ready. Inventory reserved at rtm-02.' }]
    },
    startOffset: 402,
    duration: 264,
    tokens: { request: 83, response: 428, total: 511 }
  })
];

const richMcpTraceSummary = {
  trace_id: richMcpTraceId,
  operation_count: richMcpTraceOperations.length,
  first_seen: richMcpTraceOperations[0].request.timestamp,
  last_seen: richMcpTraceOperations.at(-1).response.timestamp,
  sources: ['mcp']
};

const richMcpTraceListResponse = {
  traces: [richMcpTraceSummary],
  meta: { total: 1, page: 1, limit: 50, total_pages: 1 },
  links: { current: '/api/traces?limit=50&page=1' }
};

const richMcpTraceDetailResponses = {
  [richMcpTraceId]: {
    trace: richMcpTraceSummary,
    operations: richMcpTraceOperations,
    meta: { total: richMcpTraceOperations.length, page: 1, limit: 50, total_pages: 1 },
    links: { current: `/api/traces/${richMcpTraceId}?limit=50&page=1` }
  }
};

const observedMcpTraceId = 'e81aa7c7545f48f395062dc3782e738a';
const observedMcpStartedAt = '2026-11-22T13:27:02.439Z';
const makeObservedMcpOperation = ({
  operationId,
  requestMethod,
  mcpMethod,
  requestId,
  params = {},
  result,
  status,
  statusText,
  startOffset,
  duration
}) => {
  const requestTimestamp = new Date(Date.parse(observedMcpStartedAt) + startOffset).toISOString();
  const responseTimestamp = new Date(Date.parse(requestTimestamp) + duration).toISOString();
  const requestBody = mcpMethod
    ? JSON.stringify({ jsonrpc: '2.0', id: requestId, method: mcpMethod, params })
    : '';
  const responseBody =
    result === undefined ? '' : JSON.stringify({ jsonrpc: '2.0', id: requestId, result });

  return {
    version: '1.0',
    operation_id: operationId,
    correlation_id: 'xyz-7890',
    request: {
      method: requestMethod,
      url: 'http://localhost:8765/mcp',
      path: '/mcp',
      server: 'http://localhost:8765',
      timestamp: requestTimestamp,
      headers:
        requestMethod === 'GET'
          ? [
              { name: 'Accept', value: 'text/event-stream' },
              { name: 'Mcp-Session-Id', value: observedMcpTraceId }
            ]
          : [
              { name: 'Content-Type', value: 'application/json' },
              { name: 'Mcp-Session-Id', value: observedMcpTraceId }
            ],
      body: requestBody
    },
    response: {
      status,
      status_text: statusText,
      headers: responseBody ? [{ name: 'Content-Type', value: 'application/json' }] : [],
      body: responseBody,
      timestamp: responseTimestamp
    },
    timing: { duration },
    meta: {
      protocol: 'mcp',
      mcp: {
        method: mcpMethod || 'stream',
        category:
          mcpMethod === 'tools/list'
            ? 'tools'
            : mcpMethod === 'prompts/list'
              ? 'prompts'
              : mcpMethod === 'resources/list'
                ? 'resources'
                : mcpMethod?.startsWith('notifications/')
                  ? 'session'
                  : 'tool',
        ...(mcpMethod === 'tools/call' ? { name: params.name } : {})
      },
      trace: { trace_id: observedMcpTraceId, source: 'mcp' }
    }
  };
};

const observedMcpTraceOperations = [
  makeObservedMcpOperation({
    operationId: 'aeeb8c7a-d899-419a-b567-a4f6850cdbf3',
    requestMethod: 'POST',
    mcpMethod: 'notifications/initialized',
    requestId: null,
    status: 202,
    statusText: 'Accepted',
    startOffset: 0,
    duration: 5
  }),
  makeObservedMcpOperation({
    operationId: '90ae1aca-0d66-4caa-9a66-f25daa42064a',
    requestMethod: 'GET',
    status: 0,
    statusText: '',
    startOffset: 1279,
    duration: 0
  }),
  makeObservedMcpOperation({
    operationId: '11178c60-546a-427b-8a2c-d259acd52a1b',
    requestMethod: 'POST',
    mcpMethod: 'tools/list',
    requestId: 1,
    result: { tools: [{ name: 'search_tags' }, { name: 'get_tag_last_value' }] },
    status: 200,
    statusText: 'OK',
    startOffset: 1279,
    duration: 176
  }),
  makeObservedMcpOperation({
    operationId: 'observed-mcp-prompts-list',
    requestMethod: 'POST',
    mcpMethod: 'prompts/list',
    requestId: 2,
    result: { prompts: [] },
    status: 200,
    statusText: 'OK',
    startOffset: 1313,
    duration: 167
  }),
  makeObservedMcpOperation({
    operationId: 'observed-mcp-resources-list',
    requestMethod: 'POST',
    mcpMethod: 'resources/list',
    requestId: 3,
    result: { resources: [] },
    status: 200,
    statusText: 'OK',
    startOffset: 1323,
    duration: 206
  }),
  makeObservedMcpOperation({
    operationId: 'observed-mcp-search-tags',
    requestMethod: 'POST',
    mcpMethod: 'tools/call',
    requestId: 4,
    params: { name: 'search_tags', arguments: { name: '*PUMP*' } },
    result: {
      content: [{ type: 'text', text: '2 matching tags found.' }],
      structuredContent: {
        tags: [
          { name: 'PLANT-A-PUMP-01.FLOW', tag_type: 'ANALOG' },
          { name: 'PLANT-A-PUMP-02.FLOW', tag_type: 'ANALOG' }
        ],
        has_more: false
      }
    },
    status: 200,
    statusText: 'OK',
    startOffset: 34031,
    duration: 3160
  }),
  makeObservedMcpOperation({
    operationId: 'ed923cef-b3fb-4493-bc2e-fd217d423a26',
    requestMethod: 'POST',
    mcpMethod: 'tools/call',
    requestId: 5,
    params: {
      name: 'get_tag_last_value',
      arguments: { tag_identifiers: ['tag-pump-01-flow', 'tag-pump-02-flow'] }
    },
    result: {
      content: [{ type: 'text', text: 'Returned the latest values for two flow tags.' }],
      structuredContent: {
        rows: [
          { name: 'PLANT-A-PUMP-01.FLOW', value: 42.8, unit: 'm3/h' },
          { name: 'PLANT-A-PUMP-02.FLOW', value: 39.6, unit: 'm3/h' }
        ],
        warnings: []
      }
    },
    status: 200,
    statusText: 'OK',
    startOffset: 41438,
    duration: 4160
  })
];

const observedMcpTraceSummary = {
  trace_id: observedMcpTraceId,
  operation_count: observedMcpTraceOperations.length,
  first_seen: observedMcpTraceOperations[0].request.timestamp,
  last_seen: observedMcpTraceOperations.at(-1).request.timestamp,
  sources: ['mcp']
};

const observedMcpTraceListResponse = {
  traces: [observedMcpTraceSummary],
  meta: { total: 1, page: 1, limit: 50, total_pages: 1 },
  links: { current: '/api/traces?limit=50&page=1' }
};

const observedMcpTraceDetailResponses = {
  [observedMcpTraceId]: {
    trace: observedMcpTraceSummary,
    operations: observedMcpTraceOperations,
    meta: { total: observedMcpTraceOperations.length, page: 1, limit: 50, total_pages: 1 },
    links: { current: `/api/traces/${observedMcpTraceId}?limit=50&page=1` }
  }
};

const largeTraceId = 'trace-high-volume-75';
const largeTraceOperations = Array.from({ length: 75 }, (_, index) => {
  const source = httpOperations[index % httpOperations.length];
  const operationId = `trace-operation-${String(index + 1).padStart(3, '0')}`;
  const timestamp = new Date(Date.UTC(2026, 0, 15, 12, index)).toISOString();

  return {
    ...source,
    version: '1.0',
    id: operationId,
    operation_id: operationId,
    correlation_id: largeTraceId,
    request: { ...source.request, timestamp },
    response: { ...source.response, timestamp },
    meta: {
      ...source.meta,
      trace: { trace_id: largeTraceId, source: 'inspectr-directive' }
    }
  };
});

const largeTraceSummary = {
  trace_id: largeTraceId,
  operation_count: largeTraceOperations.length,
  first_seen: largeTraceOperations[0].request.timestamp,
  last_seen: largeTraceOperations.at(-1).request.timestamp,
  sources: ['inspectr-directive']
};

const largeTraceListResponse = {
  traces: [largeTraceSummary],
  meta: { total: 1, page: 1, limit: 50, total_pages: 1 },
  links: { current: '/api/traces?limit=50&page=1' }
};

const largeTraceDetailResponses = {
  [largeTraceId]: {
    trace: largeTraceSummary,
    operations: largeTraceOperations,
    meta: { total: largeTraceOperations.length, page: 1, limit: 100, total_pages: 1 },
    links: { current: `/api/traces/${largeTraceId}?limit=100&page=1` }
  }
};

const websiteInspectrTraceId = '345HGJ45767TYI8H';
const websiteInspectrOperations = Array.from({ length: 84 }, (_, index) => {
  const isPing = index % 2 === 1;
  const group = Math.floor(index / 2) + 1;
  const operationId = `website-inspectr-operation-${String(index + 1).padStart(3, '0')}`;
  const requestTime = new Date(Date.UTC(2025, 11, 13, 23, 34, 45, index * 250)).toISOString();
  const responseTime = new Date(Date.parse(requestTime) + 1).toISOString();
  const responseBody = isPing
    ? { status: 'ok' }
    : {
        name: 'Inspectr',
        description: 'Simplifying API, MCP calls and webhook debugging',
        version: 'latest',
        status: 'ok'
      };

  return {
    version: '1.0',
    operation_id: operationId,
    correlation_id: `req-${String(group).padStart(3, '0')}`,
    request: {
      method: 'GET',
      url: `http://localhost:4005${isPing ? '/api/ping' : '/api'}`,
      path: isPing ? '/api/ping' : '/api',
      server: 'http://localhost:4005',
      timestamp: requestTime,
      headers: [{ name: 'Accept', value: 'application/json' }],
      body: '',
      body_size: 0
    },
    response: {
      status: 200,
      status_text: 'OK',
      headers: [{ name: 'Content-Type', value: 'application/json' }],
      body: JSON.stringify(responseBody),
      timestamp: responseTime
    },
    timing: { request: requestTime, response: responseTime, duration: 1 },
    meta: { trace: { trace_id: websiteInspectrTraceId, source: 'x-request-id' } }
  };
});

const websiteInspectrTraceSummary = {
  trace_id: websiteInspectrTraceId,
  operation_count: websiteInspectrOperations.length,
  first_seen: websiteInspectrOperations[0].request.timestamp,
  last_seen: websiteInspectrOperations.at(-1).request.timestamp,
  sources: ['x-request-id']
};

const websiteInspectrTraceListResponse = {
  traces: [websiteInspectrTraceSummary],
  meta: { total: 1, page: 1, limit: 50, total_pages: 1 },
  links: { current: '/api/traces?limit=50&page=1' }
};

const websiteInspectrTraceDetailResponses = {
  [websiteInspectrTraceId]: {
    trace: websiteInspectrTraceSummary,
    operations: websiteInspectrOperations,
    meta: { total: websiteInspectrOperations.length, page: 1, limit: 100, total_pages: 1 },
    links: { current: `/api/traces/${websiteInspectrTraceId}?limit=100&page=1` }
  }
};

const createMockClient = ({
  listResponse = traceListResponse,
  detailResponses = traceDetailResponses,
  listDelay = 50,
  detailDelay = 50,
  listError,
  detailError
} = {}) => ({
  traces: {
    list: async (options = {}) => {
      if (listDelay) {
        await new Promise((resolve) => setTimeout(resolve, listDelay));
      }
      if (listError) {
        throw listError;
      }
      return listResponse;
    },
    get: async (traceId, options = {}) => {
      if (detailDelay) {
        await new Promise((resolve) => setTimeout(resolve, detailDelay));
      }
      if (detailError) {
        throw detailError;
      }
      if (detailResponses && detailResponses[traceId]) {
        const response = detailResponses[traceId];
        return typeof response === 'function' ? response(options) : response;
      }
      const summaries = listResponse?.traces || [];
      const summary = summaries.find((trace) => trace.trace_id === traceId);
      const safeTrace = summary || {
        trace_id: traceId,
        operation_count: 0,
        first_seen: null,
        last_seen: null,
        sources: []
      };
      return {
        trace: safeTrace,
        operations: [],
        meta: {
          total: 0,
          page: 1,
          limit: 50,
          total_pages: 1
        },
        links: {
          current: `/api/traces/${traceId}?limit=50&page=1`
        }
      };
    }
  }
});

const MockProvider = ({ client, children }) => {
  const storageAdapter = React.useMemo(
    () => createNamespacedStorageAdapter('storybook-tracing'),
    []
  );
  return (
    <InspectrContext.Provider value={{ client, storageAdapter }}>
      {children}
    </InspectrContext.Provider>
  );
};

export const Default = () => (
  <MockProvider client={createMockClient()}>
    <TracingApp route={{ params: {} }} />
  </MockProvider>
);

export const Empty = () => (
  <MockProvider
    client={createMockClient({
      listResponse: {
        traces: [],
        meta: { total: 0, page: 1, limit: 50, total_pages: 1 },
        links: { current: '/api/traces?limit=50&page=1' }
      },
      detailDelay: 0
    })}
  >
    <TracingApp route={{ params: {} }} />
  </MockProvider>
);

export const Loading = () => (
  <MockProvider
    client={createMockClient({
      listDelay: 30000,
      detailDelay: 0
    })}
  >
    <TracingApp route={{ params: {} }} />
  </MockProvider>
);

export const ListError = () => (
  <MockProvider
    client={createMockClient({
      listError: new Error('Trace list failed (500)'),
      detailDelay: 0
    })}
  >
    <TracingApp route={{ params: {} }} />
  </MockProvider>
);

export const McpOperations = () => (
  <MockProvider
    client={createMockClient({
      listResponse: mcpTraceListResponse,
      detailResponses: mcpTraceDetailResponses,
      listDelay: 0,
      detailDelay: 0
    })}
  >
    <TracingApp route={{ params: { trace: mcpTraceId, operation: 'mcp-inventory-tool-call' } }} />
  </MockProvider>
);

export const RichMcpWorkflow = () => (
  <MockProvider
    client={createMockClient({
      listResponse: richMcpTraceListResponse,
      detailResponses: richMcpTraceDetailResponses,
      listDelay: 0,
      detailDelay: 0
    })}
  >
    <TracingApp
      route={{ params: { trace: richMcpTraceId, operation: 'order-fulfillment-prepare' } }}
    />
  </MockProvider>
);

export const ObservedTrendMinerTrace = () => (
  <MockProvider
    client={createMockClient({
      listResponse: observedMcpTraceListResponse,
      detailResponses: observedMcpTraceDetailResponses,
      listDelay: 0,
      detailDelay: 0
    })}
  >
    <TracingApp
      route={{
        params: { trace: observedMcpTraceId, operation: 'ed923cef-b3fb-4493-bc2e-fd217d423a26' }
      }}
    />
  </MockProvider>
);

export const LargeTrace = () => (
  <MockProvider
    client={createMockClient({
      listResponse: largeTraceListResponse,
      detailResponses: largeTraceDetailResponses,
      listDelay: 0,
      detailDelay: 0
    })}
  >
    <TracingApp route={{ params: { trace: largeTraceId } }} />
  </MockProvider>
);

export const WebsiteInspectrTrace = () => (
  <MockProvider
    client={createMockClient({
      listResponse: websiteInspectrTraceListResponse,
      detailResponses: websiteInspectrTraceDetailResponses,
      listDelay: 0,
      detailDelay: 0
    })}
  >
    <TracingApp
      route={{
        params: {
          trace: websiteInspectrTraceId,
          operation: 'website-inspectr-operation-001'
        }
      }}
    />
  </MockProvider>
);

// Same captured samples as the approved prototype, through production trace adapters.
function PrototypeTrace({ operationId }) {
  const origin = initialOperations().find((operation) => operation.id === operationId);
  const { trace: summary, operations } = createPrototypeTraceFixture(origin);
  return (
    <MockProvider
      client={createMockClient({
        listResponse: { traces: [summary], meta: { total: 1, page: 1, limit: 50, total_pages: 1 } },
        detailResponses: {
          [summary.trace_id]: {
            trace: summary,
            operations,
            meta: { total: operations.length, page: 1, limit: 50, total_pages: 1 }
          }
        },
        listDelay: 0,
        detailDelay: 0
      })}
    >
      <TracingApp route={{ params: { trace: summary.trace_id, operation: origin.id } }} />
    </MockProvider>
  );
}
export const PrototypeMcpTrace = () => <PrototypeTrace operationId="op-mcp-stream" />;
export const PrototypeMcpInventoryTrace = () => <PrototypeTrace operationId="op-mcp-inventory" />;
export const PrototypeWebhookTrace = () => <PrototypeTrace operationId="op-payment-webhook" />;

export const WebsiteMcpToolsList = () => {
  const { trace, operations, selectedOperationId } = websiteMcpToolsTrace;
  const client = createMockClient({
    listResponse: { traces: [trace], meta: { total: 1, page: 1, limit: 50, total_pages: 1 } },
    detailResponses: {
      [trace.trace_id]: {
        trace,
        operations,
        meta: { total: operations.length, page: 1, limit: 50, total_pages: 1 }
      }
    },
    listDelay: 0,
    detailDelay: 0
  });
  return (
    <MockProvider client={client}>
      <TracingApp route={{ params: { trace: trace.trace_id, operation: selectedOperationId } }} />
    </MockProvider>
  );
};

// A small page size makes the total/page distinction easy to review.
export const PaginatedTrace = () => (
  <MockProvider
    client={createMockClient({
      listResponse: largeTraceListResponse,
      detailResponses: {
        [largeTraceId]: ({ page = 1 }) => ({
          trace: largeTraceSummary,
          operations: largeTraceOperations.slice((page - 1) * 10, page * 10),
          meta: { total: 75, page, limit: 10, total_pages: 8 }
        })
      },
      listDelay: 0,
      detailDelay: 0
    })}
  >
    <TracingApp route={{ params: { trace: largeTraceId } }} />
  </MockProvider>
);

// The MCP call is on the last page. Search for get_tag_last_value or filter by MCP.
export const SearchAndExport = () => (
  <MockProvider
    client={createMockClient({
      listResponse: largeTraceListResponse,
      detailResponses: {
        [largeTraceId]: ({ page = 1 }) => {
          const operations = largeTraceOperations.map((operation, index) =>
            index === largeTraceOperations.length - 1
              ? {
                  ...observedMcpTraceOperations.at(-1),
                  id: operation.id,
                  operation_id: operation.operation_id,
                  correlation_id: largeTraceId,
                  request: {
                    ...observedMcpTraceOperations.at(-1).request,
                    timestamp: operation.request.timestamp
                  },
                  meta: {
                    ...observedMcpTraceOperations.at(-1).meta,
                    trace: { trace_id: largeTraceId, source: 'mcp' }
                  }
                }
              : operation
          );
          return {
            trace: { ...largeTraceSummary, sources: ['inspectr-directive', 'mcp'] },
            operations: operations.slice((page - 1) * 10, page * 10),
            meta: {
              total: operations.length,
              page,
              limit: 10,
              total_pages: Math.ceil(operations.length / 10)
            }
          };
        }
      },
      listDelay: 0,
      detailDelay: 0
    })}
  >
    <TracingApp route={{ params: { trace: largeTraceId } }} />
  </MockProvider>
);
