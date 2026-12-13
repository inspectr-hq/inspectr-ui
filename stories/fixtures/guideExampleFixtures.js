const json = (value) => JSON.stringify(value, null, 2);

const makeHttpOperation = ({
  id,
  method,
  path,
  status = 200,
  statusText = 'OK',
  requestBody,
  responseBody,
  server = 'api.example.test',
  timestamp = '2026-11-22T12:00:00.000Z',
  duration = 184,
  tags = ['ENV: production', 'SOURCE: API'],
  trace
}) => ({
  id,
  request: {
    method,
    url: `https://${server}${path}`,
    path,
    server,
    timestamp,
    headers: [
      { name: 'Accept', value: 'application/json' },
      ...(requestBody ? [{ name: 'Content-Type', value: 'application/json' }] : [])
    ],
    ...(requestBody ? { body: json(requestBody) } : {})
  },
  response: {
    status,
    status_text: statusText,
    headers: [{ name: 'Content-Type', value: 'application/json' }],
    body: responseBody == null ? '' : json(responseBody),
    timestamp: new Date(Date.parse(timestamp) + duration).toISOString()
  },
  timing: { duration },
  meta: { tags, ...(trace ? { trace } : {}) }
});

const makeMcpOperation = ({ id, method, name, params, result, timestamp, duration, traceId }) => ({
  id,
  request: {
    method: 'POST',
    url: 'https://weather.example.test/mcp',
    path: '/mcp',
    server: 'weather.example.test',
    timestamp,
    headers: [
      { name: 'Content-Type', value: 'application/json' },
      { name: 'Accept', value: 'application/json, text/event-stream' },
      { name: 'Mcp-Session-Id', value: 'session-weather-demo' }
    ],
    body: json({ jsonrpc: '2.0', id: `rpc-${id}`, method, ...(params ? { params } : {}) })
  },
  response: {
    status: 200,
    status_text: 'OK',
    headers: [{ name: 'Content-Type', value: 'application/json' }],
    body: json({ jsonrpc: '2.0', id: `rpc-${id}`, result }),
    timestamp: new Date(Date.parse(timestamp) + duration).toISOString()
  },
  timing: { duration },
  meta: {
    protocol: 'mcp',
    trace: { trace_id: traceId, source: 'mcp-session' },
    mcp: {
      method,
      name,
      category: method === 'tools/call' ? 'tool' : 'tools',
      tokens: { request: 24, response: 68, total: 92 }
    },
    tags: ['ENV: production', 'SOURCE: MCP']
  }
});

const fastMcpTraceId = 'trace-fastmcp-weather-demo';

