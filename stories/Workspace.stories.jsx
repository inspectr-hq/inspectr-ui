import React, { useEffect, useMemo, useState } from 'react';
import InspectrContext from '../src/context/InspectrContext.jsx';
import { WorkspaceContent } from '../src/components/Workspace.jsx';
import { createEventDB } from '../src/utils/eventDB.js';
import {
  createNamespacedStorageAdapter,
  resolveNamespacedStorageKey
} from '../src/utils/storageAdapter.js';
import {
  createInsightsClient,
  largeWorkspaceOperations,
  httpOperations,
  ruleEvents,
  rules,
  rulesActions,
  ruleOperators
} from './fixtures/inspectrFixtures.js';
import { createUsageClient } from './fixtures/usageFixtures.js';
import { createStatisticsClient } from './fixtures/statisticsFixtures.js';
import { createDashboardClient } from './fixtures/dashboardFixtures.js';
import { initialOperations as createPrototypeOperations } from '../docs/design/2026-11-20-inspectr/prototype/src/fixtures.js';
import { createPrototypeTraceFixture } from './fixtures/prototypeTraceFixtures.js';
import { websiteMcpToolsTrace } from './fixtures/websiteMcpTrace.js';
import { guideExampleOperations } from './fixtures/guideExampleFixtures.js';
import { resolveCaptureTheme } from './captureTheme.js';

const STORY_NAMESPACE = 'storybook/workspace';
const STORY_DB_NAME = 'InspectrWorkspaceStory';
const WORKSPACE_TRACE_ID = 'trace-checkout-batch-01';
const REFERENCE_SELECTED_OPERATION_ID = 'op-workspace-reference-api';

const stringifyFixturePayload = (value) => {
  if (value == null) return '';
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
};

const fixtureByteSize = (value) => new TextEncoder().encode(stringifyFixturePayload(value)).length;
const fixtureHeaderSize = (headers = []) =>
  new TextEncoder().encode(headers.map(({ name, value }) => `${name}: ${value}`).join('\r\n'))
    .length;

const adaptPrototypeHistoryOperations = () => {
  const fixture = createPrototypeOperations();
  return fixture.map((operation, index) => {
    const orderedOffset = (fixture.length - index) * 10;
    const requestTimestamp = new Date(
      Date.parse(`${operation.date}T${operation.time}+01:00`) + orderedOffset
    ).toISOString();
    const responseTimestamp = new Date(
      Date.parse(requestTimestamp) + Number(operation.duration || 0)
    ).toISOString();

    return {
      id: operation.id,
      method: operation.method,
      path: operation.path,
      status_code: operation.status,
      time: requestTimestamp,
      duration: operation.duration,
      request: {
        method: operation.method,
        url: operation.url,
        path: operation.path,
        server: new URL(operation.url).origin,
        timestamp: requestTimestamp,
        headers: operation.requestHeaders,
        headers_size: fixtureHeaderSize(operation.requestHeaders),
        query_params: operation.query,
        body: stringifyFixturePayload(operation.body),
        body_size: fixtureByteSize(operation.body)
      },
      response: {
        status: operation.status,
        status_text: operation.statusText,
        headers: operation.responseHeaders,
        headers_size: fixtureHeaderSize(operation.responseHeaders),
        timestamp: responseTimestamp,
        body: stringifyFixturePayload(operation.response),
        body_size: fixtureByteSize(operation.response),
        ...(operation.frames ? { event_frames: operation.frames } : {})
      },
      timing: { duration: operation.duration },
      meta: {
        protocol: operation.protocol,
        tags: operation.tags,
        ...(operation.meta?.mcp ? { mcp: operation.meta.mcp } : {}),
        ...(operation.meta?.inspectr ? { inspectr: operation.meta.inspectr } : {}),
        ...(operation.meta?.trace
          ? { trace: operation.meta.trace }
          : operation.trace
            ? { trace: { trace_id: `trace-${operation.id}`, source: 'storybook-fixture' } }
            : {}),
        ...(operation.kind === 'webhook' ? { webhook: true } : {})
      }
    };
  });
};

