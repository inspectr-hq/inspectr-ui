import { createTrace } from '../../docs/design/2026-11-20-inspectr/prototype/src/traceFixtures.js';

export const createPrototypeTraceFixture = (origin, traceId, requestTimestamp) => {
  const trace = createTrace(origin);
  const id = traceId || trace.id;
  const originTimestamp = trace.operations.find(
    (operation) => operation.id === origin.id
  )?.timestamp;
  const offset = requestTimestamp ? Date.parse(requestTimestamp) - Date.parse(originTimestamp) : 0;
  const timestamp = (value) => new Date(Date.parse(value) + offset).toISOString();
  return {
    trace: {
      trace_id: id,
      operation_count: trace.operations.length,
      first_seen: timestamp(trace.firstSeen),
      last_seen: timestamp(trace.lastSeen),
      sources: [trace.source]
    },
    operations: trace.operations.map((operation) => ({
      id: operation.id,
      operation_id: operation.id,
      correlation_id: id,
      request: {
        method: operation.method,
        url: operation.url,
        path: operation.path,
        timestamp: timestamp(operation.timestamp),
        headers: operation.requestHeaders,
        body: JSON.stringify(operation.body)
      },
      response: {
        status: operation.status,
        headers: operation.responseHeaders,
        body: JSON.stringify(operation.response),
        ...(operation.frames ? { event_frames: operation.frames } : {})
      },
      timing: { duration: operation.duration },
      meta: {
        ...operation.meta,
        tags: operation.tags,
        protocol: operation.protocol,
        trace: { trace_id: id, source: trace.source },
        ...(operation.protocol === 'mcp'
          ? {
              mcp: {
                ...operation.meta?.mcp,
                method: operation.mcpMethod,
                category: operation.category,
                name: operation.tool || operation.name,
                tokens: operation.tokens
              }
            }
          : {})
      }
    }))
  };
};
