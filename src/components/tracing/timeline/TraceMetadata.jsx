import React from 'react';
import { Badge } from '../../ui/badge';
import { formatTraceDuration, formatTraceTimestamp } from '../traceFormatters.js';
import { formatTraceLabel } from '../traceUtils.js';

export default function TraceMetadata({
  traceSummary,
  traceDurationMs,
  traceDetailMeta,
  isTraceDetailLoading,
  operationCount,
  hasActiveFilters = false,
  tokenTotals
}) {
  const pages = traceDetailMeta?.total_pages || 1;
  const formatTokens = (value) => (value == null ? 'Not captured' : value.toLocaleString());
  return (
    <div className="trace-overview-context">
      <div className="trace-overview-id">
        <span>Trace</span>
        <code>{formatTraceLabel(traceSummary)}</code>
      </div>
      {tokenTotals && (
        <div className="trace-overview-tokens">
          <span>Token estimates</span>
          <div>
            {['request', 'response', 'total'].map((key) => (
              <Badge key={key} variant="secondary">
                {key[0].toUpperCase() + key.slice(1)} {formatTokens(tokenTotals[key])}
              </Badge>
            ))}
          </div>
        </div>
      )}
      <dl className="trace-overview-times">
        {traceSummary?.first_seen && (
          <div>
            <dt>First step</dt>
            <dd>{formatTraceTimestamp(traceSummary.first_seen)}</dd>
          </div>
        )}
        {traceSummary?.last_seen && (
          <div>
            <dt>Last step</dt>
            <dd>{formatTraceTimestamp(traceSummary.last_seen)}</dd>
          </div>
        )}
        {traceDurationMs != null && (
          <div>
            <dt>Observed duration</dt>
            <dd>{formatTraceDuration(traceDurationMs)}</dd>
          </div>
        )}
      </dl>
      {(pages > 1 || hasActiveFilters) && (
        <div className="trace-overview-page">
          {pages > 1 && (
            <span>
              Page {traceDetailMeta?.page || 1} of {pages}
            </span>
          )}
          <span>
            {operationCount} {hasActiveFilters ? 'visible ' : ''}
            {operationCount === 1 ? 'operation' : 'operations'}
            {pages > 1 ? ' on this page' : ''}
          </span>
        </div>
      )}
      {isTraceDetailLoading && (
        <p role="status" className="text-caption text-muted-foreground">
          Refreshing trace…
        </p>
      )}
    </div>
  );
}
