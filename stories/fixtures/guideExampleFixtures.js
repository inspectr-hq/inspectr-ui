const json = (value) => JSON.stringify(value, null, 2);

const makeHttpOperation = ({
  id,
  method,
  path,
  status = 200,
  statusText = 'OK',
  requestBody,
  responseBody,
  requestHeaders,
  responseHeaders,
  scheme = 'https',
  server = 'api.example.test',
  timestamp = '2026-11-22T12:00:00.000Z',
  duration = 184,
  tags = ['ENV: production', 'SOURCE: API'],
  trace
}) => ({
  id,
  request: {
    method,
    url: `${scheme}://${server}${path}`,
    path,
    server,
    timestamp,
    headers: requestHeaders || [
      { name: 'Accept', value: 'application/json' },
      ...(requestBody ? [{ name: 'Content-Type', value: 'application/json' }] : [])
    ],
    ...(requestBody ? { body: json(requestBody) } : {})
  },
  response: {
    status,
    status_text: statusText,
    headers: responseHeaders || [{ name: 'Content-Type', value: 'application/json' }],
    body: responseBody == null ? '' : json(responseBody),
    timestamp: new Date(Date.parse(timestamp) + duration).toISOString()
  },
  timing: { duration },
  meta: { tags, ...(trace ? { trace } : {}) }
});

const makeMcpOperation = ({
  id,
  method,
  name,
  params,
  result,
  timestamp,
  duration,
  traceId,
  server = 'weather.example.test',
  tags = ['ENV: production', 'SOURCE: MCP']
}) => ({
  id,
  request: {
    method: 'POST',
    url: `https://${server}/mcp`,
    path: '/mcp',
    server,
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
      ...(method === 'tools/call' ? { tool: name } : {}),
      category: method === 'tools/call' ? 'tool' : 'tools',
      tokens: { request: 24, response: 68, total: 92 }
    },
    tags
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
    server: 'n8n-demo.in-spectr.dev',
    status: 202,
    statusText: 'Accepted',
    requestHeaders: [
      { name: 'Content-Type', value: 'application/json' },
      { name: 'Stripe-Signature', value: 't=1795350000,v1=demo_signature' },
      { name: 'X-Webhook-Source', value: 'stripe' }
    ],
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
      serverInfo: { name: 'weather-tools', version: '1.0.0' }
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
          description: 'Get current weather for a location.',
          inputSchema: {
            type: 'object',
            properties: {
              location: { type: 'string', description: 'Location name, for example Berlin' }
            },
            required: ['location']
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
      arguments: { location: 'Berlin' }
    },
    result: {
      content: [{ type: 'text', text: 'Sunny, 72°F in Berlin' }]
    },
    timestamp: '2026-11-22T12:00:00.220Z',
    duration: 91,
    traceId: fastMcpTraceId
  }),
  makeMcpOperation({
    id: 'op-guide-fastmcp-weather-amsterdam',
    method: 'tools/call',
    name: 'get_weather',
    params: {
      name: 'get_weather',
      arguments: { location: 'Amsterdam' }
    },
    result: { content: [{ type: 'text', text: 'Sunny, 72°F in Amsterdam' }] },
    timestamp: '2026-11-22T12:04:18.420Z',
    duration: 84,
    traceId: fastMcpTraceId
  }),
  makeMcpOperation({
    id: 'op-guide-fastmcp-weather-new-york',
    method: 'tools/call',
    name: 'get_weather',
    params: {
      name: 'get_weather',
      arguments: { location: 'New York' }
    },
    result: { content: [{ type: 'text', text: 'Sunny, 72°F in New York' }] },
    timestamp: '2026-11-22T12:12:06.180Z',
    duration: 103,
    traceId: fastMcpTraceId
  }),
  makeMcpOperation({
    id: 'op-doc-mcp-server-tools-call',
    method: 'tools/call',
    name: 'lookup_inventory',
    params: { name: 'lookup_inventory', arguments: { sku: 'linen-shirt', warehouse: 'eu-west' } },
    result: {
      structuredContent: { sku: 'linen-shirt', available: 18, reserved: 3 },
      content: [{ type: 'text', text: '18 units are available in eu-west.' }]
    },
    timestamp: '2026-11-22T12:05:00.000Z',
    duration: 54,
    traceId: 'trace-doc-mcp-server',
    server: 'mcp-demo.in-spectr.dev'
  }),
  makeMcpOperation({
    id: 'op-doc-mcp-openai-search',
    method: 'tools/call',
    name: 'search_products',
    params: { name: 'search_products', arguments: { query: 'wireless headphones', limit: 3 } },
    result: {
      structuredContent: {
        results: [
          { id: 'sku-301', name: 'Studio headphones', price: 129 },
          { id: 'sku-482', name: 'Wireless earbuds', price: 89 }
        ]
      },
      content: [{ type: 'text', text: 'Found two matching products.' }]
    },
    timestamp: '2026-11-22T12:10:00.000Z',
    duration: 112,
    traceId: 'trace-doc-openai-mcp',
    server: 'catalog-mcp.in-spectr.dev',
    tags: ['ENV: production', 'SOURCE: OPENAI']
  })
];

