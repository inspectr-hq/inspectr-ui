import { initialOperations } from '../../docs/design/2026-11-20-inspectr/prototype/src/fixtures.js';
import { sseFrames } from './sseFrames.js';
import { serializeSseFrames } from '../../src/utils/sse.js';
import { formatXML } from '../../src/utils/formatXml.js';

const operations = initialOperations();
const rpc = operations.find((operation) => operation.id === 'op-mcp-stream');
const find = (path) => operations.find((operation) => operation.path === path);
const json = (id, name, description, value) => ({
  id,
  name,
  description,
  language: 'json',
  raw: typeof value === 'string' ? value : JSON.stringify(value)
});
const xml = (id, name, description, raw) => ({ id, name, description, language: 'xml', raw });
const text = (id, name, description, raw) => ({ id, name, description, language: 'text', raw });
let deep = { value: 'hidden search needle', items: [null, false, 0, '日本語'] };
for (let depth = 0; depth < 24; depth++) deep = { level: depth, child: deep };
const collection = (count) => ({
  data: Array.from({ length: count }, (_, index) => ({
    id: `item-${index + 1}`,
    sku: `SKU-${String(index).padStart(6, '0')}`,
    name: `Linen item ${index}`,
    status: index % 3 ? 'available' : 'backorder',
    description: 'Search needle in the inventory description. '.repeat(2),
    inventory: { warehouse: 'eu-west', available: index % 17, reserved: 0 }
  })),
  pagination: { page: 1, total: count, next: null }
});
export const payloadFixtures = [
  json(
    'checkout-request',
    'Checkout request',
    'Existing prototype request, with nested line items.',
    find('/v1/checkouts')?.body || {
      customer_id: 'cus_2048',
      items: [{ sku: 'linen-shirt', quantity: 2 }],
      metadata: { source: 'checkout' }
    }
  ),
  json(
    'created-response',
    'Created response',
    'Existing prototype checkout response.',
    find('/v1/checkouts')?.response || {
      id: 'chk_8421',
      status: 'created',
      amount: 2598,
      currency: 'EUR'
    }
  ),
  json(
    'collection',
    'Paginated collection',
    '25 records with nullable pagination and repeated inventory fields.',
    collection(25)
  ),
  json(
    'deep-json',
    'Deeply nested JSON',
    '24 object levels; search for hidden search needle after Fold all.',
    deep
  ),
  json(
    'validation-error',
    'Validation error',
    'HTTP 422 with paths, codes and nested field errors.',
    {
      error: {
        code: 'validation_failed',
        message: 'The request could not be validated.',
        fields: [
          { path: 'items[0].quantity', code: 'minimum', minimum: 1, received: 0 },
          { path: 'customer.email', code: 'format', received: 'invalid' }
        ]
      }
    }
  ),
  json(
    'nullable',
    'Nullable and empty values',
    'Measured zero, false, null, empty string, object and array.',
    { nullable: null, enabled: false, count: 0, description: '', configuration: {}, items: [] }
  ),
  json('null', 'Top-level null', 'A valid JSON scalar, distinct from an absent body.', 'null'),
  json('false', 'Top-level false', 'A valid JSON boolean.', 'false'),
  json('number', 'Top-level zero', 'A valid JSON number.', '0'),
  json('string', 'Top-level string', 'A valid JSON string with Unicode.', '"Hello, 日本語 👋"'),
  xml(
    'soap-request',
    'SOAP request',
    'Namespaces, attributes and escaped entities.',
    '<?xml version="1.0"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:inv="urn:inspectr:inventory"><soap:Header/><soap:Body><inv:Lookup warehouse="eu-west" filter="stock &gt; 0"><inv:Sku>linen-shirt</inv:Sku><inv:Note>R&amp;D &lt;priority&gt;</inv:Note></inv:Lookup></soap:Body></soap:Envelope>'
  ),
  xml(
    'soap-response',
    'SOAP response',
    'Repeated elements and namespaced result nodes.',
    '<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" xmlns:i="urn:inspectr:inventory"><s:Body><i:LookupResponse><i:Items><i:Item sku="linen-shirt"><i:Available>18</i:Available></i:Item><i:Item sku="linen-trousers"><i:Available>0</i:Available></i:Item></i:Items></i:LookupResponse></s:Body></s:Envelope>'
  ),
  xml(
    'soap-fault',
    'SOAP fault',
    'Structured service error and a diagnostic detail element.',
    '<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><soap:Fault><faultcode>soap:Client</faultcode><faultstring>Unknown SKU</faultstring><detail><requestId>req_8421</requestId></detail></soap:Fault></soap:Body></soap:Envelope>'
  ),
  xml(
    'mixed-xml',
    'XML mixed content and CDATA',
    'Preserve words around inline elements, comments and literal markup.',
    '<article lang="en"><title>Inventory &amp; availability</title><p>Available <strong>today</strong>, subject to confirmation.</p><script><![CDATA[if (available > 0) { return "<ready>"; }]]></script><!-- <fake> is not an element --><items><item id="one">needle</item><item id="two">Second item</item></items></article>'
  ),
  xml(
    'invalid-xml',
    'Truncated XML',
    'Invalid input remains visible and copyable; folding is disabled.',
    '<soap:Envelope xmlns:soap="urn:soap">\n  <soap:Body>\n    <item id="one">truncated\n'
  ),
  json(
    'webhook',
    'Payment webhook',
    'Existing prototype payment event envelope.',
    find('/webhooks/payments')?.body || {
      id: 'evt_8421',
      type: 'payment.succeeded',
      data: { object: { id: 'pay_8421', amount: 2598, currency: 'EUR' } },
      metadata: { source: 'webhook', attempt: 2 }
    }
  ),
  json('webhook-retry', 'Webhook retry response', 'HTTP 503 and retry diagnostics.', {
    error: 'upstream_unavailable',
    retry_after_seconds: 30,
    attempt: 3,
    event_id: 'evt_8421',
    details: { retryable: true, last_status: 502 }
  }),
  json(
    'mcp-input',
    'MCP tools/call input',
    'Existing MCP-over-SSE JSON-RPC tool request.',
    rpc.body
  ),
  json(
    'mcp-structured',
    'MCP structured output',
    'Existing tool structured result.',
    rpc.response.result.structuredContent
  ),
  json(
    'mcp-content',
    'MCP content items',
    'Tool result including structuredContent and text items.',
    rpc.response
  ),
  json(
    'mcp-tools',
    'MCP tools/list schemas',
    'Existing prototype tool catalog response.',
    find('/mcp/tools/list')?.response || { jsonrpc: '2.0', id: 2, result: { tools: [] } }
  ),
  json(
    'mcp-resources',
    'MCP resource results',
    'Existing prototype resource catalog.',
    find('/mcp/resources/list')?.response || { jsonrpc: '2.0', id: 3, result: { resources: [] } }
  ),
  json(
    'mcp-prompts',
    'MCP prompt results',
    'Existing prototype prompt catalog.',
    find('/mcp/prompts/list')?.response || { jsonrpc: '2.0', id: 4, result: { prompts: [] } }
  ),
  json(
    'mcp-resource-read',
    'MCP resources/read content',
    'Resource content with a URI, MIME type and embedded JSON text.',
    {
      jsonrpc: '2.0',
      id: 6,
      result: {
        contents: [
          {
            uri: 'inspectr://operations/op-payment-webhook',
            mimeType: 'application/json',
            text: JSON.stringify({
              id: 'op-payment-webhook',
              status: 202,
              tags: ['env:staging'],
              headers: { 'content-type': 'application/json' }
            })
          }
        ]
      }
    }
  ),
  json(
    'mcp-prompt-result',
    'MCP prompts/get messages',
    'A prompt result with role-tagged text and embedded resource context.',
    {
      jsonrpc: '2.0',
      id: 7,
      result: {
        description: 'Investigate an operation',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: 'Inspect the failed payment capture and suggest the next debugging step.'
            }
          },
          {
            role: 'user',
            content: {
              type: 'resource',
              resource: {
                uri: 'inspectr://operations/op-payment-webhook',
                mimeType: 'text/plain',
                text: 'POST /webhooks/payments returned 503; retryable: true.'
              }
            }
          }
        ]
      }
    }
  ),
  json(
    'webhook-metadata',
    'Webhook metadata envelope',
    'A synthetic order event with 120 metadata fields and retry information.',
    {
      id: 'evt_order_8421',
      type: 'order.updated',
      attempt: 3,
      data: { order_id: 'ord_8421', state: 'confirmed' },
      metadata: Object.fromEntries(
        Array.from({ length: 120 }, (_, index) => [
          `field_${index}`,
          index === 119 ? 'metadata needle' : `captured value ${index}`
        ])
      )
    }
  ),
  json('mcp-error', 'JSON-RPC error', 'Protocol error without a successful result.', {
    jsonrpc: '2.0',
    id: 5,
    error: { code: -32602, message: 'Invalid params', data: { field: 'sku', expected: 'string' } }
  }),
  text(
    'sse',
    'Multiple SSE events',
    'Existing captured SSE frames serialized without dropping IDs or multiline data.',
    serializeSseFrames(sseFrames)
  ),
  json(
    'sse-json',
    'Single SSE JSON payload',
    'A single tool result received as an SSE message.',
    rpc.response
  ),
  text(
    'sse-heartbeat',
    'Heartbeat and incomplete stream',
    'Comments, multiline data and a final incomplete message.',
    ': heartbeat\n\nevent: update\nid: 9\ndata: {"step":1,\ndata: "status":"working"}\n\nevent: update\ndata: {"step":2'
  ),
  text(
    'logs',
    'Plain-text errors and logs',
    'Literal text, blank lines and Unicode preserve their spacing.',
    '2026-12-01T10:00:00Z INFO Connecting to eu-west\n\n2026-12-01T10:00:01Z ERROR Upstream returned 503\n  retry in 30s\n日本語 👋\n'
  ),
  text('empty', 'Empty body', 'Copy is an empty string; no content is invented.', ''),
  text(
    'unsupported',
    'Unsupported content type',
    'application/octet-stream represented by a captured textual diagnostic.',
    'Unsupported binary payload: 0x00 0xff 0x08 0x12'
  ),
  json(
    'unicode',
    'Unicode and escaped strings',
    'Accents, surrogate pairs, quotes, escaped newlines and a dotted capital I.',
    {
      message: 'İstanbul, café, 日本語, 😀',
      quoted: 'He said "ready"',
      path: 'C:\\captures\\orders',
      lines: 'first\nsecond',
      needle: 'Needle needle NEEDLE'
    }
  ),
  json(
    'invalid-json',
    'Truncated JSON',
    'Original bytes stay available when structural parsing fails.',
    '{\n  "order": {\n    "items": [1, 2,\n'
  ),
  json(
    'long-line',
    'Long unbroken line',
    '20,000 characters; use wrapping to compare horizontal overflow.',
    { value: 'x'.repeat(20000), suffix: 'needle' }
  ),
  json(
    'large-json',
    'Large JSON collection',
    '400 records; full rendering, literal search and folding. Sizes are shown live.',
    collection(400)
  ),
  xml(
    'large-xml',
    'Large XML document',
    '500 repeated elements, full rendering and element folding.',
    `<inventory>\n${Array.from({ length: 500 }, (_, index) => `  <item id="${index}">\n    <name>Item ${index}</name>\n    <description>inventory needle</description>\n  </item>`).join('\n')}\n</inventory>`
  ),
  json(
    'color-limit',
    'Syntax-coloring threshold',
    '1,200 records, above 256 KiB. Coloring pauses explicitly; search, folds and copy remain available.',
    collection(1200)
  )
];
export const payloadFixture = (id) => payloadFixtures.find((fixture) => fixture.id === id);
export function formatFixture(fixture) {
  if (fixture.language === 'json') {
    try {
      return JSON.stringify(JSON.parse(fixture.raw), null, 2);
    } catch {
      return fixture.raw;
    }
  }
  return fixture.language === 'xml' ? formatXML(fixture.raw) : fixture.raw;
}