const requestHistoryExamples = [
  {
    method: 'GET',
    path: '/',
    status: 200,
    statusText: 'OK',
    response: { message: 'Inspectr is ready' }
  },
  {
    method: 'GET',
    path: '/api',
    status: 200,
    statusText: 'OK',
    response: {
      name: 'Inspectr',
      description: 'Simplifying API, MCP calls and webhook debugging',
      version: 'latest',
      status: 'ok'
    }
  },
  {
    method: 'GET',
    path: '/api/services/inspectr',
    status: 200,
    statusText: 'OK',
    response: { service: 'inspectr', status: 'running', uptime_seconds: 86421 }
  },
  {
    method: 'GET',
    path: '/error',
    status: 500,
    statusText: 'Internal Server Error',
    response: { error: 'simulated_internal_error', request_id: 'req_demo_500' }
  },
  {
    method: 'GET',
    path: '/docs/pricing',
    status: 404,
    statusText: 'Not Found',
    response: { error: 'not_found', path: '/docs/pricing' }
  },
  {
    method: 'GET',
    path: '/changelog',
    status: 200,
    statusText: 'OK',
    response: {
      version: '1.9.3',
      entries: [{ version: '1.9.3', changes: ['MCP tracing improvements'] }]
    }
  },
  {
    method: 'GET',
    path: '/api/versions',
    status: 200,
    statusText: 'OK',
    response: { current: '1.9.3', latest: '1.9.3', update_available: false }
  },
  {
    method: 'POST',
    path: '/api/pong',
    status: 405,
    statusText: 'Method Not Allowed',
    requestBody: { client: 'storybook', sent_at: '2026-11-22T10:34:00.000Z' },
    response: { error: 'method_not_allowed', allowed: ['GET'] }
  },
  {
    method: 'GET',
    path: '/api/ping',
    status: 200,
    statusText: 'OK',
    response: { pong: true, latency_ms: 2 }
  },
  {
    method: 'DELETE',
    path: '/api/services/inspectr/cache',
    status: 204,
    statusText: 'No Content',
    response: null
  },
  {
    method: 'POST',
    path: '/webhooks/orders',
    status: 202,
    statusText: 'Accepted',
    requestBody: { event: 'order.paid', order_id: 'ord_8421', currency: 'EUR', total: 149.98 },
    response: { accepted: true, event_id: 'evt_order_8421' }
  },
  {
    method: 'GET',
    path: '/api/operations?limit=20',
    status: 200,
    statusText: 'OK',
    response: { data: [], meta: { total: 36, page: 1, limit: 20 } }
  }
];

const requestHistoryReferenceOperations = Array.from({ length: 36 }, (_, index) => {
  const example = requestHistoryExamples[index < 2 ? index : 2 + ((index - 2) % 10)];
  const operationId =
    index === 1 ? REFERENCE_SELECTED_OPERATION_ID : `op-workspace-reference-${index + 1}`;
  const timestamp = new Date(Date.UTC(2026, 10, 22, 10, 35, 26) - index * 125000).toISOString();
  const requestHeaders = [
    { name: 'Accept', value: 'application/json, */*' },
    { name: 'User-Agent', value: 'Inspectr-Storybook/1.0' }
  ];

  if (example.requestBody) {
    requestHeaders.push({ name: 'Content-Type', value: 'application/json' });
  }

  return {
    id: operationId,
    request: {
      method: example.method,
      url: `http://localhost:4005${example.path}`,
      path: example.path,
      server: 'http://localhost:4005',
      timestamp,
      headers: requestHeaders,
      ...(example.requestBody ? { body: JSON.stringify(example.requestBody, null, 2) } : {})
    },
    response: {
      status: example.status,
      status_text: example.statusText,
      headers: example.response ? [{ name: 'Content-Type', value: 'application/json' }] : [],
      body: example.response ? JSON.stringify(example.response, null, 2) : '',
      timestamp: new Date(Date.parse(timestamp) + 185).toISOString()
    },
    timing: { duration: 176 + ((index * 29) % 71) },
    meta: {
      tags: ['ENV: production', 'SOURCE: API'],
      ...(index === 1
        ? { trace: { trace_id: 'trace-inspectr-api', source: 'inspectr-directive' } }
        : {})
    }
  };
});

const httpMethodExamples = [
  { method: 'GET', path: '/api/orders/ord_8421', status: 200 },
  { method: 'POST', path: '/api/orders', status: 201 },
  { method: 'PUT', path: '/api/orders/ord_8421', status: 200 },
  { method: 'PATCH', path: '/api/orders/ord_8421', status: 200 },
  { method: 'DELETE', path: '/api/orders/ord_8421/items/item_03', status: 204 },
  { method: 'HEAD', path: '/api/health', status: 200 },
  { method: 'OPTIONS', path: '/api/orders', status: 204 },
  { method: 'TRACE', path: '/api/diagnostics/echo', status: 200 },
  { method: 'CONNECT', path: 'api-gateway.acme.test:443', status: 200 }
];

const httpStatusExamples = [
  { method: 'POST', path: '/api/orders/ord_8422/confirm', status: 202 },
  { method: 'GET', path: '/legacy/orders/8421', status: 301 },
  { method: 'GET', path: '/api/catalog/current', status: 302 },
  { method: 'GET', path: '/api/catalog/releases/1.8', status: 304 },
  { method: 'POST', path: '/api/orders', status: 400 },
  { method: 'GET', path: '/api/account', status: 401 },
  { method: 'DELETE', path: '/api/admin/cache', status: 403 },
  { method: 'GET', path: '/api/orders/ord_missing', status: 404 },
  { method: 'POST', path: '/api/health', status: 405 },
  { method: 'POST', path: '/api/orders/ord_8421/refund', status: 409 },
  { method: 'POST', path: '/api/returns', status: 422 },
  { method: 'POST', path: '/api/auth/token', status: 429 },
  { method: 'GET', path: '/api/reports/daily', status: 500 },
  { method: 'GET', path: '/api/inventory/availability', status: 502 },
  { method: 'POST', path: '/api/fulfillment/dispatch', status: 503 },
  { method: 'GET', path: '/api/shipping/quotes', status: 504 },
  { method: 'GET', path: '/api/catalog/releases/current', status: 103 }
];

