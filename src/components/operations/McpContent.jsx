import React from 'react';
import { Badge } from '../ui/badge';
import { DetailSection, McpCategoryBadge } from '../mcp/McpInspection.jsx';
import { McpArguments, McpResult } from '../mcp/McpResult.jsx';
import { isMcpOperation, parseJson, parseMcpResponse } from '../../utils/mcp.js';
import '../mcp/mcp-inspection.css';

function McpDetails({ operation: op }) {
  const mcp =
    op.meta?.mcp ||
    op.raw?.meta?.mcp ||
    op.meta?.trace?.mcp ||
    op.raw?.meta?.trace?.mcp ||
    op.response?.meta?.mcp ||
    op.response?.meta?.trace?.mcp ||
    {};
  const request = parseJson(op.request?.body) || {};
  const response = parseMcpResponse({
    rawBody: op.response?.body,
    eventFrames: op.response?.event_frames
  });
  const result = response?.result;
  const method = mcp.method || request.method || 'Unknown method';
  const name = mcp.name || mcp.tool_name || request.params?.name || request.params?.uri || method;
  const category =
    mcp.category ||
    { tools: 'tool', resources: 'resource', prompts: 'prompt' }[method.split('/')[0]] ||
    'system';
  const isError = Boolean(
    response?.error || result?.isError || Number(op.response?.status ?? op.status) >= 400
  );
  const tokens = mcp.tokens;
  return (
    <div className="inspection-details mcp-details">
      <DetailSection
        title="MCP"
        label="MCP overview"
        badge={
          <Badge variant={isError ? 'destructive' : 'success'}>
            {response?.error
              ? 'Protocol error'
              : isError
                ? 'Error'
                : response == null
                  ? 'No response'
                  : 'Success'}
          </Badge>
        }
      >
        <dl className="mcp-overview-grid">
          <div>
            <dt>{category === 'tool' ? 'Tool' : 'Name'}</dt>
            <dd>
              <h3 className="mcp-item-name">
                <McpCategoryBadge method={method} category={category}>
                  {name}
                </McpCategoryBadge>
              </h3>
            </dd>
          </div>
          <div>
            <dt>Method</dt>
            <dd>
              <McpCategoryBadge method={method} category={category}>
                {method}
              </McpCategoryBadge>
            </dd>
          </div>
          <div>
            <dt>Category</dt>
            <dd>
              <McpCategoryBadge method={method} category={category}>
                {category}
              </McpCategoryBadge>
            </dd>
          </div>
        </dl>
        <div className="mcp-protocol-line">
          <span>JSON-RPC {request.jsonrpc || 'version not captured'}</span>
          {request.id !== undefined && (
            <span>
              Request ID <code>{String(request.id)}</code>
            </span>
          )}
          {op.response?.event_frames?.length > 0 && <span>text/event-stream</span>}
        </div>
      </DetailSection>
      {tokens && (
        <DetailSection title="Token estimates">
          <dl className="mcp-token-grid">
            {['request', 'response', 'total']
              .filter((key) => tokens[key] !== undefined)
              .map((key) => (
                <div key={key}>
                  <dt>{key[0].toUpperCase() + key.slice(1)}</dt>
                  <dd>{tokens[key]}</dd>
                </div>
              ))}
          </dl>
        </DetailSection>
      )}
      {request.params && Object.keys(request.params).length > 0 && (
        <DetailSection
          title="Input"
          copy={request.params.arguments || request.params}
          copyLabel="Copy MCP input"
        >
          <McpArguments args={request.params.arguments || request.params} />
        </DetailSection>
      )}
      <DetailSection title="Output">
        <McpResult response={response} method={method} eventFrames={op.response?.event_frames} />
      </DetailSection>
    </div>
  );
}

export default function McpContent({ operation }) {
  if (!isMcpOperation(operation))
    return <p className="text-ui text-muted-foreground">No MCP metadata</p>;
  // Reset representation and disclosure state when navigating between captured operations.
  return <McpDetails key={operation.id} operation={operation} />;
}
