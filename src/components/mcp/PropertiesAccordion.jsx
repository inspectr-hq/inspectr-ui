// src/components/mcp/PropertiesAccordion.jsx

import React from 'react';
import { Badge } from '../ui/badge';
import { formatTimestamp } from '../../utils/formatters.js';

const PropertiesAccordion = ({ operation, mcpMeta }) => {
  return (
    <dl className="divide-y divide-inspectr-border text-sm dark:divide-dark-inspectr-border">
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <dt className="text-inspectr-content-subtle dark:text-dark-inspectr-content">
          Request time
        </dt>
        <dd className="text-right text-inspectr-content dark:text-dark-inspectr-content">
          {formatTimestamp(operation.timestamp)}
        </dd>
      </div>
      {mcpMeta?.session_id ? (
        <div className="flex items-center justify-between gap-3 px-3 py-2">
          <dt className="text-inspectr-content-subtle dark:text-dark-inspectr-content">
            MCP Session ID
          </dt>
          <dd className="text-right text-sm font-mono text-inspectr-content dark:text-dark-inspectr-content">
            {mcpMeta?.session_id}
          </dd>
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <dt className="text-inspectr-content-subtle dark:text-dark-inspectr-content">
          Operation ID
        </dt>
        <dd className="text-right text-sm font-mono text-inspectr-content dark:text-dark-inspectr-content">
          {operation.id}
        </dd>
      </div>
      {operation?.correlationId ? (
        <div className="flex items-center justify-between gap-3 px-3 py-2">
          <dt className="text-inspectr-content-subtle dark:text-dark-inspectr-content">
            Correlation ID
          </dt>
          <dd className="text-right text-sm font-mono text-inspectr-content dark:text-dark-inspectr-content">
            {operation.correlationId || '—'}
          </dd>
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <dt className="text-inspectr-content-subtle dark:text-dark-inspectr-content">Trace ID</dt>
        <dd className="text-right text-sm font-mono text-inspectr-content dark:text-dark-inspectr-content">
          {operation.traceInfo?.trace_id || '—'}
        </dd>
      </div>
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <dt className="text-inspectr-content-subtle dark:text-dark-inspectr-content">
          Trace source
        </dt>
        <dd className="text-right text-inspectr-content dark:text-dark-inspectr-content">
          {operation.traceInfo?.source || '—'}
        </dd>
      </div>
      {mcpMeta?.tokens ? (
        <div className="flex items-center justify-between gap-3 px-3 py-2">
          <dt className="text-inspectr-content-subtle dark:text-dark-inspectr-content">Tokens</dt>
          <dd className="flex items-center gap-2 text-right text-inspectr-content dark:text-dark-inspectr-content">
            <Badge tone="indigo" size="xs">
              Request {mcpMeta.tokens.request ?? '—'}
            </Badge>
            <Badge tone="indigo" size="xs">
              Response {mcpMeta.tokens.response ?? '—'}
            </Badge>
            <Badge tone="indigo" size="xs">
              Total {mcpMeta.tokens.total ?? '—'}
            </Badge>
          </dd>
        </div>
      ) : null}
    </dl>
  );
};

export default PropertiesAccordion;
