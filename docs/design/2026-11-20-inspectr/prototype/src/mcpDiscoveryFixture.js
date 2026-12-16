// Synthetic definitions shaped to exercise the rich discovery information in the original app.
// No payloads, credentials or proprietary tool descriptions from the live capture are copied.
export const discoveryTools = [
  {
    name: 'inspectr_get_operation',
    title: 'Get operation',
    description:
      'Retrieve a captured operation by ID, including its request, response and inspection metadata. Choose a projection to inspect a summary or the complete capture. The operation is read from the local capture store; no upstream request is replayed.',
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        operation_id: {
          type: 'string',
          description: 'Identifier of the captured operation.',
          format: 'uuid',
          pattern: '^[0-9a-f-]{36}$'
        },
        projection: {
          type: 'string',
          description: 'Fields to include in the returned capture.',
          enum: ['summary', 'full', 'debug'],
          default: 'summary'
        },
        include_body: {
          type: 'boolean',
          description: 'Include captured request and response bodies.',
          default: false
        },
        max_events: {
          type: 'integer',
          description: 'Maximum captured SSE events to include. Zero omits events.',
          minimum: 0,
          maximum: 1000,
          default: 0
        },
        cursor: {
          anyOf: [{ type: 'string' }, { type: 'null' }],
          description: 'Continue from an event cursor, or null for the first event.',
          default: null
        }
      },
      required: ['operation_id', 'projection']
    },
    outputSchema: {
      type: 'object',
      properties: {
        operation: {
          type: 'object',
          description: 'Captured request and response.',
          properties: {
            id: { type: 'string', format: 'uuid' },
            request: { type: 'object' },
            response: { type: 'object' }
          },
          required: ['id', 'request']
        },
        next_cursor: { type: ['string', 'null'], description: 'Cursor for more captured events.' }
      },
      required: ['operation']
    },
    _meta: { source: 'Inspectr sample', category: 'operations', version: '2026-11-22' }
  },
  {
    name: 'inspectr_replay_operation',
    annotations: {
      title: 'Replay operation',
      readOnlyHint: false,
      destructiveHint: true,
      openWorldHint: true
    },
    description:
      'Replay an operation to its original host or an Inspectr proxy. The remote service may change state. This definition is illustrative; the prototype does not execute tools.',
    inputSchema: {
      type: 'object',
      properties: {
        operation_id: {
          type: 'string',
          description: 'Captured operation to replay.',
          format: 'uuid'
        },
        target: { type: 'string', enum: ['original', 'proxy'], default: 'original' }
      },
      required: ['operation_id']
    },
    outputSchema: {
      type: 'object',
      properties: { status: { type: 'integer' }, duration_ms: { type: 'number' } },
      required: ['status']
    },
    metadata: { confirmationRequired: true, auditEvent: 'operation.replayed' }
  },
  {
    name: 'inspectr_capture_status',
    title: 'Capture status',
    description: 'Read the status of the local capture session. No input parameters are required.',
    annotations: { readOnlyHint: true, destructiveHint: true, idempotentHint: true },
    inputSchema: { type: 'object', properties: {} },
    outputSchema: {
      type: 'object',
      properties: { connected: { type: 'boolean' }, recording: { type: 'boolean' } },
      required: ['connected', 'recording']
    }
  }
];
