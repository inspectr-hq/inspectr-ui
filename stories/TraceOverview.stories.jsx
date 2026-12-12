import React from 'react';
import TraceMetadata from '../src/components/tracing/timeline/TraceMetadata.jsx';
import { InspectrTheme } from '../src/components/ui/theme.jsx';

export default {
  title: 'Components/Tracing/TraceOverview',
  component: TraceMetadata,
  decorators: [
    (Story) => (
      <InspectrTheme theme="light">
        <div className="mx-auto max-w-2xl p-4">
          <Story />
        </div>
      </InspectrTheme>
    )
  ],
  args: {
    traceSummary: {
      trace_id: 'trace-inventory-01',
      first_seen: '2026-11-20T13:57:59.650Z',
      last_seen: '2026-11-20T13:58:00.000Z'
    },
    traceDurationMs: 591,
    traceDetailMeta: { page: 1, total_pages: 1 },
    operationCount: 3
  }
};

export const TokenEstimates = {
  args: { tokenTotals: { request: 48, response: 32, total: 80 } }
};
export const ZeroTokenEstimates = {
  args: { tokenTotals: { request: 0, response: 0, total: 0 } }
};
export const PartialTokenEstimates = {
  args: { tokenTotals: { request: 48, response: null, total: 48 } }
};
export const NoTokenEstimates = {
  args: { tokenTotals: null }
};