const httpStatusText = {
  200: 'OK',
  201: 'Created',
  202: 'Accepted',
  204: 'No Content',
  301: 'Moved Permanently',
  302: 'Found',
  304: 'Not Modified',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  422: 'Unprocessable Entity',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
  504: 'Gateway Timeout',
  103: 'Early Hints'
};

const allMethodsAndStatusesOperations = [...httpMethodExamples, ...httpStatusExamples].map(
  (example, index) => {
    const timestamp = new Date(Date.UTC(2026, 10, 22, 11, 0, 0) - index * 90000).toISOString();
    const operationId = `op-workspace-${example.method.toLowerCase()}-${example.status}-${index + 1}`;
    const hasRequestBody = ['POST', 'PUT', 'PATCH'].includes(example.method);
    const hasResponseBody = ![204, 304].includes(example.status) && example.method !== 'HEAD';
    const responseBody =
      example.status >= 400
        ? {
            error: {
              status: example.status,
              code: `http_${example.status}`,
              message: httpStatusText[example.status],
              request_id: `req_demo_${String(index + 1).padStart(3, '0')}`
            }
          }
        : example.status >= 300
          ? { status: 'redirected', location: '/api/catalog/releases/current' }
          : { ok: true, status: example.status, operation_id: operationId };
    const url =
      example.method === 'CONNECT'
        ? `https://${example.path}`
        : `http://localhost:4005${example.path.startsWith('/') ? '' : '/'}${example.path}`;

    return {
      id: operationId,
      request: {
        method: example.method,
        url,
        path: example.path,
        server: example.method === 'CONNECT' ? example.path.split(':')[0] : 'http://localhost:4005',
        timestamp,
        headers: [
          { name: 'Accept', value: 'application/json' },
          ...(hasRequestBody ? [{ name: 'Content-Type', value: 'application/json' }] : [])
        ],
        ...(hasRequestBody
          ? {
              body: JSON.stringify(
                { order_id: 'ord_8421', status: 'confirmed', note: 'Story fixture request' },
                null,
                2
              )
            }
          : {})
      },
      response: {
        status: example.status,
        status_text: httpStatusText[example.status],
        headers: [
          ...(example.status === 301 || example.status === 302
            ? [{ name: 'Location', value: '/api/catalog/releases/current' }]
            : []),
          ...(hasResponseBody || example.method === 'HEAD'
            ? [{ name: 'Content-Type', value: 'application/json' }]
            : []),
          ...(example.status === 429 ? [{ name: 'Retry-After', value: '30' }] : [])
        ],
        body: hasResponseBody ? JSON.stringify(responseBody, null, 2) : '',
        timestamp: new Date(Date.parse(timestamp) + 120 + ((index * 17) % 220)).toISOString()
      },
      timing: { duration: 82 + ((index * 47) % 740) },
      meta: { tags: ['storybook', 'http-methods', `status:${example.status}`] }
    };
  }
);

const makeMcpWorkspaceOperation = ({
  id,
  method,
  params,
  result,
  error,
  category,
  name,
  startOffset,
  duration,
  tokens
}) => {
  const requestId = `rpc-${id}`;
  const timestamp = new Date(Date.UTC(2026, 10, 22, 12, 0, 0) - startOffset).toISOString();
  const requestBody = {
    jsonrpc: '2.0',
    id: requestId,
    method,
    ...(params ? { params } : {})
  };
  const responseBody = error
    ? { jsonrpc: '2.0', id: requestId, error }
    : { jsonrpc: '2.0', id: requestId, result };

  return {
    id,
    request: {
      method: 'POST',
      url: 'http://localhost:4005/mcp',
      path: '/mcp',
      server: 'localhost:4005',
      timestamp,
      headers: [
        { name: 'Content-Type', value: 'application/json' },
        { name: 'Accept', value: 'application/json, text/event-stream' },
        { name: 'Mcp-Session-Id', value: 'session-story-shop-01' }
      ],
      body: JSON.stringify(requestBody, null, 2)
    },
    response: {
      status: 200,
      status_text: 'OK',
      headers: [{ name: 'Content-Type', value: 'application/json' }],
      body: JSON.stringify(responseBody, null, 2),
      timestamp: new Date(Date.parse(timestamp) + duration).toISOString()
    },
    timing: { duration },
    meta: {
      protocol: 'mcp',
      trace: { trace_id: 'trace-mcp-workspace-orders', source: 'mcp-session' },
      mcp: {
        method,
        name,
        category,
        tokens
      },
      tags: ['storybook', 'mcp', `mcp.category.${category}`]
    }
  };
};