export const guideExampleOperations = [
  makeHttpOperation({
    id: 'op-guide-api-versions',
    method: 'GET',
    path: '/api/versions',
    responseBody: { current: '1.9.3', latest: '1.9.3', update_available: false },
    duration: 72
  }),
  makeHttpOperation({
    id: 'op-guide-n8n-webhook',
    method: 'POST',
    path: '/webhook-test/inspectr',
    status: 202,
    statusText: 'Accepted',
    requestBody: {
      event: 'order.paid',
      order_id: 'ord_8421',
      customer: { email: 'jules@example.test' },
      total: 149.98,
      currency: 'EUR'
    },
    responseBody: { accepted: true, execution_id: 'n8n-exec-7842' },
    tags: ['ENV: staging', 'SOURCE: WEBHOOK'],
    duration: 236
  }),
  makeHttpOperation({
    id: 'op-guide-ollama-generate',
    method: 'POST',
    path: '/api/generate',
    requestBody: { model: 'llama3.2', prompt: 'Why is the sky blue?', stream: false },
    server: 'ollama-demo.in-spectr.dev',
    responseBody: {
      model: 'llama3.2',
      response:
        'The sky appears blue because molecules in the atmosphere scatter shorter blue wavelengths of sunlight more than longer red wavelengths.',
      done: true,
      prompt_eval_count: 8,
      eval_count: 24
    },
    duration: 1240
  }),
  makeHttpOperation({
    id: 'op-guide-onprem-health',
    method: 'GET',
    path: '/health',
    server: 'internal-api.in-spectr.dev',
    responseBody: { status: 'ok', service: 'internal-api' },
    duration: 43,
    tags: ['ENV: production', 'SOURCE: API']
  }),
  makeHttpOperation({
    id: 'op-guide-public-api-success',
    method: 'GET',
    path: '/v1/breweries?by_city=san_diego&per_page=2',
    responseBody: [
      { id: 'b1b8c2c7', name: 'Harbor Light Brewing', city: 'San Diego', state: 'California' },
      { id: 'a2c9d4e1', name: 'North Park Ales', city: 'San Diego', state: 'California' }
    ],
    duration: 202
  }),
  makeHttpOperation({
    id: 'op-guide-public-api-error',
    method: 'GET',
    path: '/v1/breweries?by_city=unknown-town',
    status: 502,
    statusText: 'Bad Gateway',
    responseBody: {
      error: 'upstream_unavailable',
      message: 'The brewery service did not respond.'
    },
    duration: 301
  }),
  makeMcpOperation({
    id: 'op-guide-fastmcp-initialize',
    method: 'initialize',
    name: 'Initialize session',
    params: {
      protocolVersion: '2025-03-26',
      capabilities: { roots: { listChanged: true } },
      clientInfo: { name: 'Weather client', version: '1.0.0' }
    },
    result: {
      protocolVersion: '2025-03-26',
      capabilities: { tools: {}, resources: {} },
      serverInfo: { name: 'FastMCP Weather', version: '1.2.0' }
    },
    timestamp: '2026-11-22T12:00:00.000Z',
    duration: 16,
    traceId: fastMcpTraceId
  }),
  makeMcpOperation({
    id: 'op-guide-fastmcp-tools-list',
    method: 'tools/list',
    name: 'List tools',
    params: {},
    result: {
      tools: [
        {
          name: 'get_weather',
          title: 'Get current weather',
          description: 'Get the current weather for a city.',
          inputSchema: {
            type: 'object',
            properties: { city: { type: 'string', description: 'City name, for example Berlin' } },
            required: ['city']
          }
        }
      ]
    },
    timestamp: '2026-11-22T12:00:00.100Z',
    duration: 28,
    traceId: fastMcpTraceId
  }),
  makeMcpOperation({
    id: 'op-guide-fastmcp-tools-call',
    method: 'tools/call',
    name: 'get_weather',
    params: {
      name: 'get_weather',
      arguments: { city: 'Berlin' }
    },
    result: {
      structuredContent: {
        city: 'Berlin',
        temperature_c: 18,
        condition: 'Partly cloudy',
        humidity_percent: 62,
        observed_at: '2026-11-22T12:00:00Z'
      },
      content: [{ type: 'text', text: 'Berlin: 18°C and partly cloudy.' }]
    },
    timestamp: '2026-11-22T12:00:00.220Z',
    duration: 91,
    traceId: fastMcpTraceId
  })
];

export const guideExampleStoryMap = [
  {
    story: 'GuideApiVersions',
    title: 'API traffic debugging',
    source: 'guides/api-traffic-debugging',
    operationId: 'op-guide-api-versions',
    tab: 'request',
    description: 'Inspect a normal API request and its response.'
  },
  {
    story: 'GuideN8nWebhook',
    title: 'n8n webhook',
    source: 'examples/expose-n8n-workflow',
    operationId: 'op-guide-n8n-webhook',
    tab: 'request',
    description: 'Review a captured order.paid webhook and its delivery response.'
  },
  {
    story: 'GuideOllamaGenerate',
    title: 'Ollama generate request',
    source: 'examples/expose-ollama',
    operationId: 'op-guide-ollama-generate',
    tab: 'request',
    description: 'Inspect the model prompt, generation settings, and output.'
  },
  {
    story: 'GuideOnPremHealth',
    title: 'On-prem API health check',
    source: 'examples/expose-onprem-rest-api',
    operationId: 'op-guide-onprem-health',
    tab: 'response',
    description: 'Inspect a successful health check through the public Inspectr endpoint.'
  },
  {
    story: 'GuidePublicApiSuccess',
    title: 'Public API success',
    source: 'guides/proxy-public-api',
    operationId: 'op-guide-public-api-success',
    tab: 'response',
    description: 'Inspect a proxied public API response.'
  },
  {
    story: 'GuidePublicApiError',
    title: 'Public API upstream error',
    source: 'guides/proxy-public-api',
    operationId: 'op-guide-public-api-error',
    tab: 'response',
    description: 'Inspect an upstream failure returned through the proxy.'
  },
  {
    story: 'GuideFastMcpToolsList',
    title: 'FastMCP tool discovery',
    source: 'examples/expose-your-fastmcp',
    operationId: 'op-guide-fastmcp-tools-list',
    tab: 'mcp',
    description: 'Inspect the tools/list response and its JSON schema.'
  },
  {
    story: 'GuideFastMcpToolCall',
    title: 'FastMCP tool call',
    source: 'examples/expose-your-fastmcp',
    operationId: 'op-guide-fastmcp-tools-call',
    tab: 'mcp',
    description: 'Inspect a get_weather tool call with structured content.'
  },
  {
    story: 'GuideFastMcpTrace',
    title: 'FastMCP trace',
    source: 'examples/expose-your-fastmcp',
    operationId: 'op-guide-fastmcp-tools-call',
    tab: 'trace',
    description: 'Follow initialization, discovery, and the weather tool call.'
  }
];
