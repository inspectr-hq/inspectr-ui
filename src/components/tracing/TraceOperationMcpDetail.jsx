import React, { useEffect, useRef } from 'react';
import { Badge } from '../ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { DetailSection } from '../ui/inspection-details.jsx';
import { CodeSurface } from '../mcp/McpInspection.jsx';
import McpBadge from '../mcp/McpBadge.jsx';
import { McpCatalog, McpResult } from '../mcp/McpResult.jsx';
import McpToolCatalog from '../mcp/McpToolCatalog.jsx';
import McpContentItems from '../mcp/McpContentItems.jsx';
import ResourceOutput from '../mcp/ResourceOutput.jsx';
import {
  deriveMcpView,
  parseJson,
  parseMcpResponse,
  validateArgsAgainstSchema
} from '../../utils/mcp.js';
import {
  TraceSummary,
  TraceProperties,
  TraceHttpExchange,
  TraceMetadata,
  TraceTags,
  TraceEmpty,
  TraceKeyValues,
  mcpMetadata
} from './TraceInspection.jsx';

const rows = (data) => Object.entries(data || {}).map(([name, value]) => ({ name, value }));

function TypedMcp({ operation, request, response, method, view, knownTools }) {
  const isCall =
    method === 'tools/call' ||
    method === 'tool/call' ||
    operation.raw?.meta?.tags?.some(
      (tag) => typeof tag === 'string' && tag.startsWith('mcp.tool.')
    );
  if (response?.error && !isCall)
    return (
      <DetailSection
        title="Protocol error"
        headingLevel={3}
        copy={response.error}
        copyLabel="Copy MCP error"
      >
        <CodeSurface value={response.error} />
      </DetailSection>
    );
  const catalogKind = { toolsList: 'tools', resourcesList: 'resources', promptsList: 'prompts' }[
    view.type
  ];
  if (catalogKind === 'tools') return <McpToolCatalog tools={view.tools} />;
  if (catalogKind) return <McpCatalog items={view[catalogKind]} kind={catalogKind} />;
  const result = response?.result;
  if (method === 'initialize')
    return (
      <div className="trace-session">
        <h3>initialize</h3>
        <TraceKeyValues
          items={[
            { name: 'Protocol version', value: result?.protocolVersion },
            { name: 'Client', value: request?.params?.clientInfo?.name },
            { name: 'Server', value: result?.serverInfo?.name },
            { name: 'Server version', value: result?.serverInfo?.version }
          ].filter(({ value }) => value != null)}
        />
        {result?.capabilities && (
          <DetailSection
            title="Server capabilities"
            headingLevel={3}
            copy={result.capabilities}
            copyLabel="Copy Server capabilities"
          >
            <CodeSurface value={result.capabilities} />
          </DetailSection>
        )}
      </div>
    );

  const schema =
    result?.tool?.inputSchema ||
    knownTools.find((tool) => tool.name === request?.params?.name)?.inputSchema;
  const validation =
    isCall && schema ? validateArgsAgainstSchema(request?.params?.arguments || {}, schema) : null;
  const args = request?.params?.arguments || request?.params || {};
  const error = Boolean(
    response?.error ||
    result?.isError ||
    Number(operation.status ?? operation.response?.status) >= 400
  );
  const name =
    request?.params?.name || request?.params?.uri || mcpMetadata(operation).name || method;
  const category = mcpMetadata(operation).category || method.split('/')[0];
  const resources =
    method === 'resources/read' && result
      ? Array.isArray(result.contents)
        ? result.contents
        : [result.resource || result]
      : null;
  const messages =
    method === 'prompts/get' && Array.isArray(result?.messages) ? result.messages : null;
  return (
    <>
      <div className="trace-tool-heading">
        <h3>
          <McpBadge method={method || category}>{name}</McpBadge>
        </h3>
        <Badge variant={error ? 'destructive' : response ? 'success' : 'secondary'}>
          {response?.error
            ? 'Protocol error'
            : error
              ? 'Error'
              : response
                ? 'Success'
                : 'No response'}
        </Badge>
      </div>
      <div className="trace-typed-sections">
        <DetailSection
          title="Input"
          headingLevel={3}
          copy={args}
          copyLabel="Copy MCP input"
          badge={
            validation && (validation.missing.length > 0 || validation.extra.length > 0) ? (
              <Badge variant="warning">Argument mismatch</Badge>
            ) : undefined
          }
        >
          {validation && (validation.missing.length > 0 || validation.extra.length > 0) && (
            <div className="trace-validation" role="status">
              {validation.missing.length > 0 && <p>Missing: {validation.missing.join(', ')}</p>}
              {validation.extra.length > 0 && <p>Extra: {validation.extra.join(', ')}</p>}
            </div>
          )}
          <TraceKeyValues items={rows(args)} empty="No arguments were supplied." structured />
        </DetailSection>
        <DetailSection
          title="Output"
          headingLevel={3}
          copy={messages || resources || undefined}
          copyLabel={messages ? 'Copy Prompt messages' : 'Copy Resource content'}
        >
          {messages ? (
            <div className="trace-prompt-messages">
              {messages.map((message, index) => (
                <article
                  key={index}
                  aria-label={`${message.role || 'Unknown'} message ${index + 1}`}
                >
                  <Badge variant="secondary">{message.role || 'Unknown'}</Badge>
                  <McpContentItems
                    items={
                      Array.isArray(message.content)
                        ? message.content
                        : [
                            typeof message.content === 'string'
                              ? { type: 'text', text: message.content }
                              : message.content
                          ]
                    }
                  />
                </article>
              ))}
            </div>
          ) : resources ? (
            <div className="trace-resource-content">
              {resources.map((resource, index) => (
                <article key={resource.uri || index}>
                  {resource.uri && (
                    <p className="font-mono text-caption text-muted-foreground break-all">
                      {resource.uri}
                    </p>
                  )}
                  <ResourceOutput
                    resource={resource}
                    mimeType={resource.mimeType || result.mimeType || ''}
                    editorOptions={{
                      readOnly: true,
                      minimap: { enabled: false },
                      scrollBeyondLastLine: false
                    }}
                  />
                </article>
              ))}
            </div>
          ) : (
            <McpResult
              response={response}
              method={method}
              eventFrames={operation.response?.event_frames}
            />
          )}
        </DetailSection>
      </div>
    </>
  );
}
function McpDetail({ operation, request, response, method, view, knownTools }) {
  const category = mcpMetadata(operation).category || method.split('/')[0] || 'system';
  const label =
    method === 'initialize'
      ? 'Session'
      : view.type === 'toolsList'
        ? 'Tools list'
        : view.type === 'resourcesList'
          ? 'Resources list'
          : view.type === 'promptsList'
            ? 'Prompts list'
            : method === 'prompts/get'
              ? 'Prompt'
              : method === 'resources/read'
                ? 'Resource'
                : method === 'tools/call' || method === 'tool/call'
                  ? 'Tool call'
                  : 'Typed view';
  return (
    <section
      aria-label="Trace operation details"
      className="inspection-details mcp-details trace-operation-inspector"
    >
      <TraceSummary operation={operation} />
      <TraceProperties operation={operation} />
      <div className="trace-mcp-inspector">
        <div className="trace-mcp-caption">
          <h3>MCP</h3>
          <div>
            <McpBadge method={method || category}>{method || 'Unknown method'}</McpBadge>
            <McpBadge method={method || category}>{category}</McpBadge>
          </div>
        </div>
        <Tabs defaultValue="typed" className="trace-inspector-tabs">
          <TabsList aria-label="MCP inspection">
            <TabsTrigger value="typed">{label}</TabsTrigger>
            <TabsTrigger value="raw">Raw</TabsTrigger>
          </TabsList>
          <TabsContent value="typed">
            <TypedMcp
              operation={operation}
              request={request}
              response={response}
              method={method}
              view={view}
              knownTools={knownTools}
            />
          </TabsContent>
          <TabsContent value="raw">
            <TraceHttpExchange operation={operation} raw />
          </TabsContent>
        </Tabs>
      </div>
      <TraceMetadata operation={operation} />
      <TraceTags operation={operation} />
    </section>
  );
}
export default function TraceOperationMcpDetail({ operation, isLoading }) {
  const cache = useRef({ traceId: null, tools: [] });
  const traceId =
    operation?.traceInfo?.trace_id ||
    operation?.meta?.trace?.trace_id ||
    operation?.raw?.meta?.trace?.trace_id ||
    null;
  const request = parseJson(operation?.request?.body);
  const response = parseMcpResponse({
    rawBody: operation?.response?.body,
    eventFrames: operation?.response?.event_frames
  });
  const method = mcpMetadata(operation).method || request?.method || '';
  const view = deriveMcpView(method, response, { eventFrames: operation?.response?.event_frames });
  const tools = cache.current.traceId === traceId ? cache.current.tools : [];
  useEffect(() => {
    if (cache.current.traceId !== traceId) cache.current = { traceId, tools: [] };
    if (view.type === 'toolsList') cache.current = { traceId, tools: view.tools };
  }, [traceId, view.type, view.tools]);
  return operation ? (
    <McpDetail
      key={operation.id}
      operation={operation}
      request={request}
      response={response}
      method={method}
      view={view}
      knownTools={tools}
    />
  ) : (
    <TraceEmpty isLoading={isLoading} />
  );
}
