import { normalizeHeaders } from '../../utils/normalizeHeaders.js';
export { normalizeHeaders } from '../../utils/normalizeHeaders.js';
import React, { useState } from 'react';
import { RiDownloadLine } from '@remixicon/react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button.jsx';
import { Tooltip } from '../ToolTip.jsx';
import { MethodLabel, StatusBadge } from '../ui/operation-labels.jsx';
import { DetailSection, InspectionCopyButton } from '../ui/inspection-details.jsx';
import PayloadViewer from '../payload/PayloadViewer.jsx';
import { CodeSurface } from '../mcp/McpInspection.jsx';
import SseFramesViewer from '../operations/SseFramesViewer.jsx';
import { formatTraceDuration, formatTraceTimestamp } from './traceFormatters.js';
import { formatXML } from '../../utils/formatXml.js';
import { getMcpMetadata } from '../../utils/mcp.js';
import { parseSseStream } from '../../utils/sse.js';
import { extractMetaEntries, extractGenericTraceEntries, safeParseUrl } from './traceUtils.js';
import '../../styles/trace-inspection.css';

const display = (value) =>
  typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value ?? '');
const metadataJson = (value) => {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    return parsed !== null && typeof parsed === 'object' ? JSON.stringify(parsed, null, 2) : null;
  } catch {
    return null;
  }
};