guideExampleOperations.push(
  makeHttpOperation({
    id: 'op-doc-eventcatalog-home',
    method: 'GET',
    path: '/',
    server: 'catalog.in-spectr.dev',
    responseBody: {
      catalog: 'Acme EventCatalog',
      domains: 4,
      services: 12,
      events: 38,
      status: 'ready'
    },
    duration: 36,
    tags: ['ENV: local', 'SOURCE: INGRESS']
  }),
  makeHttpOperation({
    id: 'op-doc-generic-webhook',
    method: 'POST',
    path: '/my-webhook-endpoint',
    server: 'webhooks.in-spectr.dev',
    status: 200,
    requestBody: {
      event: 'invoice.paid',
      invoice_id: 'inv_2048',
      customer_id: 'cus_8421',
      amount: 6400,
      currency: 'eur'
    },
    responseBody: { captured: true, replayable: true },
    duration: 28,
    tags: ['ENV: staging', 'SOURCE: WEBHOOK']
  }),
  makeHttpOperation({
    id: 'op-doc-stripe-webhook',
    method: 'POST',
    path: '/stripe',
    server: 'stripe-webhooks.in-spectr.dev',
    status: 202,
    statusText: 'Accepted',
    requestBody: {
      id: 'evt_1P8sFZ2eZvKYlo2C0aBc1234',
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: 'pi_3Qh1dK2eZvKYlo2C1xYzAbCd',
          amount: 6400,
          currency: 'eur',
          status: 'succeeded'
        }
      }
    },
    requestHeaders: [
      { name: 'Content-Type', value: 'application/json' },
      { name: 'Stripe-Signature', value: 't=1732276800,v1=demo_signature' }
    ],
    responseBody: { received: true, event_id: 'evt_1P8sFZ2eZvKYlo2C0aBc1234' },
    duration: 67,
    tags: ['ENV: test', 'SOURCE: WEBHOOK']
  }),
  makeHttpOperation({
    id: 'op-doc-github-actions-request',
    method: 'GET',
    path: '/api/health',
    server: 'api.staging.test',
    responseBody: { status: 'ok', build: 'run-1842', commit: 'a7c31d2' },
    duration: 92,
    tags: ['ENV: staging', 'SOURCE: INGRESS']
  }),
  makeHttpOperation({
    id: 'op-doc-api-client-request',
    method: 'GET',
    path: '/api/users/42',
    responseBody: { id: 42, name: 'Avery Chen', role: 'engineer', active: true },
    duration: 118,
    tags: ['ENV: local', 'SOURCE: API']
  }),
  makeHttpOperation({
    id: 'op-doc-dotnet-weatherforecast',
    method: 'GET',
    path: '/weatherforecast',
    server: 'dotnet-api.example.test',
    responseBody: [
      { date: '2026-11-23', temperatureC: 18, summary: 'Mild' },
      { date: '2026-11-24', temperatureC: 14, summary: 'Cloudy' }
    ],
    duration: 44
  }),
  makeHttpOperation({
    id: 'op-doc-express-post-data',
    method: 'POST',
    path: '/api/data',
    server: 'express-api.example.test',
    requestBody: { message: 'Inspect this Express request', source: 'docs-example' },
    responseBody: { received: true, message: 'Inspect this Express request' },
    duration: 39
  }),
  makeHttpOperation({
    id: 'op-doc-spring-api-hello',
    method: 'GET',
    path: '/api/hello',
    server: 'spring-api.example.test',
    responseBody: { message: 'Hello from Spring Boot', service: 'greeting-api' },
    duration: 51
  }),
  makeHttpOperation({
    id: 'op-doc-laravel-api-user',
    method: 'GET',
    path: '/api/user',
    server: 'laravel-api.example.test',
    responseBody: { id: 42, name: 'Avery Chen', email: 'avery@example.test' },
    duration: 62
  }),
  makeHttpOperation({
    id: 'op-doc-php-home',
    method: 'GET',
    path: '/',
    server: 'php-api.example.test',
    responseBody: { message: 'Hello from PHP', runtime: '8.4' },
    duration: 48
  }),
  makeHttpOperation({
    id: 'op-doc-django-home',
    method: 'GET',
    path: '/',
    server: 'django-api.example.test',
    responseBody: { message: 'Hello from Django', framework: 'Django' },
    duration: 73
  }),
  makeHttpOperation({
    id: 'op-doc-fastapi-hello',
    method: 'GET',
    path: '/hello',
    server: 'fastapi-api.example.test',
    responseBody: { message: 'Hello from FastAPI' },
    duration: 32
  }),
  makeHttpOperation({
    id: 'op-doc-flask-hello',
    method: 'GET',
    path: '/hello',
    server: 'flask-api.example.test',
    responseBody: { message: 'Hello from Flask' },
    duration: 46
  })
);

