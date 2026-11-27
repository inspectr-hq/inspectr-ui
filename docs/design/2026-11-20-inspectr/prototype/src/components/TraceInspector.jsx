import { useState } from 'react';
import { Copy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent
} from '@/components/ui/accordion';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { KeyValues, SseViewer } from './PayloadSections';
import { CodeSurface, Status, copyText, EmptyState } from './patterns';
import { pretty } from '@/fixtures';
import { traceTime } from '@/traceFixtures';
import { cn } from '@/lib/utils';
import { McpCategoryBadge, McpCategoryIcon } from './McpCategoryBadge';
import { McpOutputToolbar } from './McpOutputToolbar';

function rows(object) {
  return Object.entries(object || {}).map(([name, value]) => ({
    name,
    value: typeof value === 'object' ? pretty(value) : String(value)
  }));
}

export function TraceSections({ sections, defaultOpen = [], className }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Accordion
      type="multiple"
      value={open}
      onValueChange={setOpen}
      className={cn('payload-sections trace-disclosures', className)}
    >
      {sections.map(({ id, label, ariaLabel, content, copy }) => (
        <AccordionItem
          key={id}
          value={id}
          className={copy !== undefined ? 'trace-copy-section' : undefined}
        >
          <AccordionTrigger aria-label={ariaLabel}>{label}</AccordionTrigger>
          {copy !== undefined && open.includes(id) && (
            <Button
              variant="ghost"
              className="body-copy"
              aria-label={'Copy ' + (ariaLabel || label)}
              onClick={() => copyText(pretty(copy) || '', (ariaLabel || label) + ' copied')}
            >
              <Copy data-icon="inline-start" /> Copy
            </Button>
          )}
          <AccordionContent>{content}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

function HttpSections({ operation: op, raw = false }) {
  const requestSections = [
    {
      id: 'request-headers',
      label: `Headers (${op.requestHeaders.length})`,
      ariaLabel: `Request headers (${op.requestHeaders.length})`,
      content: <KeyValues items={op.requestHeaders} empty="No request headers captured." />
    },
    {
      id: 'request-body',
      label: 'Body',
      ariaLabel: 'Request body',
      content: <CodeSurface value={op.body} />,
      copy: op.body
    }
  ];
  const responseSections = [
    {
      id: 'response-headers',
      label: `Headers (${op.responseHeaders.length})`,
      ariaLabel: `Response headers (${op.responseHeaders.length})`,
      content: <KeyValues items={op.responseHeaders} empty="No response headers captured." />
    },
    {
      id: 'response-body',
      label: 'Body',
      ariaLabel: 'Response body',
      content: <CodeSurface value={op.response} />,
      copy: op.response
    }
  ];
  if (op.frames)
    responseSections.push({
      id: 'transport',
      label: `Transport events (${op.frames.length})`,
      content: <SseViewer frames={op.frames} />
    });
  const metadata = {
    id: 'metadata',
    label: 'Advanced metadata',
    content: (
      <CodeSurface
        value={{
          trace: { trace_id: op.traceId, source: op.source },
          proxy: { host: 'proxy.inspectr.test' }
        }}
      />
    )
  };
  return (
    <div className="trace-http-exchange">
      <section aria-label="Trace request">
        <TraceSections
          className="trace-message"
          defaultOpen={raw ? ['request'] : []}
          sections={[
            {
              id: 'request',
              label: 'Request',
              content: (
                <TraceSections
                  className="trace-message-sections"
                  sections={requestSections}
                  defaultOpen={['request-body']}
                />
              )
            }
          ]}
        />
      </section>
      <section aria-label="Trace response">
        <TraceSections
          className="trace-message"
          defaultOpen={raw ? ['response'] : []}
          sections={[
            {
              id: 'response',
              label: 'Response',
              content: (
                <TraceSections
                  className="trace-message-sections"
                  sections={responseSections}
                  defaultOpen={['response-body']}
                />
              )
            }
          ]}
        />
      </section>
      {!raw && <TraceSections sections={[metadata]} />}
    </div>
  );
}

function McpOutput({ result }) {
  const structured = result?.structuredContent;
  const content = result?.content;
  const hasStructured = structured !== undefined;
  const [view, setView] = useState(
    hasStructured ? 'structured' : content?.length ? 'content' : 'raw'
  );
  const value = view === 'structured' ? structured : view === 'content' ? content : result;
  return (
    <Tabs value={view} onValueChange={setView} className="trace-output-tabs">
      <McpOutputToolbar
        value={value}
        label={
          { structured: 'Structured content', content: 'Content items', raw: 'Raw content' }[view]
        }
      >
        {hasStructured && <TabsTrigger value="structured">Structured content</TabsTrigger>}
        {content?.length > 0 && <TabsTrigger value="content">Content items</TabsTrigger>}
        <TabsTrigger value="raw">Raw content</TabsTrigger>
      </McpOutputToolbar>
      {hasStructured && (
        <TabsContent value="structured">
          <CodeSurface value={structured} />
        </TabsContent>
      )}
      {content?.length > 0 && (
        <TabsContent value="content">
          <div className="trace-content-items">
            {content.map((item, index) => (
              <article key={index}>
                <Badge variant="secondary">{item.type}</Badge>
                {item.type === 'text' ? <p>{item.text}</p> : <CodeSurface value={item} />}
              </article>
            ))}
          </div>
        </TabsContent>
      )}
      <TabsContent value="raw">
        <CodeSurface value={result} />
      </TabsContent>
    </Tabs>
  );
}

function McpInspector({ operation: op }) {
  const isCall = op.mcpMethod === 'tools/call';
  const isList = op.mcpMethod === 'tools/list';
  const result = op.response?.result;
  return (
    <div className="trace-mcp-inspector">
      <div className="trace-mcp-caption">
        <h3>MCP</h3>
        <div>
          <McpCategoryBadge method={op.mcpMethod} category={op.category}>
            {op.mcpMethod}
          </McpCategoryBadge>
          <McpCategoryBadge method={op.mcpMethod} category={op.category}>
            {op.category}
          </McpCategoryBadge>
        </div>
      </div>
      <Tabs defaultValue="typed" className="trace-inspector-tabs">
        <TabsList variant="line" aria-label="MCP inspection">
          <TabsTrigger value="typed">
            {isCall ? 'Tool call' : isList ? 'Tools list' : 'Session'}
          </TabsTrigger>
          <TabsTrigger value="raw">Raw</TabsTrigger>
        </TabsList>
        <TabsContent value="typed">
          {isCall ? (
            <>
              <div className="trace-tool-heading">
                <h3 className="mcp-item-name">
                  <McpCategoryIcon method={op.mcpMethod} category={op.category} />
                  {op.tool}
                </h3>
                <Badge variant="secondary">{op.response?.error ? 'Error' : 'Success'}</Badge>
              </div>
              <TraceSections
                defaultOpen={['input', 'output']}
                sections={[
                  {
                    id: 'input',
                    label: 'Input',
                    content: (
                      <KeyValues
                        items={rows(op.body?.params?.arguments)}
                        empty="No arguments were supplied."
                      />
                    )
                  },
                  {
                    id: 'output',
                    label: 'Output',
                    content: <McpOutput result={result || op.response} />
                  }
                ]}
              />
            </>
          ) : isList ? (
            <div className="trace-tool-list">
              {result.tools.map((tool) => (
                <article key={tool.name}>
                  <h3 className="mcp-item-name">
                    <McpCategoryIcon category="tool" />
                    {tool.name}
                  </h3>
                  <p>{tool.description}</p>
                  <TraceSections
                    defaultOpen={['schema']}
                    sections={[
                      {
                        id: 'schema',
                        label: 'Input schema',
                        content: <CodeSurface value={tool.inputSchema} />
                      }
                    ]}
                  />
                </article>
              ))}
            </div>
          ) : (
            <div className="trace-session">
              <h3>initialize</h3>
              <KeyValues
                items={[
                  { name: 'Protocol version', value: result.protocolVersion },
                  { name: 'Client', value: op.body.params.clientInfo.name },
                  { name: 'Server', value: result.serverInfo.name },
                  { name: 'Server version', value: result.serverInfo.version }
                ]}
                empty="No session details captured."
              />
              <TraceSections
                defaultOpen={['capabilities']}
                sections={[
                  {
                    id: 'capabilities',
                    label: 'Server capabilities',
                    content: <CodeSurface value={result.capabilities} />
                  }
                ]}
              />
            </div>
          )}
        </TabsContent>
        <TabsContent value="raw">
          <HttpSections operation={op} raw />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function TraceInspector({ operation: op }) {
  if (!op)
    return (
      <section className="trace-inspector-panel" aria-label="Trace operation details">
        <EmptyState
          title="No operation selected"
          description="Clear filters to inspect the trace again."
        />
      </section>
    );
  const properties = [
    { name: 'Request time', value: traceTime(op.timestamp) },
    { name: 'Operation ID', value: op.id },
    { name: 'Correlation ID', value: op.correlationId },
    { name: 'Trace ID', value: op.traceId },
    { name: 'Trace source', value: op.source }
  ];
  if (op.tokens)
    properties.push({
      name: 'Tokens',
      value: `Request ${op.tokens.request} · Response ${op.tokens.response} · Total ${op.tokens.request + op.tokens.response}`
    });
  return (
    <section className="trace-inspector-panel" aria-label="Trace operation details">
      <header className="trace-inspector-heading">
        <div>
          <div className="trace-operation-title">
            <span className="http-method" data-method={op.method}>
              {op.method}
            </span>
            <h2 title={op.path}>{op.path}</h2>
          </div>
          <p title={op.url}>{new URL(op.url).host}</p>
        </div>
        <div className="trace-operation-status">
          <Status value={op.status} />
          <Badge variant="outline">{op.duration} ms</Badge>
        </div>
      </header>
      <TraceSections
        defaultOpen={['properties']}
        sections={[
          {
            id: 'properties',
            label: 'Properties',
            content: <KeyValues items={properties} empty="No properties captured." />
          }
        ]}
      />
      {op.protocol === 'mcp' ? (
        <McpInspector operation={op} />
      ) : (
        <div className="trace-http-inspector">
          <HttpSections operation={op} />
        </div>
      )}
      {op.tags.length > 0 && (
        <div className="trace-tags" aria-label="Operation tags">
          {op.tags.map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </div>
      )}
    </section>
  );
}