const mcpWorkspaceOperations = [
  makeMcpWorkspaceOperation({
    id: 'op-workspace-mcp-initialize',
    method: 'initialize',
    params: {
      protocolVersion: '2025-03-26',
      capabilities: { roots: { listChanged: true } },
      clientInfo: { name: 'Inspectr Storybook', version: '1.9.3' }
    },
    result: {
      protocolVersion: '2025-03-26',
      capabilities: { tools: {}, resources: { subscribe: true }, prompts: {} },
      serverInfo: { name: 'Acme Commerce MCP', version: '2.4.0' }
    },
    category: 'session',
    name: 'Initialize session',
    startOffset: 0,
    duration: 18,
    tokens: { request: 48, response: 76, total: 124 }
  }),
  makeMcpWorkspaceOperation({
    id: 'op-workspace-mcp-tools-list',
    method: 'tools/list',
    params: {},
    result: {
      tools: [
        {
          name: 'search_orders',
          title: 'Search orders',
          description: 'Find recent orders by status, email, or date range.',
          inputSchema: {
            type: 'object',
            properties: {
              status: { type: 'string', enum: ['paid', 'processing', 'shipped', 'returned'] },
              customer_email: { type: 'string', format: 'email' },
              limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 }
            }
          }
        },
        {
          name: 'get_order',
          title: 'Get order details',
          description: 'Load order items, payment, shipment, and return eligibility.',
          inputSchema: {
            type: 'object',
            properties: { order_id: { type: 'string', pattern: '^ord_' } },
            required: ['order_id']
          }
        },
        {
          name: 'check_inventory',
          title: 'Check inventory',
          description: 'Check available and reserved stock for a SKU at a warehouse.'
        },
        {
          name: 'create_return',
          title: 'Create return',
          description: 'Start a return for eligible order items.'
        }
      ],
      nextCursor: null
    },
    category: 'tools',
    name: 'List tools',
    startOffset: 100,
    duration: 31,
    tokens: { request: 18, response: 684, total: 702 }
  }),
  makeMcpWorkspaceOperation({
    id: 'op-workspace-mcp-search-orders',
    method: 'tools/call',
    params: {
      name: 'search_orders',
      arguments: { status: 'shipped', customer_email: 'jules@example.test', limit: 3 }
    },
    result: {
      structuredContent: {
        orders: [
          { id: 'ord_8421', status: 'shipped', total: 149.98, currency: 'EUR' },
          { id: 'ord_8418', status: 'shipped', total: 72.5, currency: 'EUR' },
          { id: 'ord_8397', status: 'shipped', total: 218, currency: 'EUR' }
        ],
        page: { limit: 3, has_more: true, next_cursor: 'orders_cursor_002' }
      },
      content: [{ type: 'text', text: 'Found 3 shipped orders for jules@example.test.' }]
    },
    category: 'tool',
    name: 'search_orders',
    startOffset: 240,
    duration: 112,
    tokens: { request: 56, response: 163, total: 219 }
  }),
  makeMcpWorkspaceOperation({
    id: 'op-workspace-mcp-get-order',
    method: 'tools/call',
    params: { name: 'get_order', arguments: { order_id: 'ord_8421' } },
    result: {
      structuredContent: {
        order_id: 'ord_8421',
        status: 'shipped',
        placed_at: '2026-11-20T09:42:10Z',
        customer: { name: 'Jules Martin', email: 'jules@example.test', region: 'NL-NH' },
        items: [
          { sku: 'linen-shirt-sand-m', name: 'Linen shirt', quantity: 2, unit_price: 49.5 },
          { sku: 'canvas-tote-natural', name: 'Canvas tote', quantity: 1, unit_price: 18 }
        ],
        payment: { status: 'captured', provider: 'stripe', reference: 'pi_demo_8421' },
        shipment: {
          carrier: 'dhl',
          tracking_number: 'JD0146000068421',
          estimated_delivery: '2026-11-24'
        },
        totals: { subtotal: 117, shipping: 6.95, tax: 26.03, total: 149.98, currency: 'EUR' },
        return_eligible_until: '2026-12-20'
      },
      content: [{ type: 'text', text: 'Order ord_8421 is shipped and eligible for return.' }]
    },
    category: 'tool',
    name: 'get_order',
    startOffset: 410,
    duration: 86,
    tokens: { request: 28, response: 421, total: 449 }
  }),
  makeMcpWorkspaceOperation({
    id: 'op-workspace-mcp-resources-list',
    method: 'resources/list',
    params: {},
    result: {
      resources: [
        {
          uri: 'commerce://orders/ord_8421',
          name: 'Order ord_8421',
          description: 'Order summary, line items, payment, and shipment details.',
          mimeType: 'application/json'
        },
        {
          uri: 'commerce://policies/returns',
          name: 'Return policy',
          description: 'Current return windows and item eligibility rules.',
          mimeType: 'application/json'
        }
      ]
    },
    category: 'resources',
    name: 'List resources',
    startOffset: 560,
    duration: 28,
    tokens: { request: 15, response: 181, total: 196 }
  }),
  makeMcpWorkspaceOperation({
    id: 'op-workspace-mcp-resources-read',
    method: 'resources/read',
    params: { uri: 'commerce://policies/returns' },
    result: {
      contents: [
        {
          uri: 'commerce://policies/returns',
          mimeType: 'application/json',
          text: JSON.stringify({
            standard_window_days: 30,
            final_sale_excluded: true,
            refund_method: 'original_payment_method'
          })
        }
      ]
    },
    category: 'resources',
    name: 'Read return policy',
    startOffset: 680,
    duration: 42,
    tokens: { request: 27, response: 82, total: 109 }
  }),
  makeMcpWorkspaceOperation({
    id: 'op-workspace-mcp-prompts-list',
    method: 'prompts/list',
    params: {},
    result: {
      prompts: [
        {
          name: 'summarize_order',
          title: 'Summarize order',
          description: 'Create a customer-friendly summary of an order.'
        },
        {
          name: 'explain_return_options',
          title: 'Explain return options',
          description: 'Explain return eligibility and available next steps.'
        }
      ]
    },
    category: 'prompts',
    name: 'List prompts',
    startOffset: 810,
    duration: 24,
    tokens: { request: 15, response: 93, total: 108 }
  }),
  makeMcpWorkspaceOperation({
    id: 'op-workspace-mcp-create-return-error',
    method: 'tools/call',
    params: {
      name: 'create_return',
      arguments: { order_id: 'ord_8421', items: [{ sku: 'linen-shirt-sand-m', quantity: 3 }] }
    },
    result: {
      isError: true,
      content: [
        {
          type: 'text',
          text: 'Requested quantity exceeds the 2 units on order ord_8421.'
        }
      ]
    },
    category: 'tool',
    name: 'create_return',
    startOffset: 940,
    duration: 67,
    tokens: { request: 58, response: 44, total: 102 }
  })
];