guideExampleOperations.push(
  makeHttpOperation({
    id: 'op-guide-webhook-debugging-event',
    method: 'POST',
    path: '/events',
    server: 'webhooks.in-spectr.dev',
    status: 200,
    requestBody: {
      id: 'evt_order_paid_8421',
      type: 'order.paid',
      created: '2026-11-22T12:15:00Z',
      data: { order_id: 'ord_8421', amount: 14998, currency: 'EUR' }
    },
    responseBody: { captured: true, replayable: true },
    duration: 31,
    tags: ['ENV: staging', 'SOURCE: WEBHOOK']
  }),
  makeHttpOperation({
    id: 'op-guide-ollama-chat',
    method: 'POST',
    path: '/api/chat',
    server: 'ollama-demo.in-spectr.dev',
    requestBody: {
      model: 'llama3.2',
      messages: [
        { role: 'system', content: 'Answer support questions in one concise paragraph.' },
        { role: 'user', content: 'How do I replay a captured request in Inspectr?' }
      ],
      stream: false
    },
    responseBody: {
      model: 'llama3.2',
      created_at: '2026-11-22T12:08:00Z',
      message: {
        role: 'assistant',
        content: 'Open the captured request in Request History and select Replay to send it again.'
      },
      done: true,
      prompt_eval_count: 32,
      eval_count: 22
    },
    timestamp: '2026-11-22T12:08:00.000Z',
    duration: 938
  }),
  makeHttpOperation({
    id: 'op-guide-ollama-embed',
    method: 'POST',
    path: '/api/embed',
    server: 'ollama-demo.in-spectr.dev',
    requestBody: {
      model: 'nomic-embed-text',
      input: 'Inspectr captures and replays API traffic.'
    },
    responseBody: {
      model: 'nomic-embed-text',
      embeddings: [[0.012, -0.038, 0.091, 0.004, -0.022, 0.064]]
    },
    timestamp: '2026-11-22T12:05:00.000Z',
    duration: 143
  }),
  makeHttpOperation({
    id: 'op-guide-ollama-models',
    method: 'GET',
    path: '/api/tags',
    server: 'ollama-demo.in-spectr.dev',
    responseBody: {
      models: [
        {
          name: 'llama3.2:latest',
          model: 'llama3.2:latest',
          size: 2019393189,
          digest: 'sha256:4f84a2-demo',
          details: {
            format: 'gguf',
            family: 'llama',
            parameter_size: '3.2B',
            quantization_level: 'Q4_K_M'
          }
        },
        {
          name: 'nomic-embed-text:latest',
          model: 'nomic-embed-text:latest',
          size: 274302450,
          digest: 'sha256:9bc1de-demo',
          details: {
            format: 'gguf',
            family: 'nomic-bert',
            parameter_size: '137M',
            quantization_level: 'F16'
          }
        }
      ]
    },
    timestamp: '2026-11-22T12:10:00.000Z',
    duration: 16
  }),
  makeHttpOperation({
    id: 'op-guide-n8n-order-created',
    method: 'POST',
    path: '/webhook-test/orders',
    server: 'n8n-demo.in-spectr.dev',
    status: 202,
    statusText: 'Accepted',
    requestHeaders: [
      { name: 'Content-Type', value: 'application/json' },
      { name: 'X-Webhook-Source', value: 'shopify' }
    ],
    requestBody: {
      event: 'order.created',
      order_id: 'ord_8437',
      customer: { id: 'cus_5102', email: 'alex@example.test' },
      total: 84.5,
      currency: 'EUR',
      items: [{ sku: 'canvas-tote', quantity: 2 }]
    },
    responseBody: { accepted: true, execution_id: 'n8n-exec-7851' },
    timestamp: '2026-11-22T12:06:00.000Z',
    duration: 182,
    tags: ['ENV: staging', 'SOURCE: WEBHOOK']
  }),
  makeHttpOperation({
    id: 'op-guide-n8n-shipment-update',
    method: 'POST',
    path: '/webhook-test/shipments',
    server: 'n8n-demo.in-spectr.dev',
    requestHeaders: [
      { name: 'Content-Type', value: 'application/json' },
      { name: 'X-Webhook-Source', value: 'shipstation' }
    ],
    requestBody: {
      event: 'shipment.dispatched',
      order_id: 'ord_8421',
      tracking_number: '1Z84X2E90311284',
      carrier: 'UPS',
      tracking_url: 'https://tracking.example.test/1Z84X2E90311284'
    },
    responseBody: { accepted: true, execution_id: 'n8n-exec-7848' },
    timestamp: '2026-11-22T12:04:00.000Z',
    duration: 96,
    tags: ['ENV: staging', 'SOURCE: WEBHOOK']
  }),
  makeHttpOperation({
    id: 'op-guide-n8n-deployment-event',
    method: 'POST',
    path: '/webhook-test/deployments',
    server: 'n8n-demo.in-spectr.dev',
    requestHeaders: [
      { name: 'Content-Type', value: 'application/json' },
      { name: 'X-GitHub-Event', value: 'deployment_status' }
    ],
    requestBody: {
      action: 'success',
      deployment: { id: 51842, environment: 'production', ref: 'main' },
      repository: { full_name: 'acme/storefront' },
      sender: { login: 'release-bot' }
    },
    responseBody: { accepted: true, execution_id: 'n8n-exec-7844' },
    timestamp: '2026-11-22T12:02:00.000Z',
    duration: 73,
    tags: ['ENV: staging', 'SOURCE: WEBHOOK']
  }),
  makeHttpOperation({
    id: 'op-guide-cors-preflight',
    method: 'OPTIONS',
    path: '/data',
    scheme: 'http',
    server: 'localhost:8080',
    status: 204,
    statusText: 'No Content',
    requestHeaders: [
      { name: 'Origin', value: 'http://localhost:5173' },
      { name: 'Access-Control-Request-Method', value: 'GET' },
      { name: 'Access-Control-Request-Headers', value: 'authorization,content-type' }
    ],
    responseHeaders: [
      { name: 'Access-Control-Allow-Origin', value: 'http://localhost:5173' },
      { name: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS' },
      { name: 'Access-Control-Allow-Headers', value: 'Authorization, Content-Type' },
      { name: 'Vary', value: 'Origin' }
    ],
    timestamp: '2026-11-22T12:00:00.000Z',
    duration: 8,
    tags: ['ENV: local', 'SOURCE: API']
  }),
  makeHttpOperation({
    id: 'op-guide-cors-data-request',
    method: 'GET',
    path: '/data',
    scheme: 'http',
    server: 'localhost:8080',
    requestHeaders: [
      { name: 'Accept', value: 'application/json' },
      { name: 'Origin', value: 'http://localhost:5173' }
    ],
    responseBody: {
      data: [
        { id: 'usr_42', name: 'Avery Chen', plan: 'pro' },
        { id: 'usr_57', name: 'Morgan Lee', plan: 'starter' }
      ],
      total: 2
    },
    responseHeaders: [
      { name: 'Content-Type', value: 'application/json' },
      { name: 'Access-Control-Allow-Origin', value: 'http://localhost:5173' },
      { name: 'Vary', value: 'Origin' }
    ],
    timestamp: '2026-11-22T12:00:01.000Z',
    duration: 116,
    tags: ['ENV: local', 'SOURCE: API']
  }),
  makeHttpOperation({
    id: 'op-guide-frontend-inspection-data',
    method: 'GET',
    path: '/data',
    scheme: 'http',
    server: 'localhost:8080',
    requestHeaders: [
      { name: 'Accept', value: 'application/json' },
      { name: 'Origin', value: 'http://localhost:5173' },
      { name: 'Referer', value: 'http://localhost:5173/dashboard' }
    ],
    responseBody: {
      data: [
        { id: 'usr_42', name: 'Avery Chen', plan: 'pro' },
        { id: 'usr_57', name: 'Morgan Lee', plan: 'starter' }
      ],
      total: 2
    },
    responseHeaders: [
      { name: 'Content-Type', value: 'application/json' },
      { name: 'Access-Control-Allow-Origin', value: 'http://localhost:5173' }
    ],
    duration: 116,
    tags: ['ENV: local', 'SOURCE: API']
  }),
  makeHttpOperation({
    id: 'op-guide-proxy-public-api-breweries',
    method: 'GET',
    path: '/v1/breweries',
    scheme: 'http',
    server: 'localhost:8080',
    responseBody: [
      {
        id: '5128df48-79fc-4f0f-8b52-d06be54d0cec',
        name: '(405) Brewing Co',
        brewery_type: 'micro',
        city: 'Norman',
        state: 'Oklahoma',
        country: 'United States'
      }
    ],
    duration: 202,
    tags: ['ENV: local', 'SOURCE: API']
  }),
  makeHttpOperation({
    id: 'op-guide-expose-publicly-hello',
    method: 'GET',
    path: '/api/hello',
    server: 'my-api.in-spectr.dev',
    requestHeaders: [
      { name: 'Accept', value: 'application/json' },
      { name: 'X-Forwarded-Proto', value: 'https' },
      { name: 'X-Forwarded-Host', value: 'my-api.in-spectr.dev' }
    ],
    responseBody: { message: 'Hello from your local API', service: 'my-api' },
    duration: 94,
    tags: ['ENV: staging', 'SOURCE: INGRESS']
  }),
  makeHttpOperation({
    id: 'op-guide-api-traffic-users',
    method: 'GET',
    path: '/api/users',
    scheme: 'http',
    server: 'localhost:8080',
    responseBody: [
      { id: 42, name: 'Avery Chen', email: 'avery@example.test', role: 'engineer' },
      { id: 57, name: 'Morgan Lee', email: 'morgan@example.test', role: 'designer' }
    ],
    duration: 84,
    tags: ['ENV: local', 'SOURCE: API']
  })
);

export const guideExampleStoryMap = [
  {
    story: 'GuideApiVersions',
    title: 'API traffic debugging',
    source: 'guides/api-traffic-debugging',
    operationId: 'op-guide-api-versions',
    tab: 'response',
    description: 'Inspect a normal API request and its response.'
  },
  {
    story: 'GuideN8nWebhook',
    title: 'n8n webhook',
    source: 'examples/expose-n8n-workflow',
    operationId: 'op-guide-n8n-webhook',
    operationIds: [
      'op-guide-n8n-webhook',
      'op-guide-n8n-order-created',
      'op-guide-n8n-shipment-update',
      'op-guide-n8n-deployment-event'
    ],
    tab: 'request',
    description:
      'Review order, shipment, and deployment webhook events received by an exposed n8n instance.'
  },
  {
    story: 'GuideOllamaGenerate',
    title: 'Ollama generate request',
    source: 'examples/expose-ollama',
    operationId: 'op-guide-ollama-generate',
    operationIds: [
      'op-guide-ollama-generate',
      'op-guide-ollama-chat',
      'op-guide-ollama-embed',
      'op-guide-ollama-models'
    ],
    tab: 'request',
    description:
      'Inspect model discovery, text generation, chat completions, and embedding requests through Ollama.'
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
    operationIds: [
      'op-guide-fastmcp-initialize',
      'op-guide-fastmcp-tools-list',
      'op-guide-fastmcp-tools-call',
      'op-guide-fastmcp-weather-amsterdam',
      'op-guide-fastmcp-weather-new-york'
    ],
    tab: 'mcp',
    description: 'Inspect the tools/list response and its JSON schema.'
  },
  {
    story: 'GuideFastMcpToolCall',
    title: 'FastMCP tool call',
    source: 'examples/expose-your-fastmcp',
    operationId: 'op-guide-fastmcp-tools-call',
    operationIds: [
      'op-guide-fastmcp-initialize',
      'op-guide-fastmcp-tools-list',
      'op-guide-fastmcp-tools-call',
      'op-guide-fastmcp-weather-amsterdam',
      'op-guide-fastmcp-weather-new-york'
    ],
    tab: 'mcp',
    description: 'Inspect a get_weather tool call with structured content.'
  },
  {
    story: 'GuideFastMcpTrace',
    title: 'FastMCP trace',
    source: 'examples/expose-your-fastmcp',
    operationId: 'op-guide-fastmcp-tools-call',
    operationIds: [
      'op-guide-fastmcp-initialize',
      'op-guide-fastmcp-tools-list',
      'op-guide-fastmcp-tools-call',
      'op-guide-fastmcp-weather-amsterdam',
      'op-guide-fastmcp-weather-new-york'
    ],
    tab: 'trace',
    description: 'Follow initialization, tool discovery, and captured weather tool calls.'
  }
];

export const websiteExampleStoryMap = [
  {
    story: 'McpServer',
    title: 'Exposing a MCP Server',
    docsPath: 'examples/expose-mcp-server',
    operationId: 'op-doc-mcp-server-tools-call',
    operationIds: ['op-doc-mcp-server-tools-call'],
    tab: 'mcp',
    description: 'Inspect the tool invocation and structured response from an exposed MCP server.'
  },
  {
    story: 'McpServerOpenAI',
    title: 'Exposing a MCP Server to OpenAI',
    docsPath: 'examples/expose-mcp-server-openai',
    operationId: 'op-doc-mcp-openai-search',
    operationIds: ['op-doc-mcp-openai-search'],
    tab: 'mcp',
    description: 'Inspect a tool call made through the OpenAI MCP connector.'
  },
  {
    story: 'N8nWorkflow',
    title: 'Exposing n8n Workflows',
    docsPath: 'examples/expose-n8n-workflow',
    operationId: 'op-guide-n8n-webhook',
    operationIds: [
      'op-guide-n8n-webhook',
      'op-guide-n8n-order-created',
      'op-guide-n8n-shipment-update',
      'op-guide-n8n-deployment-event'
    ],
    tab: 'request',
    description:
      'Review order, shipment, and deployment webhook events received by an exposed n8n instance.'
  },
  {
    story: 'OllamaLLM',
    title: 'Exposing Ollama LLM',
    docsPath: 'examples/expose-ollama',
    operationId: 'op-guide-ollama-generate',
    operationIds: [
      'op-guide-ollama-generate',
      'op-guide-ollama-chat',
      'op-guide-ollama-embed',
      'op-guide-ollama-models'
    ],
    tab: 'request',
    description:
      'Inspect model discovery, text generation, chat completions, and embedding requests through Ollama.'
  },
  {
    story: 'OnPremRESTAPI',
    title: 'Exposing an On-Premise REST API',
    docsPath: 'examples/expose-onprem-rest-api',
    operationId: 'op-guide-onprem-health',
    operationIds: ['op-guide-onprem-health'],
    tab: 'response',
    description: 'Inspect a successful health check through the public Inspectr endpoint.'
  },
  {
    story: 'EventCatalog',
    title: 'Exposing Local EventCatalog',
    docsPath: 'examples/expose-your-event-catalog',
    operationId: 'op-doc-eventcatalog-home',
    operationIds: ['op-doc-eventcatalog-home'],
    tab: 'response',
    description: 'Inspect a request forwarded to a locally hosted EventCatalog site.'
  },
  {
    story: 'FastMCPServer',
    title: 'Exposing a FastMCP server',
    docsPath: 'examples/expose-your-fastmcp',
    operationId: 'op-guide-fastmcp-tools-call',
    operationIds: [
      'op-guide-fastmcp-initialize',
      'op-guide-fastmcp-tools-list',
      'op-guide-fastmcp-tools-call',
      'op-guide-fastmcp-weather-amsterdam',
      'op-guide-fastmcp-weather-new-york'
    ],
    tab: 'mcp',
    description:
      'Review initialization, get_weather discovery, and realistic calls for several locations.'
  },
  {
    story: 'GenericWebhooks',
    title: 'Handling Generic Webhooks',
    docsPath: 'examples/handling-generic-webhooks',
    operationId: 'op-doc-generic-webhook',
    operationIds: ['op-doc-generic-webhook'],
    tab: 'request',
    description: 'Review a captured invoice.paid webhook event and its acknowledgement.'
  },
  {
    story: 'StripeWebhooks',
    title: 'Handling Stripe Webhooks',
    docsPath: 'examples/handling-stripe-webhooks',
    operationId: 'op-doc-stripe-webhook',
    operationIds: ['op-doc-stripe-webhook'],
    tab: 'request',
    description: 'Inspect a signed payment_intent.succeeded delivery from Stripe.'
  },
  {
    story: 'GitHubActions',
    title: 'Using with GitHub Actions',
    docsPath: 'examples/use-github-actions-ingress',
    operationId: 'op-doc-github-actions-request',
    operationIds: ['op-doc-github-actions-request'],
    tab: 'response',
    description: 'Review a health check captured from a GitHub Actions ingress run.'
  },
  {
    story: 'PostmanNewmanBruno',
    title: 'Using with Newman, Bruno & Postman',
    docsPath: 'examples/use-inspectr-with-postman-newman-bruno',
    operationId: 'op-doc-api-client-request',
    operationIds: ['op-doc-api-client-request'],
    tab: 'response',
    description: 'Inspect a request sent from an API client or collection runner.'
  },
  {
    story: 'DotNet',
    title: 'Using Inspectr with .NET',
    docsPath: 'examples/using-with-dotnet',
    operationId: 'op-doc-dotnet-weatherforecast',
    operationIds: ['op-doc-dotnet-weatherforecast'],
    tab: 'response',
    description: 'Inspect a WeatherForecast response from a .NET API.'
  },
  {
    story: 'Express',
    title: 'Using Inspectr with Express',
    docsPath: 'examples/using-with-express',
    operationId: 'op-doc-express-post-data',
    operationIds: ['op-doc-express-post-data'],
    tab: 'request',
    description: 'Inspect the JSON request and response for an Express POST route.'
  },
  {
    story: 'JavaSpring',
    title: 'Using Inspectr with Java Spring',
    docsPath: 'examples/using-with-java-spring',
    operationId: 'op-doc-spring-api-hello',
    operationIds: ['op-doc-spring-api-hello'],
    tab: 'response',
    description: 'Inspect a greeting API response from Spring Boot.'
  },
  {
    story: 'LaravelPHP',
    title: 'Using Inspectr with Laravel PHP',
    docsPath: 'examples/using-with-laravel-php',
    operationId: 'op-doc-laravel-api-user',
    operationIds: ['op-doc-laravel-api-user'],
    tab: 'response',
    description: 'Inspect a user endpoint response from a Laravel API.'
  },
  {
    story: 'PHP',
    title: 'Using Inspectr with PHP',
    docsPath: 'examples/using-with-php',
    operationId: 'op-doc-php-home',
    operationIds: ['op-doc-php-home'],
    tab: 'response',
    description: 'Inspect the root response from a PHP service.'
  },
  {
    story: 'Django',
    title: 'Using Inspectr with Django',
    docsPath: 'examples/using-with-python-django',
    operationId: 'op-doc-django-home',
    operationIds: ['op-doc-django-home'],
    tab: 'response',
    description: 'Inspect a request and response from a Django service.'
  },
  {
    story: 'FastAPI',
    title: 'Using Inspectr with FastAPI',
    docsPath: 'examples/using-with-python-fastapi',
    operationId: 'op-doc-fastapi-hello',
    operationIds: ['op-doc-fastapi-hello'],
    tab: 'response',
    description: 'Inspect the greeting endpoint from a FastAPI service.'
  },
  {
    story: 'Flask',
    title: 'Using Inspectr with Flask',
    docsPath: 'examples/using-with-python-flask',
    operationId: 'op-doc-flask-hello',
    operationIds: ['op-doc-flask-hello'],
    tab: 'response',
    description: 'Inspect the greeting endpoint from a Flask service.'
  }
];

export const websiteGuideStoryMap = [
  {
    story: 'WebhookDebugging',
    title: 'Webhook debugging',
    docsPath: 'guides/webhook-debugging',
    anchor: 'step-3-trigger-the-webhook',
    operationId: 'op-guide-webhook-debugging-event',
    tab: 'request',
    description: 'Inspect the captured order.paid event sent to the public webhook endpoint.'
  },
  {
    story: 'HandlingCors',
    title: 'Handling CORS preflight',
    docsPath: 'guides/handling-cors',
    anchor: 'step-3-inspect-traffic',
    operationId: 'op-guide-cors-data-request',
    operationIds: ['op-guide-cors-preflight', 'op-guide-cors-data-request'],
    tab: 'response',
    description: 'Review the OPTIONS preflight and the Access-Control-Allow response headers.'
  },
  {
    story: 'FrontendInspection',
    title: 'Frontend request inspection',
    docsPath: 'guides/frontend-inspection',
    anchor: 'step-3-inspect-in-the-ui',
    operationId: 'op-guide-frontend-inspection-data',
    tab: 'response',
    description: 'Inspect a frontend data request forwarded through the local Inspectr proxy.'
  },
  {
    story: 'ProxyPublicApi',
    title: 'Proxying a public API',
    docsPath: 'guides/proxy-public-api',
    anchor: 'step-3-send-requests-through-inspectr',
    operationId: 'op-guide-proxy-public-api-breweries',
    tab: 'response',
    description: 'Inspect the Open Brewery DB response captured through the local Inspectr proxy.'
  },
  {
    story: 'ExposingPublicly',
    title: 'Exposing a service publicly',
    docsPath: 'guides/exposing-publicly',
    anchor: 'step-2-send-remote-requests',
    operationId: 'op-guide-expose-publicly-hello',
    tab: 'response',
    description: 'Review a remote request routed through Inspectr ingress to a local service.'
  },
  {
    story: 'ApiTrafficDebugging',
    title: 'API traffic debugging',
    docsPath: 'guides/api-traffic-debugging',
    anchor: 'step-4-explore-in-the-ui',
    operationId: 'op-guide-api-traffic-users',
    tab: 'response',
    description: 'Inspect the method, request and forwarded user-list response in the UI.'
  }
];
