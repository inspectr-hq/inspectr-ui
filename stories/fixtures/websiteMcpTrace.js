// Reconstructs the published Inspectr MCP tools-list scene using public tool definitions.
const tools = [
  {
    name: 'create_rule',
    description: 'Create a new rule in the Inspectr rule engine',
    inputSchema: {
      type: 'object',
      properties: { rule: { type: 'string', description: 'Rule definition as JSON' } },
      required: ['rule']
    },
    annotations: { openWorldHint: true }
  },
  {
    name: 'delete_rule',
    description: 'Delete a rule from the Inspectr rule engine',
    inputSchema: {
      type: 'object',
      properties: { rule_id: { type: 'string', description: 'Identifier of the rule to delete' } },
      required: ['rule_id']
    },
    annotations: { openWorldHint: true, destructiveHint: true }
  },
  {
    name: 'delete_tag',
    description: 'Delete a tag from operations matching optional filters',
    inputSchema: {
      type: 'object',
      properties: {
        tag: { type: 'string', description: 'Tag to delete (case-insensitive)' },
        since: { type: 'string', description: 'Start timestamp (RFC3339)' },
        until: { type: 'string', description: 'End timestamp (RFC3339)' },
        trace_id: { type: 'string', description: 'Filter by trace identifier' },
        method: { type: 'string', description: 'Filter by HTTP method' },
        path: { type: 'string', description: 'Filter by exact path' },
        host: { type: 'string', description: 'Filter by request host' },
        tags: { type: 'array', description: 'Require all tags (key:value)' },
        tags_any: { type: 'array', description: 'Match any tags (key:value)' },
        status: { type: 'number', description: 'Filter by a single HTTP status' },
        statuses: { type: 'array', description: 'Match any HTTP statuses' },
        min_duration: { type: 'number', description: 'Minimum duration (ms) inclusive' },
        max_duration: { type: 'number', description: 'Maximum duration (ms) inclusive' },
        limit: { type: 'number', description: 'Global limit on operations to process' },
        page_size: {
          type: 'number',
          description: 'Page size when querying operations (default 200)'
        },
        dry_run: {
          type: 'boolean',
          description: 'When true, report matches without saving changes'
        }
      },
      required: ['tag']
    },
    annotations: { openWorldHint: true, destructiveHint: true }
  },
  {
    name: 'export_operations',
    description: 'Export operations in a chosen format with optional filters and time range',
    inputSchema: {
      type: 'object',
      properties: {
        start_time: { type: 'string', description: 'Start time RFC3339 (default: 24h ago)' },
        end_time: { type: 'string', description: 'End time RFC3339 (default: now)' },
        status: { type: 'number', description: 'Filter by a single status code' },
        statuses: { type: 'array', description: 'Array of HTTP status codes' },
        path: { type: 'string', description: 'Filter by exact request path' },
        host: { type: 'string', description: 'Filter by request server/host' },
        min_duration: { type: 'number', description: 'Minimum duration (ms) inclusive' },
        max_duration: { type: 'number', description: 'Maximum duration (ms) inclusive' }
      },
      required: []
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'fetch',
    description: 'Fetch operation details by ID',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Operation ID to fetch' } },
      required: ['id']
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'get_interval_stats',
    description: 'Get aggregated interval statistics over a time window',
    inputSchema: {
      type: 'object',
      properties: {
        start_time: { type: 'string', description: 'RFC3339 start (default: 24h ago)' },
        end_time: { type: 'string', description: 'RFC3339 end (default: now)' }
      },
      required: []
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'get_mcp_buckets',
    description: 'Get MCP usage and token stats grouped into time buckets',
    inputSchema: {
      type: 'object',
      properties: {
        group: {
          type: 'string',
          description: 'Group buckets by tool, prompt, resource, method, category, name, or session'
        },
        start_time: { type: 'string', description: 'RFC3339 start (default: 24h ago)' },
        end_time: { type: 'string', description: 'RFC3339 end (default: now)' },
        category: {
          type: 'string',
          description: 'MCP category filter (tool, resource, prompt, system)'
        },
        method: { type: 'string', description: 'MCP method filter (e.g. tools/call)' },
        name: { type: 'string', description: 'MCP name filter (tool/resource/prompt identifier)' },
        session_id: { type: 'string', description: 'MCP session id filter' }
      },
      required: []
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'get_mcp_stats',
    description: 'Get MCP usage and token statistics',
    inputSchema: {
      type: 'object',
      properties: {
        start_time: { type: 'string', description: 'RFC3339 start (default: 24h ago)' },
        end_time: { type: 'string', description: 'RFC3339 end (default: now)' },
        category: {
          type: 'string',
          description: 'MCP category filter (tool, resource, prompt, system)'
        },
        method: { type: 'string', description: 'MCP method filter (e.g. tools/call)' },
        name: { type: 'string', description: 'MCP name filter (tool/resource/prompt identifier)' },
        session_id: { type: 'string', description: 'MCP session id filter' }
      },
      required: []
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'get_operation',
    description: 'Get operation details by ID',
    inputSchema: {
      type: 'object',
      properties: { operation_id: { type: 'string', description: 'The operation ID' } },
      required: ['operation_id']
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'get_rule',
    description: 'Fetch a single rule definition by ID',
    inputSchema: {
      type: 'object',
      properties: { rule_id: { type: 'string', description: 'Identifier of the rule to fetch' } },
      required: ['rule_id']
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'get_stats_overview',
    description: 'Get statistics overview',
    inputSchema: {
      type: 'object',
      properties: {
        start_time: {
          type: 'string',
          description: 'Start time in RFC3339 format (default: 24 hours ago)'
        },
        end_time: { type: 'string', description: 'End time in RFC3339 format (default: now)' }
      },
      required: []
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'get_top_endpoints',
    description: 'Get top endpoints by request count',
    inputSchema: {
      type: 'object',
      properties: {
        start_time: {
          type: 'string',
          description: 'Start time in RFC3339 format (default: 24 hours ago)'
        },
        end_time: { type: 'string', description: 'End time in RFC3339 format (default: now)' },
        limit: { type: 'number', description: 'Maximum number of results' }
      },
      required: []
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'get_trace',
    description: 'Get operations linked to a trace',
    inputSchema: {
      type: 'object',
      properties: {
        trace_id: { type: 'string', description: 'Trace identifier' },
        since: { type: 'string', description: 'Filter by start timestamp (RFC3339)' },
        until: { type: 'string', description: 'Filter by end timestamp (RFC3339)' },
        compact: { type: 'boolean', description: 'Return compact operations only' },
        limit: { type: 'number', description: 'Maximum number of results' },
        offset: { type: 'number', description: 'Offset for pagination' }
      },
      required: ['trace_id']
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'list_rules',
    description: 'List Inspectr rules with optional pagination',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Maximum number of rules to return (0 = all)' },
        offset: { type: 'number', description: 'Offset for pagination' }
      },
      required: []
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'list_tags',
    description: 'List all distinct operation tags',
    inputSchema: { type: 'object', properties: {}, required: [] },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'list_traces',
    description: 'List trace summaries with optional filters',
    inputSchema: {
      type: 'object',
      properties: {
        search: { type: 'string', description: 'Substring match on trace_id' },
        since: { type: 'string', description: 'Filter by start timestamp (RFC3339)' },
        until: { type: 'string', description: 'Filter by end timestamp (RFC3339)' },
        limit: { type: 'number', description: 'Maximum number of results' },
        offset: { type: 'number', description: 'Offset for pagination' }
      },
      required: []
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'ping',
    description: 'Check if the MCP server is alive',
    inputSchema: { type: 'object', properties: {}, required: [] },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'query_operations',
    description: 'Query operations with filters (full details including headers and bodies)',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Filter by exact operation ID' },
        trace_id: { type: 'string', description: 'Filter by trace identifier' },
        since: { type: 'string', description: 'Filter by start timestamp (RFC3339)' },
        until: { type: 'string', description: 'Filter by end timestamp (RFC3339)' },
        host: { type: 'string', description: 'Filter by request host' },
        path: { type: 'string', description: 'Filter by path pattern' },
        status: { type: 'number', description: 'Filter by HTTP status code' },
        statuses: { type: 'array', description: 'Match any HTTP status codes' },
        min_duration: { type: 'number', description: 'Minimum duration (ms) inclusive' },
        max_duration: { type: 'number', description: 'Maximum duration (ms) inclusive' },
        tags: { type: 'array', description: 'Require all tags (key:value)' },
        tags_any: { type: 'array', description: 'Match any tags (key:value)' },
        limit: { type: 'number', description: 'Maximum number of results' },
        offset: { type: 'number', description: 'Offset for pagination' }
      },
      required: []
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'query_operations_by_tags',
    description: 'Query operations that match tag filters',
    inputSchema: {
      type: 'object',
      properties: {
        tags: { type: 'array', description: 'Require all tags (key:value)' },
        tags_any: { type: 'array', description: 'Match any tags (key:value)' },
        trace_id: { type: 'string', description: 'Filter by trace identifier' },
        since: { type: 'string', description: 'Filter by start timestamp (RFC3339)' },
        until: { type: 'string', description: 'Filter by end timestamp (RFC3339)' },
        host: { type: 'string', description: 'Filter by request host' },
        path: { type: 'string', description: 'Filter by path pattern' },
        status: { type: 'number', description: 'Filter by HTTP status code' },
        statuses: { type: 'array', description: 'Match any HTTP status codes' },
        min_duration: { type: 'number', description: 'Minimum duration (ms) inclusive' },
        max_duration: { type: 'number', description: 'Maximum duration (ms) inclusive' },
        limit: { type: 'number', description: 'Maximum number of results' },
        offset: { type: 'number', description: 'Offset for pagination' }
      },
      required: []
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'query_operations_compact',
    description: 'Query operation summaries with filters (compact, no bodies) for fast lookup',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Filter by exact operation ID' },
        trace_id: { type: 'string', description: 'Filter by trace identifier' },
        since: { type: 'string', description: 'Filter by start timestamp (RFC3339)' },
        until: { type: 'string', description: 'Filter by end timestamp (RFC3339)' },
        host: { type: 'string', description: 'Filter by request host' },
        path: { type: 'string', description: 'Filter by path pattern' },
        status: { type: 'number', description: 'Filter by HTTP status code' },
        statuses: { type: 'array', description: 'Match any HTTP status codes' },
        min_duration: { type: 'number', description: 'Minimum duration (ms) inclusive' },
        max_duration: { type: 'number', description: 'Maximum duration (ms) inclusive' },
        tags: { type: 'array', description: 'Require all tags (key:value)' },
        tags_any: { type: 'array', description: 'Match any tags (key:value)' },
        limit: { type: 'number', description: 'Maximum number of results' },
        offset: { type: 'number', description: 'Offset for pagination' }
      },
      required: []
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'search',
    description: 'Search operations',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Search query string' } },
      required: ['query']
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'search_operations',
    description: 'Search operations by URL, returning full detailed results',
    inputSchema: {
      type: 'object',
      properties: {
        term: { type: 'string', description: 'Search term to look for in URLs' },
        limit: { type: 'number', description: 'Results per page' },
        offset: { type: 'number', description: 'Pagination offset' }
      },
      required: ['term']
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'search_operations_compact',
    description: 'Search operations by URL with compact results, suggested for fast lookup',
    inputSchema: {
      type: 'object',
      properties: {
        term: { type: 'string', description: 'Search term to look for in URLs' },
        limit: { type: 'number', description: 'Results per page' },
        offset: { type: 'number', description: 'Pagination offset' }
      },
      required: ['term']
    },
    annotations: { openWorldHint: true, readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'simulate_rule',
    description: 'Run a rule against historical operations (dry-run by default)',
    inputSchema: {
      type: 'object',
      properties: {
        rule_id: { type: 'string', description: 'Identifier of the rule to simulate' },
        since: { type: 'string', description: 'Start timestamp (RFC3339)' },
        until: { type: 'string', description: 'End timestamp (RFC3339)' },
        trace_id: { type: 'string', description: 'Filter by trace identifier' },
        method: { type: 'string', description: 'Filter by HTTP method' },
        path: { type: 'string', description: 'Filter by request path' },
        host: { type: 'string', description: 'Filter by request host' },
        tags: { type: 'array', description: 'Require all tags (key:value)' },
        tags_any: { type: 'array', description: 'Match any tags (key:value)' },
        status: { type: 'number', description: 'Filter by a single HTTP status' },
        statuses: { type: 'array', description: 'Match any HTTP statuses' },
        min_duration: { type: 'number', description: 'Minimum duration (ms) inclusive' },
        max_duration: { type: 'number', description: 'Maximum duration (ms) inclusive' },
        limit: { type: 'number', description: 'Maximum operations to process (0 = unlimited)' },
        page_size: {
          type: 'number',
          description: 'Page size when querying operations (default 200)'
        }
      },
      required: ['rule_id']
    },
    annotations: { openWorldHint: true }
  },
  {
    name: 'update_rule',
    description: 'Update an existing rule in the Inspectr rule engine',
    inputSchema: { type: 'object', properties: {}, required: [] },
    annotations: { openWorldHint: true }
  }
];

const traceId = 'mcp-session-6afdb900-5d88-43c3-a107-5ae00e220fbd';
const selectedOperationId = 'website-mcp-tools-list';
const startedAt = Date.parse('2025-12-13T23:54:06.892Z');
const session = [
  { method: 'notifications/initialized', offset: 0, duration: 39, status: 202 },
  {
    method: 'tools/list',
    offset: 33,
    duration: 72,
    result: { tools },
    tokens: { request: 21, response: 4255, total: 4276 }
  },
  { method: 'prompts/list', offset: 39, duration: 64, result: { prompts: [] } },
  { method: 'resources/list', offset: 43, duration: 167, result: { resources: [] } },
  { offset: 48, duration: 0 },
  { method: 'ping', offset: 15128, duration: 7, result: {} },
  { method: 'tools/call', name: 'query_operations_compact', offset: 17576, duration: 8 },
  { method: 'tools/call', name: 'list_rules', offset: 69054, duration: 17 },
  { method: 'tools/call', name: 'list_traces', offset: 99167, duration: 9 },
  { method: 'tools/call', name: 'get_trace', offset: 101252, duration: 19 }
];

const operations = session.map(
  ({ method, name, offset, duration, status = 200, result, tokens }, index) => {
    const operationId =
      method === 'tools/list' ? selectedOperationId : `website-mcp-step-${index + 1}`;
    const contentType = { name: 'Content-Type', value: 'application/json' };
    const id = method === 'notifications/initialized' ? undefined : index;
    const request = method ? { jsonrpc: '2.0', id, method, params: name ? { name } : {} } : null;
    const response = result === undefined ? null : { jsonrpc: '2.0', id, result };
    return {
      id: operationId,
      version: '1.0',
      operation_id: operationId,
      correlation_id: 'xyz-7890',
      request: {
        method: method ? 'POST' : 'GET',
        url: 'http://localhost:4004/mcp',
        path: '/mcp',
        server: 'http://localhost:4004',
        timestamp: new Date(startedAt + offset).toISOString(),
        headers: request ? [contentType] : [],
        body: request ? JSON.stringify(request) : ''
      },
      response: {
        status,
        status_text: status === 202 ? 'Accepted' : 'OK',
        timestamp: new Date(startedAt + offset + duration).toISOString(),
        headers: response ? [contentType] : [],
        body: response ? JSON.stringify(response) : ''
      },
      timing: { duration },
      meta: {
        protocol: 'mcp',
        ...(method ? { mcp: { method, name, tokens } } : {}),
        trace: { trace_id: traceId, source: 'mcp' }
      }
    };
  }
);

export const websiteMcpToolsTrace = {
  selectedOperationId,
  operations,
  trace: {
    trace_id: traceId,
    operation_count: operations.length,
    first_seen: operations[0].request.timestamp,
    last_seen: operations.at(-1).response.timestamp,
    sources: ['mcp']
  }
};