const allMethodsSelectedOperationId = 'op-workspace-post-429-21';
const mcpSelectedOperationId = 'op-workspace-mcp-get-order';

const workspaceTraceOperation = {
  ...largeWorkspaceOperations[0],
  correlation_id: WORKSPACE_TRACE_ID,
  meta: {
    ...largeWorkspaceOperations[0].meta,
    trace: { trace_id: WORKSPACE_TRACE_ID, source: 'inspectr-directive' }
  }
};

const workspaceTraceSummary = {
  trace_id: WORKSPACE_TRACE_ID,
  operation_count: 1,
  first_seen: workspaceTraceOperation.request.timestamp,
  last_seen: workspaceTraceOperation.request.timestamp,
  sources: ['inspectr-directive']
};

export const WorkspaceScenario = ({
  mode,
  initialModule = 'inspectr',
  theme: storyTheme = 'light',
  initialView,
  initialOperationId,
  initialTab,
  connectionStatus,
  operationsOverride
}) => {
  const theme = resolveCaptureTheme(storyTheme);
  const prototypeHistoryOperations = useMemo(() => adaptPrototypeHistoryOperations(), []);
  const defaultSelectedOperationId =
    mode === 'payload-comparison'
      ? 'op-payment-webhook'
      : mode === 'prototype-stream'
        ? 'op-mcp-stream'
        : mode === 'prototype'
          ? 'op-mcp-inventory'
          : mode === 'reference'
            ? REFERENCE_SELECTED_OPERATION_ID
            : mode === 'methods'
              ? allMethodsSelectedOperationId
              : mode === 'guide-examples'
                ? guideExampleOperations[0].id
                : mode === 'website-mcp-trace'
                  ? websiteMcpToolsTrace.selectedOperationId
                  : mode === 'mcp'
                    ? mcpSelectedOperationId
                    : null;
  const selectedOperationId = initialOperationId || defaultSelectedOperationId;
  const operations =
    operationsOverride ||
    (['prototype', 'prototype-stream', 'payload-comparison'].includes(mode)
      ? prototypeHistoryOperations
      : mode === 'large'
        ? largeWorkspaceOperations
        : mode === 'reference'
          ? requestHistoryReferenceOperations
          : mode === 'methods'
            ? allMethodsAndStatusesOperations
            : mode === 'guide-examples'
              ? guideExampleOperations
              : mode === 'website-mcp-trace'
                ? websiteMcpToolsTrace.operations
                : mode === 'mcp'
                  ? mcpWorkspaceOperations
                  : httpOperations);
  const traceFixtures = useMemo(() => {
    const fixtures = new Map([
      [WORKSPACE_TRACE_ID, { trace: workspaceTraceSummary, operations: [workspaceTraceOperation] }]
    ]);
    for (const operation of operations) {
      const traceId = operation.meta?.trace?.trace_id;
      if (!traceId || fixtures.has(traceId)) continue;
      const matches = operations
        .filter((item) => item.meta?.trace?.trace_id === traceId)
        .sort((a, b) => Date.parse(a.request.timestamp) - Date.parse(b.request.timestamp));
      fixtures.set(traceId, {
        trace: {
          trace_id: traceId,
          operation_count: matches.length,
          first_seen: matches[0].request.timestamp,
          last_seen: matches[matches.length - 1].request.timestamp,
          sources: [...new Set(matches.map((item) => item.meta.trace.source).filter(Boolean))]
        },
        operations: matches
      });
    }
    if (['prototype', 'prototype-stream', 'payload-comparison'].includes(mode)) {
      for (const origin of createPrototypeOperations().filter((operation) => operation.trace)) {
        const traceId = `trace-${origin.id}`;
        fixtures.set(
          traceId,
          createPrototypeTraceFixture(
            origin,
            traceId,
            operations.find((operation) => operation.id === origin.id)?.request.timestamp
          )
        );
      }
    }
    return fixtures;
  }, [mode, operations]);
  const eventDB = useMemo(
    () => createEventDB({ dbName: STORY_DB_NAME, namespace: STORY_NAMESPACE }),
    []
  );
  const [toast, setToast] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const storageAdapter = useMemo(() => createNamespacedStorageAdapter(STORY_NAMESPACE), []);
  const dashboardClient = useMemo(
    () => createStatisticsClient({ mode: mode === 'empty' ? 'empty' : 'populated' }),
    [mode]
  );
  const savedDashboardClient = useMemo(
    () => createDashboardClient({ mode: mode === 'empty' ? 'empty' : 'populated' }),
    [mode]
  );
  const insightsClient = useMemo(
    () => createInsightsClient({ mode: mode === 'empty' ? 'empty' : 'populated' }),
    [mode]
  );
  const usageClient = useMemo(() => createUsageClient(), []);
  const client = useMemo(
    () => ({
      operations: {
        ...dashboardClient.operations,
        ...insightsClient.operations,
        getOperation: async (id) => {
          const operation = operations.find((item) => item.id === id);
          if (!operation) throw new Error(`Unknown fixture operation: ${id}`);
          return operation;
        },
        delete: async () => {},
        deleteAll: async () => {},
        bulkDeleteTag: async ({ tag }) => ({ removed_tag: tag })
      },
      traces: {
        list: async () => ({
          traces: [...traceFixtures.values()].map((fixture) => fixture.trace),
          meta: { total: traceFixtures.size, page: 1, limit: 50 }
        }),
        get: async (traceId) => ({
          trace: traceFixtures.get(traceId)?.trace || null,
          operations: traceFixtures.get(traceId)?.operations || [],
          meta: { total: traceFixtures.get(traceId)?.operations.length || 0, page: 1, limit: 200 }
        })
      },
      stats: dashboardClient.stats,
      dashboards: savedDashboardClient.dashboards,
      analytics: {
        list: async () => [
          {
            id: 'api-usage',
            name: 'API usage',
            revision: 1,
            definition: { kind: 'statistics', provider: 'statistics.overview' },
            fields: [{ name: 'total_requests', type: 'number' }]
          }
        ]
      },
      rules: {
        list: async () => ({
          rules: mode === 'empty' ? [] : rules,
          meta: { page: 1, total: mode === 'empty' ? 0 : rules.length, limit: 20 }
        }),
        getEvents: async () => ({ events: ruleEvents }),
        getActions: async () => ({ actions: rulesActions }),
        getOperators: async () => ruleOperators
      },
      configure: () => {},
      service: {
        ...usageClient.service,
        getHealth: async () => ({
          message: 'Healthy',
          version: '1.9.3',
          start_time: '2026-01-15T08:00:00.000Z',
          mode: 'standalone'
        }),
        getMetrics: async () => ({
          operations: {
            total_requests: mode === 'empty' ? 0 : 1842,
            total_responses: mode === 'empty' ? 0 : 1805,
            total_event_frames: mode === 'empty' ? 0 : 560,
            requests_local: mode === 'empty' ? 0 : 1240,
            requests_ingress: mode === 'empty' ? 0 : 602,
            responses_local: mode === 'empty' ? 0 : 1208,
            responses_ingress: mode === 'empty' ? 0 : 597,
            event_frames_local: mode === 'empty' ? 0 : 410,
            event_frames_ingress: mode === 'empty' ? 0 : 150,
            storage_policy: {
              operations_retention_ttl: '168h0m0s',
              operations_max_stored: 25000,
              operations_stored: mode === 'empty' ? 0 : operations.length,
              storage_bytes: mode === 'empty' ? 0 : 2048
            }
          },
          generic: {
            totals: {
              sse: {
                active: mode === 'empty' ? 0 : 3,
                reconnect_attempts: mode === 'empty' ? 0 : 4,
                total_connections: mode === 'empty' ? 0 : 24,
                total_disconnections: mode === 'empty' ? 0 : 8
              },
              mcp: {
                requests: mode === 'empty' ? 0 : 248,
                responses: mode === 'empty' ? 0 : 242,
                tools: mode === 'empty' ? 0 : 186,
                resources: mode === 'empty' ? 0 : 42,
                prompts: mode === 'empty' ? 0 : 20
              },
              rules: {
                definitions: mode === 'empty' ? 0 : rules.length,
                actions_executed: mode === 'empty' ? 0 : 319,
                actions_triggered: mode === 'empty' ? 0 : 482,
                apply_processed: mode === 'empty' ? 0 : 1240,
                apply_updated: mode === 'empty' ? 0 : 96
              },
              features: {
                registrations: mode === 'empty' ? 0 : 54,
                token_refresh: mode === 'empty' ? 0 : 18,
                launches: mode === 'empty' ? 0 : 32,
                ingress_registrations: mode === 'empty' ? 0 : 9
              }
            }
          },
          features: {
            registration_requests: mode === 'empty' ? 0 : 54,
            token_refresh_requests: mode === 'empty' ? 0 : 18
          },
          mcp: {
            plan: 'open_source',
            licensed: false,
            limit: 1000,
            requests: mode === 'empty' ? 0 : 248
          },
          rules: {
            definitions_total: mode === 'empty' ? 0 : rules.length,
            actions_executed: mode === 'empty' ? 0 : 319,
            actions_by_type:
              mode === 'empty'
                ? {}
                : { 'Webhook.Notify': 212, 'Operation.Tag': 180, 'Operation.Close': 90 }
          },
          meta: { installed_at: '2025-09-01T18:02:51Z' }
        }),
        getVersion: async () => ({
          current_version: '1.9.3',
          latest_version: '1.9.3',
          update_available: false
        })
      },
      auth: {
        getAuthenticationSettings: async () => ({
          enabled: true,
          secret: 'story-secret',
          token_ttl: 3600,
          auth_key: 'inspectr-story-key',
          auth_token: 'insptr_tok_story_fixture',
          auth_token_expiration: '2027-01-15T12:00:00.000Z'
        }),
        updateAuthenticationSettings: async (value) => ({
          enabled: true,
          secret: 'story-secret',
          token_ttl: 3600,
          auth_key: 'inspectr-story-key',
          auth_token: 'insptr_tok_story_fixture',
          auth_token_expiration: '2027-01-15T12:00:00.000Z',
          ...value
        })
      },
      mock: {
        getConfig: async () => ({
          status: true,
          openapi: 'https://api.acme.test/openapi.json',
          examples: 12
        }),
        launch: async () => ({ status: 'ok' })
      },
      mcp: {
        getMCPServerSettings: async () => ({
          enabled: true,
          public: false,
          local_url: 'http://localhost:4005/mcp',
          public_url: ''
        }),
        updateMCPServerSettings: async (value) => ({
          enabled: true,
          local_url: 'http://localhost:4005/mcp',
          public_url: '',
          ...value
        })
      }
    }),
    [
      dashboardClient,
      insightsClient,
      mode,
      operations,
      savedDashboardClient,
      traceFixtures,
      usageClient
    ]
  );

  useEffect(() => {
    let active = true;
    const previousHash = window.location.hash;
    const storage = window.localStorage;
    const requestHistoryViewKey = resolveNamespacedStorageKey(
      STORY_NAMESPACE,
      'requestHistoryView'
    );
    const previousRequestHistoryView = storage.getItem(requestHistoryViewKey);
    const workspaceThemeKey = resolveNamespacedStorageKey(STORY_NAMESPACE, 'workspaceTheme');
    const previousWorkspaceTheme = storage.getItem(workspaceThemeKey);
    const insightsKey = resolveNamespacedStorageKey(
      STORY_NAMESPACE,
      'feature_preview_feat_insights_display'
    );
    const recordingKey = resolveNamespacedStorageKey(STORY_NAMESPACE, 'recordStart');

    const seed = async () => {
      storage.setItem(insightsKey, 'true');
      storage.setItem(requestHistoryViewKey, 'table');
      storage.setItem(workspaceThemeKey, theme);
      storage.removeItem(recordingKey);
      await eventDB.clearEvents();

      if (mode !== 'empty') {
        await eventDB.bulkUpsertEvents(
          operations.map((operation) => ({
            id: operation.id,
            operation_id: operation.id,
            data: operation
          }))
        );
      }

      if (initialView) {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}#${initialView}`
        );
      } else if (selectedOperationId) {
        const selectedTab =
          initialTab || (mode === 'mcp' || mode === 'prototype' ? 'mcp' : 'response');
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}#inspectr/${selectedOperationId}/${selectedTab}`
        );
      } else {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}#${initialView || initialModule}`
        );
      }

      if (active) setIsReady(true);
    };

    seed();

    return () => {
      active = false;
      if (selectedOperationId || initialModule !== 'inspectr') {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}${previousHash}`
        );
      }
      storage.removeItem(insightsKey);
      storage.removeItem(recordingKey);
      if (previousWorkspaceTheme === null) {
        storage.removeItem(workspaceThemeKey);
      } else {
        storage.setItem(workspaceThemeKey, previousWorkspaceTheme);
      }
      if (previousRequestHistoryView === null) {
        storage.removeItem(requestHistoryViewKey);
      } else {
        storage.setItem(requestHistoryViewKey, previousRequestHistoryView);
      }
    };
  }, [eventDB, mode, initialModule, theme, initialView, initialTab, selectedOperationId]);

  if (!isReady) {
    return <div className="min-h-screen bg-gray-50 dark:bg-gray-950" />;
  }

  return (
    <InspectrContext.Provider
      value={{
        mode: 'standalone',
        namespace: STORY_NAMESPACE,
        featureConfig: null,
        themeConfig: null,
        storageAdapter,
        eventDB,
        apiEndpoint: 'https://api.inspectr.test',
        setApiEndpoint: () => {},
        connectionStatus:
          connectionStatus ||
          (resolveCaptureTheme(null) !== null ||
          [
            'reference',
            'prototype',
            'prototype-stream',
            'payload-comparison',
            'guide-examples'
          ].includes(mode)
            ? 'connected'
            : 'disconnected'),
        setConnectionStatus: () => {},
        sseEndpoint: '',
        ingressEndpoint: '',
        proxyEndpoint: '',
        channelCode: '',
        setChannelCode: () => {},
        channel: 'staging',
        setChannel: () => {},
        token: '',
        reRegistrationFailedRef: { current: false },
        userInitiatedRegistrationRef: { current: false },
        handleRegister: async () => {},
        attemptReRegistration: async () => {},
        resetReRegistration: () => {},
        toast,
        setToast,
        debugMode: false,
        appAuthContext: { appAuthEnabled: false, authenticated: false },
        lastEventId: null,
        setLastEventId: () => {},
        connect: () => {},
        disconnect: () => {},
        syncOperations: () => {},
        client
      }}
    >
      <WorkspaceContent requestHistoryPageSize={mode === 'prototype' ? 4 : 100} />
    </InspectrContext.Provider>
  );
};

export const GuideExampleScreen = ({ operationId, operationIds, tab = 'request', initialView }) => (
  <WorkspaceScenario
    mode="guide-examples"
    initialOperationId={operationId}
    initialTab={tab === 'trace' ? undefined : tab}
    initialModule={tab === 'trace' ? 'traces' : 'inspectr'}
    initialView={initialView}
    operationsOverride={
      operationIds
        ? guideExampleOperations.filter((operation) => operationIds.includes(operation.id))
        : undefined
    }
  />
);

export default {
  title: 'Apps/Workspace/Workspace',
  component: WorkspaceContent,
  parameters: { layout: 'fullscreen' },
  excludeStories: ['GuideExampleScreen', 'WorkspaceScenario']
};

export const Default = () => <WorkspaceScenario mode="prototype" />;
export const Statistics = () => <WorkspaceScenario mode="populated" initialModule="statistics" />;
export const Dashboards = () => <WorkspaceScenario mode="populated" initialModule="dashboards" />;
export const Analytics = () => <WorkspaceScenario mode="populated" initialModule="analytics" />;
export const PrototypeParity = () => <WorkspaceScenario mode="prototype" />;
export const MixedProtocolHistory = () => <WorkspaceScenario mode="populated" />;
export const Empty = () => <WorkspaceScenario mode="empty" />;
export const ReferenceRequestHistory = () => <WorkspaceScenario mode="reference" />;
export const WebsiteApiVersions = () => (
  <WorkspaceScenario mode="reference" initialOperationId="op-workspace-reference-7" />
);
export const AllMethodsAndStatuses = () => <WorkspaceScenario mode="methods" />;
export const McpExamples = () => <WorkspaceScenario mode="mcp" />;
export const LargeOperationsWithTrace = () => <WorkspaceScenario mode="large" />;
export const WebsiteMcpTrace = () => (
  <WorkspaceScenario
    mode="website-mcp-trace"
    initialModule="traces"
    initialView={`traces/${websiteMcpToolsTrace.trace.trace_id}/${websiteMcpToolsTrace.selectedOperationId}`}
  />
);

export const Usage = () => <WorkspaceScenario mode="populated" initialModule="usage" />;
export const Settings = () => <WorkspaceScenario mode="populated" initialModule="settings" />;

export const McpStream = () => <WorkspaceScenario mode="prototype-stream" />;

export const PayloadViewerComparison = () => <WorkspaceScenario mode="payload-comparison" />;
PayloadViewerComparison.globals = { payloadViewer: 'compare' };

// Dedicated dark review states keep comparison links deterministic.
export const DarkHistory = () => <WorkspaceScenario mode="prototype" theme="dark" />;
export const DarkTrace = () => (
  <WorkspaceScenario
    mode="prototype"
    theme="dark"
    initialModule="traces"
    initialView="traces/trace-op-mcp-inventory/op-mcp-inventory"
  />
);
export const DarkStream = () => <WorkspaceScenario mode="prototype-stream" theme="dark" />;
