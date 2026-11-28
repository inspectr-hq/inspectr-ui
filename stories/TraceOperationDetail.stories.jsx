import React from 'react';
import TraceOperationDetail from '../src/components/tracing/TraceOperationDetail.jsx';
import { normalizeTraceOperation } from '../src/components/tracing/traceUtils.js';
import { httpOperations } from './fixtures/inspectrFixtures.js';

export default {
  title: 'Components/Tracing/TraceOperationDetail',
  component: TraceOperationDetail,
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 620, margin: '16px auto' }}>
        <Story />
      </div>
    )
  ]
};
const operation = normalizeTraceOperation(httpOperations[0]);
export const HttpExchange = { args: { operation } };
export const XmlResponse = {
  args: {
    operation: {
      ...operation,
      id: 'trace-xml',
      response: {
        headers: { 'Content-Type': 'application/xml' },
        body: '<response><status>accepted</status><count>0</count></response>'
      }
    }
  }
};
export const StreamingResponse = {
  args: {
    operation: {
      ...operation,
      id: 'trace-sse',
      response: {
        headers: { 'Content-Type': 'text/event-stream' },
        body: 'id: 1\nevent: update\ndata: {"stock":0}\n\n',
        event_frames: [
          { id: '1', event: 'update', data: '{"stock":0}', timestamp: '2026-11-20T13:58:00Z' }
        ]
      }
    }
  }
};
export const Empty = { args: {} };
export const Loading = { args: { isLoading: true } };