export function TraceKeyValues({ items, empty = 'No fields captured.', structured = false }) {
  if (!items.length) return <p className="inspection-empty">{empty}</p>;
  return (
    <dl className="trace-key-values">
      {items.map(({ name, value }, index) => {
        const json = structured ? metadataJson(value) : null;
        return (
          <div
            key={String(name) + index}
            className={json !== null ? 'trace-key-value-json' : undefined}
          >
            <dt>
              {name}
              {json !== null && <InspectionCopyButton value={json} label={`Copy ${name}`} />}
            </dt>
            <dd>
              {json !== null ? (
                <PayloadViewer
                  value={json}
                  language="json"
                  height={`${Math.min(320, Math.max(60, json.split('\n').length * 20 + 24))}px`}
                  options={{
                    domReadOnly: true,
                    folding: true,
                    wordWrap: 'on',
                    lineNumbersMinChars: 3,
                    ariaLabel: `JSON value for ${name}`
                  }}
                />
              ) : (
                display(value)
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
export const mcpMetadata = (operation) => getMcpMetadata(operation) || {};

export function TraceSummary({ operation }) {
  const method = operation.method || operation.request?.method;
  const path =
    operation.path ||
    operation.request?.path ||
    operation.url ||
    operation.request?.url ||
    'Operation';
  const host =
    operation.host ||
    operation.request?.server ||
    safeParseUrl(operation.url || operation.request?.url)?.host ||
    'Unspecified host';
  const rawOperation = operation.raw || operation;
  const handleDownload = () => {
    try {
      const json = JSON.stringify(rawOperation, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const safeOperationId = String(operation.id || Date.now()).replace(/[^a-zA-Z0-9._-]/g, '_');
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `inspectr_operation_${safeOperationId}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error('[Inspectr] Failed to download trace operation JSON:', error);
    }
  };
  return (
    <header className="trace-inspector-heading">
      <div>
        <div className="trace-operation-title">
          <MethodLabel method={method} />
          <h2>{path}</h2>
        </div>
        <p>{host}</p>
      </div>
      <div className="trace-operation-meta">
        <div className="trace-operation-actions" aria-label="Operation actions">
          <InspectionCopyButton
            value={rawOperation}
            label="Copy operation JSON"
            variant="outline"
            size="icon-sm"
            className="border-[var(--ui-action-border)]"
          />
          <Tooltip content="Download operation JSON" side="top" sideOffset={4} asChild>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="border-[var(--ui-action-border)]"
              aria-label="Download operation JSON"
              onClick={handleDownload}
            >
              <RiDownloadLine aria-hidden="true" />
            </Button>
          </Tooltip>
        </div>
        <div className="trace-operation-status">
          <StatusBadge status={operation.status ?? operation.response?.status ?? 'N/A'} />
          <Badge variant="outline">
            {formatTraceDuration(operation.duration ?? operation.timing?.duration)}
          </Badge>
        </div>
      </div>
    </header>
  );
}
export function TraceProperties({ operation }) {
  const meta = mcpMetadata(operation);
  const trace = operation.traceInfo || operation.meta?.trace || operation.raw?.meta?.trace || {};
  const tokens = meta.tokens;
  const total =
    tokens?.total ??
    (typeof tokens?.request === 'number' && typeof tokens?.response === 'number'
      ? tokens.request + tokens.response
      : null);
  const items = [
    {
      name: 'Request time',
      value: formatTraceTimestamp(operation.timestamp || operation.request?.timestamp)
    },
    ...(meta.session_id ? [{ name: 'MCP Session ID', value: meta.session_id }] : []),
    { name: 'Operation ID', value: operation.id },
    ...(operation.correlationId
      ? [{ name: 'Correlation ID', value: operation.correlationId }]
      : []),
    { name: 'Trace ID', value: trace.trace_id || 'Not captured' },
    { name: 'Trace source', value: trace.source || 'Not captured' },
    ...(tokens
      ? [
          {
            name: 'Tokens',
            value: `Request ${tokens.request ?? 'Not captured'} · Response ${tokens.response ?? 'Not captured'} · Total ${total ?? 'Not captured'}`
          }
        ]
      : [])
  ];
  return (
    <DetailSection title="Properties" count={items.length} headingLevel={3}>
      <TraceKeyValues items={items} />
    </DetailSection>
  );
}
export function TraceTags({ operation }) {
  const tags = operation.tags || operation.meta?.tags || [];
  return tags.length ? (
    <div className="trace-tags" aria-label="Operation tags">
      {tags.map((tag, index) => (
        <Badge key={tag.token || index} variant="secondary">
          {tag.display || String(tag)}
        </Badge>
      ))}
    </div>
  ) : null;
}
export function TraceEmpty({ isLoading }) {
  return (
    <div role="status" className="p-4 text-ui text-muted-foreground">
      {isLoading ? 'Loading trace details…' : 'Select an operation span to inspect its details.'}
    </div>
  );
}
function formatBody(body, headers) {
  const type = String(
    headers.find(({ name }) => String(name).toLowerCase() === 'content-type')?.value || ''
  ).toLowerCase();
  const language = type.includes('json')
    ? 'json'
    : type.includes('xml')
      ? 'xml'
      : type.includes('html')
        ? 'html'
        : type.includes('javascript')
          ? 'javascript'
          : type.includes('css')
            ? 'css'
            : /ya?ml/.test(type)
              ? 'yaml'
              : type.includes('sql')
                ? 'sql'
                : !type
                  ? 'json'
                  : 'plaintext';
  if (body == null) return { text: '', language };
  let text = display(body);
  try {
    if (language === 'json') text = JSON.stringify(JSON.parse(text), null, 2);
    if (language === 'xml') text = formatXML(text);
  } catch {
    /* Captured bodies remain readable when malformed. */
  }
  return { text, language };
}
function TraceMessage({ operation, direction, defaultOpen }) {
  const label = direction === 'request' ? 'Request' : 'Response';
  const message = operation[direction] || {};
  const headers = normalizeHeaders(message.headers);
  const body = formatBody(message.body, headers);
  const isSse = headers.some(
    ({ name, value }) =>
      String(name).toLowerCase() === 'content-type' && String(value).includes('text/event-stream')
  );
  const frames = message.event_frames?.length
    ? message.event_frames
    : isSse
      ? parseSseStream(typeof message.body === 'string' ? message.body : '')
      : [];
  return (
    <section aria-label={`Trace ${direction}`} className="trace-http-message">
      <DetailSection title={label} defaultOpen={defaultOpen} headingLevel={3}>
        <div className="trace-message-sections">
          <DetailSection
            title={`Headers (${headers.length})`}
            label={`${label} headers (${headers.length})`}
            defaultOpen={false}
            headingLevel={4}
          >
            <TraceKeyValues items={headers} empty={`No ${direction} headers captured.`} />
          </DetailSection>
          <DetailSection
            title="Body"
            label={`${label} body`}
            copy={body.text}
            copyLabel={`Copy ${label} body`}
            headingLevel={4}
          >
            {body.text ? (
              <CodeSurface value={body.text} language={body.language} />
            ) : (
              <p className="inspection-empty">No {direction} body</p>
            )}
          </DetailSection>
          {direction === 'response' && (frames.length > 0 || isSse) && (
            <DetailSection
              title={`Transport events (${frames.length})`}
              defaultOpen={false}
              headingLevel={4}
            >
              <SseFramesViewer
                frames={frames.map((frame) => ({ ...frame, data: display(frame.data) }))}
                raw={typeof message.body === 'string' ? message.body : ''}
              />
            </DetailSection>
          )}
        </div>
      </DetailSection>
    </section>
  );
}
export function TraceMetadata({ operation }) {
  const [advancedVisited, setAdvancedVisited] = useState(false);
  const entries = extractMetaEntries(operation);
  const advanced = entries.filter(({ key }) => ['proxy', 'ingress', 'inspectr'].includes(key));
  const basic = entries.filter(({ key }) => !['proxy', 'ingress', 'inspectr'].includes(key));
  const generic = extractGenericTraceEntries(operation);
  return (
    <>
      {basic.length > 0 && (
        <DetailSection title="Metadata" defaultOpen={false} headingLevel={3}>
          <TraceKeyValues
            structured
            items={basic.map(({ key, value }) => ({ name: key, value }))}
          />
        </DetailSection>
      )}
      {(advanced.length > 0 || generic.length > 0) && (
        <DetailSection
          title="Advanced metadata"
          defaultOpen={false}
          headingLevel={3}
          onOpenChange={(open) => {
            if (open) setAdvancedVisited(true);
          }}
        >
          {advancedVisited && (
            <TraceKeyValues
              structured
              items={[...generic, ...advanced].map(({ key, value }) => ({ name: key, value }))}
            />
          )}
        </DetailSection>
      )}
    </>
  );
}
export function TraceHttpExchange({ operation, raw = false }) {
  return (
    <div className="trace-http-exchange">
      <TraceMessage operation={operation} direction="request" defaultOpen={raw} />
      <TraceMessage operation={operation} direction="response" defaultOpen={raw} />
      {!raw && <TraceMetadata operation={operation} />}
    </div>
  );
}
