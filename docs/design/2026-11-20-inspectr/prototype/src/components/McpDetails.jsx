import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell
} from '@/components/ui/table';
import { DetailSection } from './DetailSection';
import { CodeSurface } from './patterns';
import { pretty } from '@/fixtures';
import { McpToolDefinition } from './McpToolDefinition';
import { McpCategoryBadge, McpCategoryIcon } from './McpCategoryBadge';
import { McpOutputToolbar } from './McpOutputToolbar';

function valueText(value) {
  return typeof value === 'object' ? pretty(value) : String(value);
}
function Arguments({ args = {}, label = 'MCP arguments' }) {
  const entries = Object.entries(args);
  if (!entries.length) return <p className="detail-empty">No arguments were supplied.</p>;
  return (
    <Table aria-label={label} className="detail-data-table">
      <TableHeader>
        <TableRow>
          <TableHead>Argument</TableHead>
          <TableHead>Value</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map(([name, value]) => (
          <TableRow key={name}>
            <TableCell>
              <code>{name}</code>
            </TableCell>
            <TableCell>
              <code>{valueText(value)}</code>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
function Catalog({ items, kind }) {
  return (
    <div className="mcp-catalog">
      {items.map((item, index) =>
        kind === 'tools' ? (
          <McpToolDefinition key={item.name || index} tool={item} />
        ) : (
          <article key={item.name || item.uri || index}>
            <div className="mcp-catalog-heading">
              <h3>{item.title || item.name || item.uri}</h3>
              <McpCategoryBadge category={kind}>
                {kind === 'resources' ? 'Resource' : 'Prompt'}
              </McpCategoryBadge>
              {item.mimeType && <Badge variant="secondary">{item.mimeType}</Badge>}
            </div>
            {item.title && item.name && <code className="detail-muted">{item.name}</code>}
            {item.description && <p>{item.description}</p>}
            {item.uri && <code>{item.uri}</code>}
            {kind === 'prompts' && item.arguments?.length > 0 && (
              <Arguments
                label={item.name + ' arguments'}
                args={Object.fromEntries(
                  item.arguments.map((arg) => [
                    arg.name,
                    (arg.required ? 'Required. ' : '') + (arg.description || '')
                  ])
                )}
              />
            )}
            {(item.annotations || item._meta || item.metadata) && (
              <DetailSection headingLevel={4} title="Tool metadata" defaultOpen={false}>
                <CodeSurface
                  value={{ annotations: item.annotations, metadata: item._meta || item.metadata }}
                />
              </DetailSection>
            )}
          </article>
        )
      )}
    </div>
  );
}
export function McpDetails({ operation: op }) {
  const request = op.body || {};
  const response = op.response;
  const result = response?.result;
  const mcp = op.meta?.mcp || {};
  const method = mcp.method || request.method || 'Unknown method';
  const name = mcp.name || request.params?.name || op.tool || method;
  const category = mcp.category || (method === 'tools/call' ? 'tool' : method.split('/')[0]);
  const structured = result?.structuredContent;
  const items = Array.isArray(result?.content) ? result.content : [];
  const catalogKind = ['tools', 'prompts', 'resources'].find((kind) => method === kind + '/list');
  const catalog =
    catalogKind &&
    (Array.isArray(result?.[catalogKind])
      ? result[catalogKind]
      : Array.isArray(response)
        ? response
        : null);
  const hasStructured = structured !== undefined;
  const initialView = catalog
    ? 'catalog'
    : hasStructured
      ? 'structured'
      : items.length
        ? 'content'
        : 'raw';
  const [view, setView] = useState(initialView);
  const isError = Boolean(response?.error || result?.isError || op.status >= 400);
  const tokens = mcp.tokens;
  const output =
    view === 'structured'
      ? structured
      : view === 'content'
        ? items
        : view === 'catalog'
          ? catalog
          : response;
  return (
    <div className="rich-details mcp-details">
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
                <McpCategoryIcon method={method} category={category} />
                {name}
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
          {op.frames && <span>text/event-stream</span>}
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
          <Arguments args={request.params.arguments || request.params} />
        </DetailSection>
      )}
      <DetailSection title="Output">
        <Tabs value={view} onValueChange={setView} className="mcp-output-tabs">
          <McpOutputToolbar
            value={output}
            label={
              {
                structured: 'Structured content',
                content: 'Content items',
                raw: 'Raw content',
                catalog: catalogKind || 'Catalog'
              }[view]
            }
          >
            {catalog && (
              <TabsTrigger value="catalog">
                {catalogKind[0].toUpperCase() + catalogKind.slice(1)} ({catalog.length})
              </TabsTrigger>
            )}
            {hasStructured && <TabsTrigger value="structured">Structured content</TabsTrigger>}
            {items.length > 0 && <TabsTrigger value="content">Content items</TabsTrigger>}
            <TabsTrigger value="raw">Raw content</TabsTrigger>
          </McpOutputToolbar>
          {catalog && (
            <TabsContent value="catalog">
              <Catalog items={catalog} kind={catalogKind} />
            </TabsContent>
          )}
          {hasStructured && (
            <TabsContent value="structured">
              <CodeSurface value={structured} />
            </TabsContent>
          )}
          {items.length > 0 && (
            <TabsContent value="content">
              <div className="mcp-content-items">
                {items.map((item, index) => (
                  <article key={index} aria-label={'Content item ' + (index + 1)}>
                    <header>
                      <span>Item {index + 1}</span>
                      <Badge variant="secondary">{item.type || 'unknown'}</Badge>
                    </header>
                    {item.type === 'text' ? <pre>{item.text}</pre> : <CodeSurface value={item} />}
                  </article>
                ))}
              </div>
            </TabsContent>
          )}
          <TabsContent value="raw">
            {response == null ? (
              <p className="detail-empty">No MCP output was captured.</p>
            ) : (
              <CodeSurface value={response} />
            )}
          </TabsContent>
        </Tabs>
      </DetailSection>
    </div>
  );
}
